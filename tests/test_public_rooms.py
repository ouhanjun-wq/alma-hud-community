import concurrent.futures
import json
import os
from pathlib import Path
import sqlite3
import runpy
import subprocess
import sys
import tempfile
import unittest
import uuid


SCRIPT = Path(__file__).resolve().parents[1] / "hud-suite/bridge/public_rooms.py"


class FreshRooms(unittest.TestCase):
    def test_link_visibility_and_history(self):
        with tempfile.TemporaryDirectory() as tmp:
            home = Path(tmp)
            alma = runpy.run_path(str(Path(__file__).with_name("fixture_sessions.py")))["build"](home)
            def call(action, **args):
                out = subprocess.check_output([sys.executable, "-IB", str(SCRIPT)],
                    input=json.dumps(dict(action=action, **args)).encode(), env=dict(os.environ, HOME=tmp))
                return json.loads(out)
            room = call("create", title="Room")["id"]
            other = call("create", title="Other")["id"]
            choices = call("candidates", id=room)["sessions"]
            self.assertEqual({r["id"] for r in choices}, {"alpha", "beta"})
            self.assertIn("error", call("link", id=room,session="secret"))
            for sid in ("alpha", "alpha", "beta"):
                self.assertTrue(call("link", id=room, session=sid)["ok"])
            detail = call("detail",id=room)
            self.assertEqual({m["body"] for m in detail["messages"]},{"Public question","Public answer","Second answer"})
            self.assertEqual(len(detail["messages"]), 3)
            answer = next(m for m in detail["messages"] if m["body"] == "Public answer")
            self.assertEqual((answer["model"],answer["files"],answer["ts"]),
                             ("Test Author",[str((home/"Fixture.md").resolve())],1760000001000))
            self.assertFalse(call("detail",id=other)["messages"])
            store = home / "Library/Application Support/Alma HUD/rooms/rooms.sqlite"
            with sqlite3.connect(store) as db:
                self.assertEqual(db.execute("select count(*) from messages").fetchone()[0],0)
            with sqlite3.connect(alma) as db:
                db.execute("update chat_threads set is_incognito=1 where id='alpha'")
            self.assertEqual(call("detail",id=room)["task"]["sources"], ["alma:beta"])
            self.assertNotIn("Public answer",str(call("detail",id=room)))
            call("unlink",id=room,session="beta")
            self.assertFalse(call("detail",id=room)["messages"])
            self.assertNotIn(b"Public answer",store.read_bytes())

    def test_restart_isolation_and_retry(self):
        with tempfile.TemporaryDirectory() as home:
            def send(action, **fields):
                out = subprocess.check_output([sys.executable, "-IB", str(SCRIPT)],
                    input=json.dumps(dict(fields, action=action)).encode(),
                    env=dict(os.environ, HOME=home))
                return json.loads(out)
            demo, = send("list")["tasks"]
            self.assertEqual(demo["id"], "task:local-demo")
            self.assertEqual(send("detail", id=demo["id"])["messages"], [])
            first, second = (send("create", title="同名任务")["id"] for _ in range(2))
            self.assertNotEqual(first, second)
            def append(nonce):
                return send("append", id=first, body="历史 <tag>\n第二行", nonce=nonce)
            nonce = str(uuid.uuid4())
            with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
                results = list(pool.map(append, [nonce, nonce, str(uuid.uuid4())]))
            self.assertTrue(all(item.get("ok") for item in results))
            records = send("detail", id=first)["messages"]
            self.assertEqual(len(records), 2)
            self.assertTrue(all(m["role"] == "user" and m["body"] == "历史 <tag>\n第二行" for m in records))
            self.assertEqual(send("detail", id=second)["messages"], [])
            self.assertIn("error", send("append", id="task:foreign", body="x", nonce=nonce))
            self.assertIn("error", send("create", title="  "))


if __name__ == "__main__":
    unittest.main()
