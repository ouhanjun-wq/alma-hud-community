"""Personal, offline task rooms. This process has no model or network clients."""
from itertools import islice
from contextlib import closing, contextmanager
from datetime import datetime
import hashlib
import json
import re
from urllib.parse import unquote, urlsplit
import os
from pathlib import Path
import sqlite3
import sys
import time
import uuid

PREFIX = "task:local-"
DEMO = PREFIX + "demo"


def clean(value, maximum):
    if not isinstance(value, str) or not (0 < len(value.strip()) <= maximum):
        raise ValueError("内容为空或超出长度限制")
    return value.strip()


def timestamp(value):
    if isinstance(value, (float, int)) or str(value).isdigit():
        n = int(value)
        return n * 1000 if 0 < n < 10**11 else n
    try:
        return int(datetime.fromisoformat(str(value).replace("Z", "+00:00")).timestamp() * 1000)
    except ValueError:
        return 0


@contextmanager
def alma_reader(path):
    source = None
    try:
        if path.is_file():
            source = sqlite3.connect(path.resolve().as_uri() + "?mode=ro", uri=True, timeout=2)
            source.row_factory = sqlite3.Row
            source.execute("PRAGMA query_only=ON")
            source.execute("BEGIN")
    except sqlite3.Error:
        if source:
            source.close()
        source = None
    try:
        yield source
    finally:
        if source:
            source.close()


def hidden(record):
    return any(record.get(k) for k in ("private", "hidden", "deleted", "archived",
               "isPrivate", "isHidden", "isDeleted", "isArchived", "incognito", "isIncognito",
               "isolated", "privateNote", "deletedAt", "archivedAt")) or any(
        record.get(k) in ("archived", "deleted", "hidden", "private")
        for k in ("gtdStatus", "status", "visibility"))


def available(source, ids=None):
    if source is None or ids == []:
        return {}
    query = """SELECT t.id,t.title,t.model,t.updated_at,t.metadata FROM chat_threads t
               WHERE t.is_incognito=0 AND NOT EXISTS
               (SELECT 1 FROM thread_trash d WHERE d.thread_id=t.id)"""
    try:
        columns = {r["name"] for r in source.execute("PRAGMA table_info(chat_threads)")}
        for col in ("archived_at", "deleted_at", "hidden_at", "is_archived", "is_hidden", "is_deleted"):
            if col in columns:
                query += " AND NOT COALESCE(t." + col + ",0)" if col.startswith("is_") else " AND t." + col + " IS NULL"
        if ids is not None:
            query += " AND t.id IN (" + ",".join("?" for _ in ids) + ")"
        result = {}
        for r in source.execute(query + " ORDER BY t.updated_at DESC,t.id", ids or ()):
            try:
                meta = json.loads(r["metadata"] or "{}")
            except (ValueError, TypeError):
                continue
            if isinstance(meta, dict) and not hidden(meta):
                result[r["id"]] = dict(id=r["id"], title=r["title"] or "Alma 会话",
                                       model=r["model"] or "Alma", ts=timestamp(r["updated_at"]),
                                       active=meta.get("activePath"))
        return result
    except sqlite3.Error:
        return {}


def attachment(value):
    if not isinstance(value, str):
        return None
    if value.startswith("file://"):
        url = urlsplit(value)
        if url.netloc not in ("", "localhost"):
            return None
        value = unquote(url.path)
    try:
        path = Path(value).expanduser()
        if path.is_absolute() and Path.home().resolve() in path.resolve().parents and path.is_file():
            return str(path.resolve())
    except (ValueError, OSError, RuntimeError):
        pass
    return None


