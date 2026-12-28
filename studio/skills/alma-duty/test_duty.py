"""Offline synthetic cases. No real routes, conversations, scheduler or sends."""
import importlib.util,json,tempfile,time,unittest
from pathlib import Path
from unittest.mock import patch
spec=importlib.util.spec_from_file_location("duty", Path(__file__).with_name("duty.py"))
d=importlib.util.module_from_spec(spec)
spec.loader.exec_module(d)

class Synthetic(unittest.TestCase):
    def setUp(self):
        t=tempfile.TemporaryDirectory()
        self.addCleanup(t.cleanup)
        self.root=Path(t.name).resolve()
        self.db=self.root/"s.sqlite"
        self.task="task:000000000000000001"
        self.units={}
        self.checks={}
        for k,(seat,call,agent,model) in d.CFG["models"].items():
            self.units[call]=(agent,model)
            self.checks[k]=dict(model=model,agent=agent,remaining=43,authorized=True,available=True,
                                billing="included",at=int(time.time()),proof="synthetic",safeBackground=True,
                                effort="medium" if k in ("astra","sonnet") else None)
        self.v=0
    def event(self,op,job="a",**kw):
        q=dict(task=self.task,op=op,version=self.v,job=job,**kw)
        if op=="reserve":
            for k,x in dict(checks=self.checks,approvedBrief=True,originalChecked=True,channel="group").items():
                q.setdefault(k,x)
        if op not in ("open","get","usage","reserve","revise"):
            q.setdefault("proof","synthetic")
        if op in ("sent","received","unknown","absent","result","follow","settle","followed","stopped"):
            a=self.r["jobs"][job]["assignment"]
            q.setdefault("ticket",a["ticket"])
            if op=="received":
                for k in ("agent","model","effort"):
                    q.setdefault(k,a[k])
                q.setdefault("ref",a["ref"] or "test-"+a["route"])
        self.r=d.run(q,self.db,self.units)
        self.v=self.r["version"]
        return self.r
    def start(self,role="research",**kw):
        kw.setdefault("jobs",{"a":dict(role=role,accept="check")})
        self.event("open",key="SYNTH",goal="fixture",**kw)
    def blocked(self,*args,**kw):
        with self.assertRaises(ValueError):
            self.event(*args,**kw)
    def test_direct_and_reuse(self):
        self.start("direct")
        self.blocked("reserve")
        self.event("direct")
        self.event("archive")
        self.start("direct")
        self.assertTrue(self.r["reused"] and self.r["archived"])
    def test_independent_rework_and_archive(self):
        self.start()
        self.event("reserve")
        self.event("sent")
        self.blocked("received",model="wrong")
        self.event("received")
        self.event("result",sources="synthetic source")
        self.event("reserve")
        self.assertEqual(self.r["jobs"]["a"]["assignment"]["seat"],"Carbon")
        self.event("received")
        self.event("result",counterexample="gap",fix="check source",**{"pass":False})
        self.blocked("archive")
        self.event("reserve")
        self.assertEqual(self.r["jobs"]["a"]["assignment"]["ref"],"test-neon")
        self.event("received")
        self.event("result",sources="corrected")
        self.event("reserve")
        self.event("received")
        self.event("result",counterexample="retest",**{"pass":True})
        self.event("archive")
        self.assertTrue(self.r["archived"])
    def test_no_self_review(self):
        self.start(jobs={"a":dict(role="verify",authors=["Carbon","Neon"],accept="case")})
        self.event("reserve",channel="desktop")
        self.assertEqual(self.r["jobs"]["a"]["assignment"]["seat"],"Sonnet")
        self.event("received")
        self.event("result",counterexample="gap",fix="scope",**{"pass":False})
        self.blocked("fixed",author="Sonnet")
        self.event("fixed",author="Carbon")
    def test_design(self):
        self.start("design")
        self.blocked("reserve",channel="lead")
        self.event("reserve",channel="desktop")
        self.event("received")
        self.blocked("result",options=["x","y"])
        self.event("result",options=["x","y","z"])
        self.blocked("reserve",channel="desktop")
        self.blocked("choose",choice="w")
        self.event("choose",choice="x")
        self.event("reserve",channel="desktop")
        self.assertIn("只实施已确认方向 x",self.r["jobs"]["a"]["assignment"]["heading"])
    def test_budget(self):
        self.start(unit="tokens",limit=100,longApproved="synthetic")
        self.blocked("reserve",cap=2)
        self.event("usage",used=None,proof="missing")
        self.assertEqual(self.r["budget"],"unknown")
        self.assertEqual(self.r["alerts"],[])
        def meter(u):
            return self.event("usage",unit="tokens",used=u,proof="test")["alerts"]
        self.assertEqual(meter(50),["50% 提醒"])
        self.assertEqual(meter(51),[])
        self.assertEqual(meter(81),["80% 提醒"])
        self.blocked("reserve",cap=20)
        self.event("reserve",cap=15,channel="herdr",ref="w2:p1",idleVerified=True)
        self.event("received")
        self.event("follow",existingChecked=True,existing=False)
        self.blocked("follow",existingChecked=True,existing=False)
        self.event("followed")
        self.assertEqual(meter(100),["100% 暂停"])
        self.assertEqual(self.r["followHold"],["w2:p1"])
        self.blocked("result",sources="test")
        self.event("stopped")
        self.event("result",sources="test")
        self.blocked("reserve",cap=1)
        self.event("usage",used=None,proof="missing")
        self.assertEqual(self.r["budget"],"paused")
    def test_unconfirmed(self):
        self.start()
        self.event("reserve",channel="herdr",ref="w2:p3",idleVerified=True)
        self.event("unknown")
        self.blocked("reserve")
        self.blocked("absent")
        self.blocked("result",sources="test")
        self.event("absent",notExecuted=True)
        self.blocked("reserve",channel="herdr",ref="w2:p4",idleVerified=True)
        self.event("reserve",channel="herdr",ref="w2:p3",idleVerified=True)
        self.event("received")
        self.blocked("follow",existingChecked=True,existing=False)
    def test_concurrent_holds(self):
        self.start(jobs={k:dict(role="research",accept="source") for k in ("a","b")},limit=100,unit="pt")
        self.event("usage",used=40,unit="pt",proof="fake")
        self.event("reserve",cap=40)
        self.blocked("reserve","b",cap=21)
        self.event("reserve","b",cap=20)
    def test_correction(self):
        self.start(jobs={"a":dict(role="direct",accept="A"),"b":dict(role="direct",accept="B"),
                         "c":dict(role="direct",accept="C",after=["a"])})
        self.blocked("direct","c")
        for k in "abc":
            self.event("direct",k)
        self.event("archive")
        self.event("revise",change="A2")
        self.assertEqual(self.r["affected"],["a","c"])
        self.assertEqual(self.r["jobs"]["b"]["state"],"done")
        self.assertEqual(self.r["ready"],["a"])
    def test_change_during_flight(self):
        self.start()
        self.event("reserve")
        self.event("revise",change="new")
        self.blocked("received")
        self.event("settle",ended=True)
        self.event("revise",change="new")
        self.assertEqual(self.r["jobs"]["a"]["rev"],2)
    def test_quota_and_desktop_fallback(self):
        self.start()
        self.checks["neon"]["remaining"]=0
        self.blocked("reserve",channel="desktop")
        self.event("reserve",channel="desktop",agyQuotaDenied=True,notExecuted=True,textOnly=True)
        self.assertEqual(self.r["jobs"]["a"]["assignment"]["route"],"neonMac")
    def test_fees_and_stale(self):
        self.start("chinese")
        self.checks["flash"].update(billing="approved",approvedLeft=3,maxCost=4,approval="test")
        self.checks["neon"]["at"]-=900
        self.blocked("reserve",channel="lead")
        self.checks["flash"]["maxCost"]=2
        self.event("reserve",channel="lead")
    def test_herdr_and_room(self):
        self.start("build",formal=True)
        meta=self.root/"AI-Collab"/"群聊"/self.task[5:]/".任务.json"
        meta.parent.mkdir(parents=True)
        meta.write_text(json.dumps(dict(task=self.task,host="1"*36)))
        kw=dict(channel="herdr",ref="w4:p1",worktree="/isolated",idleVerified=True,hostDecision="fixture")
        with patch.object(d,"HOME",self.root),patch.object(d,"branch",return_value="feat/a"):
            self.blocked("reserve",**kw)
            self.event("reserve",paneCwd="/isolated",**kw)
        a=self.r["jobs"]["a"]["assignment"]
        self.assertEqual(a["command"],["alma","herdr","send","--pane","w4:p1"])
        self.assertIn(self.task,a["heading"])
        self.event("received")
        self.event("result")
        with patch.object(d,"HOME",self.root):
            self.event("reserve",hostDecision="review")
        self.assertEqual(self.r["jobs"]["a"]["assignment"]["seat"],"Carbon")
    def test_main_and_worktree(self):
        with patch.object(d.subprocess,"check_output",side_effect=["main",str(self.root)]):
            with self.assertRaises(ValueError):
                d.branch(str(self.root))
        with patch.object(d.subprocess,"check_output",side_effect=["feat/a",str(self.root),"/g/worktrees/a","/g"]):
            self.assertEqual(d.branch(str(self.root)),"feat/a")
    def test_old_model(self):
        self.start("build")
        self.units["codex-astra"]=("codex","gpt-6.2-astra")
        self.blocked("reserve")
    def test_no_roster(self):
        self.start()
        self.units.clear()
        self.blocked("reserve")
    def test_same_card_and_pane(self):
        self.start()
        self.event("reserve",channel="herdr",ref="w4:p8",idleVerified=True)
        self.event("received")
        src=d.run(dict(op="locate",pane="w4:p8"),self.db,self.units)
        self.assertEqual(src,d.run(dict(op="locate",key="SYNTH"),self.db,self.units))
        self.assertEqual(src["task"],self.task)
        card=d.run(dict(op="card",**src),self.db,self.units)
        self.assertEqual(card["jobs"][0]["state"],"received")
        self.assertNotIn("w4:p8",str(card))
        self.assertFalse(card["jobs"][0]["accepted"])
        self.event("result",sources="test")
        self.blocked("reserve",channel="herdr",ref="w4:p8",idleVerified=True)
    def test_no_cross_task(self):
        self.start()
        self.event("reserve",channel="herdr",ref="w4:p7",idleVerified=True)
        self.task="task:000000000000000002"
        self.event("open",key="new",goal="fixture",jobs={"a":dict(role="research",accept="check")})
        self.blocked("reserve",channel="herdr",ref="w4:p7",idleVerified=True)
    def test_plan_is_read_only(self):
        self.start("chinese")
        res=d.run(dict(op="plan",task=self.task,job="a",checks=self.checks),self.db,self.units)
        self.assertEqual(res["candidate"]["seat"],"DeepSeek")
        self.assertFalse(res["reserved"])
        self.assertEqual(self.event("get")["version"],1)
    def test_reuse_existing_follow(self):
        self.start(unit="pt",limit=100,longApproved="synthetic")
        self.event("usage",unit="pt",used=10,proof="fake")
        self.event("reserve",channel="herdr",ref="w4:p7",idleVerified=True,cap=5)
        self.event("received")
        self.event("follow",existingChecked=True,existing=True)
        self.assertNotIn("command",self.r["jobs"]["a"]["follow"])
        self.event("stopped")
    def test_core_reserve_locate_unknown(self):
        self.start()
        kw=dict(channel="herdr",ref="hc:t8",idleVerified=True)
        self.blocked("reserve",channel="herdr",ref="hc:t8",idleVerified=False)
        self.event("reserve",**kw)
        self.assertEqual(self.r["jobs"]["a"]["assignment"]["command"],
                         ["alma","herdr","send","--pane","hc:t8"])
        self.event("sent")
        self.event("unknown")
        self.assertEqual(d.run({"op":"locate","pane":"hc:t8"},self.db,self.units),{"task":self.task})
        self.blocked("reserve",**kw)
        self.blocked("reserve",channel="herdr",ref="w1:p8",idleVerified=True)
        self.blocked("absent")
        self.blocked("received",ref="hc:t8 ")
        self.blocked("received",ref="hc:t88")
        self.assertEqual(self.event("get")["jobs"]["a"]["state"],"unknown")
        self.event("received",ref="hc:t8")
        self.event("result",sources="fixture")
    def test_core_follow_stop(self):
        self.start(unit="pt",limit=10,longApproved="synthetic")
        self.event("usage",unit="pt",used=4,proof="fixture")
        self.event("reserve",channel="herdr",ref="hc:t128",cap=4,idleVerified=True)
        self.event("received")
        self.event("follow",existingChecked=True,existing=False)
        base=["alma","herdr","follow","--pane","hc:t128"]
        self.assertEqual(self.r["jobs"]["a"]["follow"]["command"],base+["--max-nudges","0"])
        self.event("followed")
        self.assertEqual(self.r["jobs"]["a"]["follow"]["stopCommand"],base+["--stop"])
        self.event("usage",unit="pt",used=10,proof="fixture")
        self.assertEqual(self.r["followHold"],["hc:t128"])
        self.blocked("stopped",ref="hc:t1")
        self.blocked("result",sources="fixture")
        self.event("stopped",ref="hc:t128")
        self.assertFalse(self.r["followHold"])
        self.blocked("stopped")
        self.event("result",sources="fixture")
    def test_core_reuse_follow(self):
        self.start(unit="pt",limit=100,longApproved="synthetic")
        self.event("usage",unit="pt",used=1,proof="test")
        self.event("reserve",channel="herdr",ref="hc:t8",cap=2,idleVerified=True)
        self.event("received")
        self.event("follow",existingChecked=True,existing=True)
        f=self.r["jobs"]["a"]["follow"]
        self.assertNotIn("command",f)
        self.assertEqual(f["stopCommand"],["alma","herdr","follow","--pane","hc:t8","--stop"])
        self.event("stopped")
    def test_core_and_legacy_distinct(self):
        self.start()
        self.event("reserve",channel="herdr",ref="hc:t8",idleVerified=True)
        first=self.task
        self.task="task:000000000000000002"
        self.event("open",key="other",goal="fixture",jobs={"a":dict(role="research",accept="check")})
        self.blocked("reserve",channel="herdr",ref="hc:t8",idleVerified=True)
        self.event("reserve",channel="herdr",ref="w1:p8",idleVerified=True)
        for pane,task in (("hc:t8",first),("w1:p8",self.task)):
            self.assertEqual(d.run({"op":"locate","pane":pane},self.db,self.units)["task"],task)
    def test_bad_panes_fail_closed(self):
        self.start()
        for bad in ["hc:t","hc:8","hc:p8","hc:tb8","hc:sp8","t8","HC:t8","hc:t-8",
                    "hc:t８","hc:t8a","hc:t8/2","hc:t8\n"," hc:t8","hc:t8 ","hc:t8 --stop",
                    "hc:t8;echo","herdr:hc:t8","remote/hc:t8","w:p1","w1:p","w1:t2",
                    "w1:p1\n","w１:p1","",None,True,8,[],{}]:
            with self.subTest(bad=bad):
                with self.assertRaisesRegex(ValueError,"无效 pane"):
                    self.event("reserve",channel="herdr",ref=bad,idleVerified=True)
                with self.assertRaisesRegex(ValueError,"无效 pane"):
                    d.run(dict(op="locate",pane=bad,key="SYNTH"),self.db,self.units)
        self.assertEqual(self.event("get")["version"],1)
    def test_version(self):
        self.start()
        self.v=0
        self.blocked("reserve")
if __name__=="__main__":
    unittest.main(verbosity=2)
