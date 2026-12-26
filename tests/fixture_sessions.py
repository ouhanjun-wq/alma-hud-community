import json
from pathlib import Path
import sqlite3
import sys


def build(home):
    path = home / "Library/Application Support/alma/chat_threads.db"
    path.parent.mkdir(parents=True)
    f = home / "Fixture.md"
    f.write_text("synthetic")
    with sqlite3.connect(path) as db:
        db.executescript("""
        CREATE TABLE chat_threads(id TEXT PRIMARY KEY,title TEXT,model TEXT,updated_at INTEGER,
         is_incognito INTEGER,metadata TEXT);
        CREATE TABLE thread_trash(thread_id TEXT);
        CREATE TABLE chat_messages(id TEXT PRIMARY KEY,thread_id TEXT,message TEXT,timestamp INTEGER,
         metadata TEXT,parent_tool_call_id TEXT);
        """)
        for sid, meta, private in [
            ("alpha", {"activePath":["u","a","dup","hidden","inner"]}, 0),
            ("beta", {}, 0), ("archived", {"gtdStatus":"archived"}, 0),
            ("gone", {}, 0), ("secret", {}, 1)]:
            db.execute("INSERT INTO chat_threads VALUES(?,?,?,?,?,?)",
                       (sid,sid,"Model " + sid,1760000000,private,json.dumps(meta)))
        db.execute("INSERT INTO thread_trash VALUES('gone')")
        def message(tid, key, identity, role, parts, row_meta=None, parent=None):
            content = json.dumps(dict(id=identity,role=role,parts=parts))
            db.execute("INSERT INTO chat_messages VALUES(?,?,?,?,?,?)",
                       (key,tid,content,1760000001,json.dumps(row_meta or {}),parent))
        public = [dict(type="text",text="Public question")]
        message("alpha","u","question","user",public)
        message("beta","fork","question","user",public)
        message("alpha","a","a","assistant",[dict(type="reasoning",text="HIDDEN"),
            dict(type="tool-call",text="HIDDEN"),dict(type="text",text="Public answer")],
            dict(botAuthor={"name":"Test Author"},endResources=[dict(type="file",path=str(f))]))
        message("beta","b","b","assistant",[dict(type="text",text="Second answer")])
        for key, meta, parent in [("dup",{"personalDuplicateOf":"a"},None),("hidden",{"private":True},None),
                                  ("inner",{},"tool"),("old-version",{},None)]:
            message("alpha",key,key,"assistant",[dict(type="text",text="HIDDEN")],meta,parent)
    return path


if __name__ == "__main__":
    build(Path(sys.argv[1]))