def conversation(source, session, tail=False):
    columns = {r["name"] for r in source.execute("PRAGMA table_info(chat_messages)")}
    if not {"id", "thread_id", "message", "timestamp"} <= columns:
        return
    select = "id,message,timestamp," + ("metadata" if "metadata" in columns else "'{}' AS metadata")
    q = "SELECT " + select + " FROM chat_messages WHERE thread_id=?"
    if "parent_tool_call_id" in columns:
        q += " AND parent_tool_call_id IS NULL"
    active = session["active"]
    if active is None and "slot_id" in columns:
        branches = source.execute("""SELECT 1 FROM chat_messages WHERE thread_id=? AND slot_id IS NOT NULL
                                     GROUP BY slot_id HAVING COUNT(*)>1 LIMIT 1""",(session["id"],)).fetchone()
        if branches:
            return
    if active is not None:
        if not isinstance(active, list) or not all(isinstance(k, str) for k in active):
            return
        active = set(active)
    for r in source.execute(q + (" ORDER BY timestamp DESC,id DESC" if tail else " ORDER BY timestamp,id"), (session["id"],)):
        if active is not None and r["id"] not in active:
            continue
        try:
            msg = json.loads(r["message"])
            row_meta = json.loads(r["metadata"] or "{}")
        except (ValueError, TypeError):
            continue
        if not isinstance(msg, dict) or msg.get("role") not in ("user", "assistant") or hidden(msg):
            continue
        meta = msg.get("metadata") or {}
        if not isinstance(meta, dict) or hidden(meta) or not isinstance(row_meta, dict) or hidden(row_meta):
            continue
        meta = {**row_meta, **meta}
        if any(meta.get(k) for k in ("personalDuplicateOf", "isRecoveryInjected", "isCompactionSummary",
                                     "isCompactionIndicator", "subagentParentMessageId", "subagentTaskId")):
            continue
        parts = msg.get("parts")
        text, files = [], []
        for part in parts if isinstance(parts, list) else []:
            if not isinstance(part, dict) or hidden(part):
                continue
            if part.get("type") == "text" and isinstance(part.get("text"), str):
                text.append(part["text"])
            if part.get("type") == "file":
                file = attachment(part.get("path") or part.get("url"))
                if file:
                    files.append(file)
                elif isinstance(part.get("filename"), str):
                    text.append("附件 · " + Path(part["filename"]).name)
        for key in ("attachments", "endResources"):
            resources = meta.get(key)
            for item in resources if isinstance(resources, list) else []:
                if isinstance(item, dict) and not hidden(item) and (key == "attachments" or item.get("type") == "file"):
                    file = attachment(item.get("path"))
                    if file:
                        files.append(file)
        if not parts and isinstance(msg.get("content"), str):
            text.append(msg["content"])
        body = "\n".join(text).strip()
        if body.startswith(("# AGENTS.md instructions", "<environment_context>", "<system-reminder>")):
            continue
        for link in re.findall(r"\]\(<?((?:file://|/|~/)[^\n)>]+)>?\)", body):
            file = attachment(link)
            if file:
                files.append(file)
        files = list(dict.fromkeys(files))
        if not (body or files):
            continue
        user = msg["role"] == "user"
        model = "你" if user else (msg.get("model") or meta.get("model") or session["model"])
        if not isinstance(model, str):
            model = session["model"]
        author = meta.get("teamAuthor" if user else "botAuthor")
        if isinstance(author, dict) and isinstance(author.get("name"), str) and author["name"].strip():
            model = author["name"]
        identity = json.dumps([str(msg.get("id") or r["id"]),msg["role"],body,files], ensure_ascii=False)
        event = "alma-" + hashlib.sha256(identity.encode()).hexdigest()
        yield dict(event=event, ts=timestamp(r["timestamp"]), body=body, files=files,
                   model=model, who="你" if user else "alma", role="user" if user else "peer",
                   linked=True, calls=0, peer="alma:" + session["id"],
                   kind="" if user else "draft", sourceTitle=session["title"])


