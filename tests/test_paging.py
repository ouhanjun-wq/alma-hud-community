import json, runpy, sqlite3, tempfile, unittest
from pathlib import Path

HERE=Path(__file__).resolve().parent
handle=runpy.run_path(str(HERE.parent/"hud-suite/bridge/public_rooms.py"))["handle"]

class RoomPages(unittest.TestCase):
    def test_local_cursor_and_linked_tail(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp)
            source=runpy.run_path(str(HERE/"fixture_sessions.py"))["build"](root)
            folder=root/"rooms"
            def call(action,**kw):
                return handle(dict(action=action,**kw),folder,source)
            a,b=[call("create",title=x)["id"] for x in ("A","B")]
            with sqlite3.connect(folder/"rooms.sqlite") as db:
                db.executemany("INSERT INTO messages(room,nonce,body,ts) VALUES(?,?,?,?)",
                    [(r,str(i),r+str(i),i) for i in range(250) for r in (a,b)])
            head=call("detail",id=a,tail=True)
            self.assertEqual(len(head["messages"]),32)
            all_rows=head["messages"]
            while head["before"]:
                head=call("earlier",id=a,before=head["before"])
                self.assertLessEqual(len(head["messages"]),96)
                all_rows=head["messages"]+all_rows
            self.assertEqual(all_rows,call("detail",id=a)["messages"])
            with sqlite3.connect(source) as db:
                for i in range(100):
                    msg=json.dumps(dict(id=str(i),role="user",content=str(i)))
                    db.execute("INSERT INTO chat_messages VALUES(?,?,?,?,?,?)",
                               ("z"+str(i),"beta",msg,1811111100+i,"{}",None))
            c=call("create",title="linked")["id"]
            call("link",id=c,session="beta")
            for room in (a,c):
                if room==a:call("link",id=a,session="beta")
                full=call("detail",id=room)
                head=call("detail",id=room,tail=True)
                self.assertTrue(head["tailOnly"])
                self.assertIsNone(head["before"])
                self.assertEqual(head["messages"],full["messages"][-32:])