def handle(request, folder, alma_path=None):
    action = request.get("action")
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)
    alma_path = alma_path or Path.home() / "Library/Application Support/alma/chat_threads.db"
    with closing(sqlite3.connect(folder / "rooms.sqlite", timeout=10)) as db, db, alma_reader(alma_path) as source:
        db.row_factory = sqlite3.Row
        db.executescript("""
            CREATE TABLE IF NOT EXISTS room_sessions(room TEXT NOT NULL, session TEXT NOT NULL,
                PRIMARY KEY(room, session));
            CREATE TABLE IF NOT EXISTS rooms(id TEXT PRIMARY KEY, title TEXT, ts INTEGER);
            CREATE TABLE IF NOT EXISTS messages(seq INTEGER PRIMARY KEY, room TEXT, nonce TEXT,
                body TEXT, ts INTEGER, UNIQUE(room, nonce));
            CREATE INDEX IF NOT EXISTS messages_by_room ON messages(room, seq);
        """)
        now = int(time.time() * 1000)
        room = request.get("id")
        if action == "create":
            title = clean(request.get("title"), 120)
            room = PREFIX + uuid.uuid4().hex
            db.execute("INSERT INTO rooms VALUES(?,?,?)", (room, title, now))
            return {"id": room}
        if action == "list" or room == DEMO:
            db.execute("INSERT OR IGNORE INTO rooms VALUES(?,?,0)", (DEMO, "群聊演示",))
        if action in ("candidates", "link", "unlink"):
            if room == DEMO or not db.execute("SELECT 1 FROM rooms WHERE id=?", (room,)).fetchone():
                raise ValueError("请选择自己的任务群")
            if action == "candidates":
                linked = {r[0] for r in db.execute("SELECT session FROM room_sessions WHERE room=?", (room,))}
                return {"sessions": [dict(id=sid,title=item["title"],model=item["model"],linked=sid in linked)
                                     for sid, item in available(source).items()]}
            sid = clean(request.get("session"), 256)
            if action == "link":
                if sid not in available(source, [sid]):
                    raise ValueError("会话不可用")
                db.execute("INSERT OR IGNORE INTO room_sessions VALUES(?,?)", (room, sid))
            else:
                db.execute("DELETE FROM room_sessions WHERE room=? AND session=?", (room, sid))
            db.execute("UPDATE rooms SET ts=MAX(ts+1,?) WHERE id=?", (now, room))
            return {"ok": True}
        if action=="earlier":
            before=request.get("before")
            if type(before) is not int or not 0<before<2**63: raise ValueError("cursor")
            if db.execute("SELECT 1 FROM room_sessions WHERE room=? LIMIT 1",(room,)).fetchone():
                return {"changed":True}
            batch=db.execute("SELECT seq,body,ts FROM messages WHERE room=? AND seq<? ORDER BY seq DESC LIMIT 97",
                             (room,before)).fetchall()
            return {"before":batch[95]["seq"] if len(batch)>96 else None,
                    "messages":[dict(row,role="user",who="你",model="你",linked=True,files=[],
                                event="local-"+str(row["seq"])) for row in reversed(batch[:96])]}
        if action == "append":
            body = clean(request.get("body"), 16000)
            nonce = str(uuid.UUID(request["nonce"]))
            if not db.execute("SELECT 1 FROM rooms WHERE id=?", (room,)).fetchone():
                raise ValueError("找不到这个群聊")
            cursor = db.execute("INSERT OR IGNORE INTO messages(room,nonce,body,ts) VALUES(?,?,?,?)",
                                (room, nonce, body, now))
            if cursor.rowcount:
                db.execute("UPDATE rooms SET ts=MAX(ts,?) WHERE id=?", (now, room))
            return {"ok": True}
        if action not in ("list", "detail"):
            raise ValueError("未知操作")
        query = """SELECT r.*, (SELECT COUNT(*) FROM messages m WHERE m.room=r.id) AS count
                   FROM rooms r"""
        result = []
        for row in db.execute(query + (" WHERE id=?" if action == "detail" else "")
                              + " ORDER BY ts DESC, id", (room,) if action == "detail" else ()):
            result.append(dict(row, group=True, local=True, source="local", model="本地",
                               subjects=[], members=["你"], sources=[], units=[row["id"][5:]],
                               files=0, total=0, replies=0, collab=True, project="本地群聊"))
        links = {}
        by_room = {}
        sql = "SELECT room,session FROM room_sessions" + (" WHERE room=?" if action=="detail" else "")
        for rid,sid in db.execute(sql, (room,) if action=="detail" else ()):
            by_room.setdefault(rid,[]).append(sid)
        wanted=list(dict.fromkeys(sid for ids in by_room.values() for sid in ids))
        catalog={}
        for start in range(0,len(wanted),400):
            catalog.update(available(source,wanted[start:start+400]))
        for item in result:
            sessions={k:catalog[k] for k in by_room.get(item["id"],[]) if k in catalog}
            links[item["id"]] = sessions
            item["sources"] = ["alma:" + sid for sid in sessions]
            item["members"] += list(dict.fromkeys(s["model"] for s in sessions.values()))
            if sessions:
                item["eventStamp"] = max(s["ts"] for s in sessions.values())
                item["ts"] = max(item["ts"], item["eventStamp"])
        if action == "list":
            return {"tasks": result}
        if not result:
            raise ValueError("找不到这个群聊")
        tail = request.get("tail") is True
        messages = [dict(row, role="user", who="你", model="你", linked=True, files=[],
                         event="local-" + str(row["seq"])) for row in db.execute(
            "SELECT seq, body, ts FROM messages WHERE room=? ORDER BY seq" + (" DESC LIMIT 33" if tail else ""), (room,))]
        if tail:messages.reverse()
        task = result[0]
        events = set()
        for session in links[task["id"]].values():
            stream=conversation(source,session,tail)
            for msg in (reversed(list(islice(stream,33))) if tail else stream):
                if msg["event"] not in events:
                    events.add(msg["event"])
                    messages.append(msg)
        messages.sort(key=lambda m: m["ts"])
        partial=tail and len(messages)>32
        if partial:messages=messages[-32:]
        task["files"] = len({f for m in messages for f in m["files"]})
        task["replies"] = sum(m["role"] == "peer" for m in messages)
        task["members"] = list(dict.fromkeys(task["members"] + [m["model"] for m in messages]))
        return {"task": task, "messages": messages, "related": [], "tailOnly":partial,
                "before":messages[0]["seq"] if partial and not by_room.get(room) else None}


if __name__ == "__main__":
    os.umask(0o077)
    try:
        result = handle(json.load(sys.stdin), Path.home() / "Library/Application Support/Alma HUD/rooms")
    except (ValueError, TypeError, KeyError, sqlite3.Error, OSError):
        result = {"error": "本地群聊操作失败，请检查输入或存储权限。"}
    print(json.dumps(result, ensure_ascii=False))
