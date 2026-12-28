"""Local state transitions only. No model, network, message or scheduler API."""
import json, os, re, sqlite3, subprocess, sys, time, uuid
from pathlib import Path

CFG = json.loads(Path(__file__).with_name("routes.json").read_text(encoding="utf-8"))
HOME = Path.home()
# A standalone skill must never depend on a developer's CLI or private roster.
if os.environ.get("ALMA_DATA_DIR"):
    data = Path(os.environ["ALMA_DATA_DIR"])
else:
    data = HOME / "Library" / "Application Support" / "alma"
STATE = (data/"hud-duty/orders.sqlite" if os.environ.get("ALMA_DATA_DIR") else HOME/".local/share/alma-duty/orders.sqlite")
def configure():
    override=data/"hud-duty-routes.json"
    if not override.exists():return
    if override.is_symlink():raise ValueError("拒绝链接")
    models=json.loads(override.read_text(encoding="utf-8"))["models"]
    for key,row in models.items():
        if key not in CFG["models"] or not isinstance(row,list) or len(row)!=4 or not all(isinstance(x,str) for x in row) or row[0]!=CFG["models"][key][0] or row[2]!=CFG["models"][key][2] or bool(row[1])!=bool(CFG["models"][key][1]) or not row[3]:
            raise ValueError("保留身份、渠道和名册要求，只改呼号与实际型号")
    CFG["models"].update(models)
ROOM = re.compile(r"task:[0-9a-f]{18}")
PANE = re.compile(r"(?:hc:t[0-9]+|w[0-9]+:p[0-9]+)")
OPEN = ("reserved","sent","unknown","received")

def need(ok, why):
    if not ok:
        raise ValueError(why)

def pane_id(value):
    # The full local pane ID is an opaque key. Never strip or coerce it.
    need(isinstance(value,str) and PANE.fullmatch(value),"无效 pane，需 hc:t数字 或 w数字:p数字")
    return value

def label(s):
    need(isinstance(s,str) and 0 < len(s.strip()) <= 600 and "\n" not in s, "缺少简短记录或证据")
    return s.strip()

def natural(x):
    need(type(x) is int and x >= 0, "用量须为同单位非负整数")
    return x

def inventory():
    roster=data/"legion"/"legion.json"
    if not roster.is_file() or roster.is_symlink():
        return {}
    doc=json.loads(roster.read_text(encoding="utf-8"))
    return {u["callsign"]:(u["agent"],u.get("model") or u.get("modelId"))
            for u in doc.get("units",[]) if u.get("callsign") and u.get("agent")}

def matches(key, units):
    seat, call, agent, model = CFG["models"][key]
    return not call or units.get(call) == (agent,model)

def check_room(task):
    path = HOME/"AI-Collab"/"群聊"/task[5:]/".任务.json"
    need(path.resolve()==path and path.is_file(), "缺正式原群，先由 Codex 用原号登记")
    meta = json.loads(path.read_text(encoding="utf-8"))
    need(meta.get("task")==task and not meta.get("host_source") and
         re.fullmatch("[0-9a-f-]{36}",meta.get("host","")), "群号或主持不匹配，保留历史，核对 Codex 主持")

def branch(folder):
    p = Path(folder)
    need(p.is_absolute() and p.is_dir() and p.resolve()==p, "需真实独立工作树")
    def git(*args):
        env={k:v for k,v in os.environ.items() if not k.startswith("GIT_")}
        return subprocess.check_output(["git","-C",str(p),"rev-parse",*args],
                                       text=True,timeout=4,env=env).strip()
    name=git("--abbrev-ref","HEAD")
    need(Path(git("--show-toplevel"))==p and name not in ("HEAD","main","master") and
         Path(git("--absolute-git-dir")).resolve() != (p/git("--git-common-dir")).resolve(),
         "仅允许独立 worktree 和非主分支")
    return name

def start(q):
    kinds = q["jobs"]
    need(isinstance(kinds,dict) and kinds,"缺分工")
    jobs={}
    for k,j in kinds.items():
        need(re.fullmatch(r"[a-z][a-z0-9_-]{0,31}",k),"任务项编号无效")
        role=j["role"]
        need(role in ("research","chinese","design","build","direct","verify"),"职责不明")
        deps=j.get("after",[])
        need(isinstance(deps,list) and all(d in jobs for d in deps),"按依赖顺序登记，禁止环")
        authors=j.get("authors",[])
        need(isinstance(authors,list) and all(s in CFG["seats"]+["Alma"] for s in authors),"待核作者身份")
        need((role=="verify")==bool(authors),"独立验已有成品须标明实际作者")
        jobs[k]=dict(role=role,stage=role,after=deps,accept=label(j["accept"]),rev=1,
                     state="ready",authors=authors,links={},effort=j.get("effort","medium"))
        need(jobs[k]["effort"] in ("medium","high"),"工程只用 medium/high")
    limit=q.get("limit")
    if limit is not None:
        need(natural(limit)>0,"上限必须大于零")
        label(q["unit"])
    night=q.get("longApproved")
    return dict(task=q.get("task") or "task:"+uuid.uuid4().hex[:18],key=label(q["key"]),
                goal=label(q["goal"]),formal=q.get("formal") is True,jobs=jobs,
                limit=limit,unit=q.get("unit"),used=None,warnings=[],history=[],
                night=label(night) if night else None,archived=False)

def ready(b,j):
    return not j.get("obsolete") and j["state"]=="ready" and all(b["jobs"][x]["state"]=="done" and not b["jobs"][x].get("obsolete") for x in j["after"])

def budget(b):
    if b["limit"] and b.get("peak",0)>=b["limit"]:
        return "paused"
    if b["limit"] is None or b["used"] is None or not 0<=time.time()-b.get("measuredAt",0)<=300:
        return "unknown"
    return "open"

def sample(b,q):
    u=q["used"]
    if u is not None:
        need(q["unit"]==b["unit"] and b["limit"] and natural(u)>=b.get("peak",0),"单位或累计值不符")
        b["peak"]=u
    b["used"]=u
    b["meter"]=label(q["proof"])
    b["measuredAt"]=int(time.time())
    b["alerts"]=[]
    if u is not None:
        for pct in CFG["thresholds"]:
            if 100*u>=pct*b["limit"] and pct not in b["warnings"]:
                b["warnings"].append(pct)
                b["alerts"].append(str(pct)+"%"+(" 暂停" if pct==100 else " 提醒"))

def gate(b, q):
    need(budget(b)!="paused","已到限，暂停新增派发和续办")
    if b["limit"] is not None:
        need(budget(b)=="open" and 0<=time.time()-b["measuredAt"]<=300,"缺近期任务累计用量")
        held=sum(x.get("hold",0) for x in b["jobs"].values())
        need(natural(q["cap"])>0 and b["used"]+held+q["cap"]<=b["limit"],"含在途预留后超限")

def choose(j,q,units):
    skipped=[]
    for key in CFG["choices"][j["stage"]]:
        seat,call,agent,model=CFG["models"][key]
        x=q.get("checks",{}).get(key,{})
        reason=None
        if j["stage"]=="verify" and seat in j["authors"]:
            reason="原作者"
        elif j["stage"]!="verify" and j["authors"] and seat!=j["authors"][-1]:
            reason="定向返工保留原作者"
        elif j["stage"]=="verify" and key!="carbon" and "Carbon" not in j["authors"] and not q.get("carbonBlocked"):
            reason="缺 Carbon 受阻依据"
        elif not matches(key,units) or x.get("model")!=model or x.get("agent")!=agent:
            reason="名册或实际型号渠道未核实"
        elif not (x.get("authorized") is True and x.get("available") is True and
                  type(x.get("remaining")) in (int,float) and 0<x["remaining"]<=100 and
                  0<=time.time()-x.get("at",0)<=300 and x.get("proof")):
            reason="授权、实时额度或证据不足"
        elif x.get("billing")!="included" and not (key=="flash" and x.get("billing")=="approved"
              and natural(x.get("maxCost",0))>0 and x["maxCost"]<=natural(x["approvedLeft"]) and x.get("approval")):
            reason="费用未核准"
        elif agent.startswith("desktop-") and x.get("safeBackground") is not True:
            reason="后台条件未证实"
        elif key=="neonMac" and not (q.get("textOnly") is True and q.get("agyQuotaDenied") is True and q.get("notExecuted") is True):
            reason="仅限未执行且因额度受阻的文字"
        elif key=="sonnet" and x.get("effort")!="medium":
            reason="Sonnet 只用中等"
        elif key=="astra" and x.get("effort")!=j["effort"]:
            reason="Astra 强度未匹配"
        if not reason:
            return dict(route=key,seat=seat,agent=agent,model=model,effort=x.get("effort"),
                        proof=label(x["proof"]),billing=x["billing"],skipped=skipped)
        skipped.append(key+" "+reason)
    raise ValueError("受阻，"+"，".join(skipped))

def reserve(b,j,q,units):
    need(ready(b,j) and j["stage"]!="direct","依赖未完成、已有原单或应直办")
    gate(b,q)
    r=choose(j,q,units)
    channel=q["channel"]
    allowed={"codex":("herdr","group"),"agy":("herdr","group"),"alma":("lead","group"),
             "desktop-claude":("desktop",),"desktop-gemini":("desktop",)}
    need(q.get("approvedBrief") is True and q.get("originalChecked") is True,"先核准改写稿与原单")
    need(channel in allowed[r["agent"]],"交接渠道与实机不符")
    if j["stage"]=="build":
        folder=q["worktree"]
        r.update(worktree=folder,branch=branch(folder))
        need(not any(z is not j and z.get("assignment",{}).get("worktree")==folder and
                     z["state"] in OPEN for z in b["jobs"].values()),"工作树已有在途写入")
    if b["formal"]:
        check_room(b["task"])
        r["hostDecision"]=label(q["hostDecision"])
    if r["route"]=="flash" and r["billing"]=="approved":
        x=q["checks"]["flash"]
        pending=sum(z.get("assignment",{}).get("maxCost",0) for z in b["jobs"].values() if z["state"] in OPEN)
        need(pending+x["maxCost"]<=x["approvedLeft"],"Flash 含在途额度不足")
        r["maxCost"]=x["maxCost"]
    old=j["links"].get(r["route"])
    if old:
        need(j["channels"][r["route"]]==channel,"不得跨渠道重发原单")
    j.setdefault("channels",{})[r["route"]]=channel
    if old:
        need(q.get("ref",old)==old,"必须复用原单")
    ref=old or q.get("ref")
    if channel=="herdr":
        if "worktree" in r:
            need(q.get("paneCwd")==r["worktree"],"pane 未绑定目标工作树")
        pane_id(ref)
        need(q.get("idleVerified") is True,"需核实本任务空闲 pane")
        need(not any(z.get("assignment",{}).get("ref")==ref and z["state"] in OPEN for z in b["jobs"].values()),"pane 已在途")
        need(not any(ref==rid and route!=r["route"] for z in b["jobs"].values()
                     for route,rid in z["links"].items()),"独立复核不得借用原作者 pane")
    if ref:
        j["links"][r["route"]]=label(ref)
    ticket=b["task"]+"/"+q["job"]+"/"+str(j["rev"])+"/"+j["stage"]+"/"+str(len(b["history"])+1)
    r.update(channel=channel,ref=ref,ticket=ticket,
             heading="["+ticket+"] "+j["stage"]+" · 验收 "+j["accept"]+
             (" · 依赖 "+",".join(j["after"]) if j["after"] else "")+
             (" · 仅在 "+r["branch"]+" 独立工作树操作，禁碰或推 main，禁自行提交发布" if "branch" in r else "")+
             (" · 仅出三个方向，待用户确认" if j["stage"]=="design" else "")+
             (" · 只实施已确认方向 "+j["choice"] if j["stage"]=="implement" else "")+
             (" · 独立查反例，列复现、证据和不通过项" if j["stage"]=="verify" else "")+
             " · 不转派，不扩大权限或费用。")
    if channel=="herdr":
        r["command"]=["alma","herdr","send","--pane",ref]
    j.pop("receipt",None)
    j.update(state="reserved",assignment=r,hold=q.get("cap",0) if b["limit"] else 0)

def revise(b,key,note):
    affected={key}
    for k,j in b["jobs"].items():
        if k in affected or affected.intersection(j["after"]):
            affected.add(k)
    b["affected"]=sorted(affected)
    b["archived"]=False
    b.pop("delivery",None)
    b.pop("decision",None)
    if any(b["jobs"][k]["state"] in OPEN for k in affected):
        for k in affected:
            b["jobs"][k]["obsolete"]=note
        return
    for k,j in b["jobs"].items():
        if k in affected:
            j.pop("obsolete",None)
            j.update(rev=j["rev"]+1,stage=j["role"],state="ready",change=note)
            for field in ("options","choice","confirmation","draft","sources","result","check","assignment","follow","receipt","target"):
                j.pop(field,None)

def feedback(b,j,q):
    op=q["op"]
    a=j["assignment"]
    need(a["ticket"]==q["ticket"] and j["state"] in OPEN,"原单不匹配或已处理")
    proof=label(q["proof"])
    if a["channel"]=="herdr":
        ref=pane_id(a["ref"])
        if "ref" in q:
            need(pane_id(q["ref"])==ref,"回执来源不符")
        if j.get("follow"):
            need(j["follow"]["ref"]==ref,"跟进来源不符")
    if op=="stopped":
        need(j.get("follow") and a["channel"]=="herdr","缺原跟进")
        j.pop("follow")
        return
    if op=="settle":
        need(not j.get("follow"),"先核对跟进已停止")
        need(j.get("obsolete") and q.get("ended") is True,"只清理已终止的过期原单")
        j.update(state="superseded",hold=0)
        return
    need(not j.get("obsolete"),"改口已冻结原单，先核实结束")
    if op in ("sent","unknown","absent","received"):
        a.pop("command",None)
        need(j["state"]!="received","已收单，不重发")
        if op=="absent":
            need(q.get("notExecuted") is True,"未证实未执行，冻结原单")
            j.update(state="ready",hold=0)
            if q.get("releaseRef") is True:
                j["links"].pop(a["route"],None)
        elif op=="received":
            need(q["model"]==a["model"] and q["agent"]==a["agent"] and
                 q.get("effort")==a["effort"],"实际署名/强度不匹配，暂停核对")
            ref=label(q["ref"])
            need(not a["ref"] or a["ref"]==ref,"回执来源不符")
            a["ref"]=ref
            j["links"][a["route"]]=ref
            j.update(state=op)
        else:
            need(op=="unknown" or j["state"]=="reserved","不重复提交")
            j.update(state=op)
        j["receipt"]=proof
        return
    need(j["state"]=="received","未核对收单")
    if op=="follow":
        need(b["night"] and budget(b)=="open" and a["channel"]=="herdr" and not j.get("follow"),
             "仅跟进已授权、未跟进且有用量的原长单")
        need(type(q.get("existing")) is bool and 0<=time.time()-b["measuredAt"]<=300 and q.get("existingChecked") is True,"续办前先核对原跟进和最新预算")
        j["follow"]=dict(proof=proof,ref=a["ref"],status="existing" if q["existing"] else "reserved")
        if q["existing"]:
            j["follow"]["stopCommand"]=["alma","herdr","follow","--pane",ref,"--stop"]
        else:
            j["follow"]["command"]=["alma","herdr","follow","--pane",a["ref"],"--max-nudges","0"]
        return
    if op=="followed":
        need(j["follow"]["status"]=="reserved","跟进状态不符")
        j["follow"].pop("command",None)
        j["follow"].update(status="confirmed",receipt=proof,
                           stopCommand=["alma","herdr","follow","--pane",ref,"--stop"])
        return
    need(op=="result","未知操作")
    need(not j.get("follow"),"先核对跟进已停止，记 stopped 凭证")
    j.update(hold=0)
    if b["limit"]:
        b["measuredAt"]=0  # reconcile settled spend before reserving another call
    if j["stage"]=="verify":
        need(a["seat"] not in j["authors"],"不得自验")
        j["check"]=dict(by=a["seat"],proof=proof,case=label(q["counterexample"]))
        if q["pass"] is True:
            j.update(state="done")
        else:
            need(q["pass"] is False,"缺验收结论")
            j.update(stage="implement" if j["role"]=="design" else j["role"],
                     state="ready",rev=j["rev"]+1,change=label(q["fix"]))
            if j["role"]=="verify":
                j.update(state="return_to_author",target=j["authors"])
        return
    if a["seat"] not in j["authors"]:
        j["authors"].append(a["seat"])
    if j["stage"]=="design":
        opts=[label(s) for s in q["options"]]
        need(isinstance(q["options"],list) and len(set(opts))==len(opts)==3,"必须三个不同方向")
        j.update(options=opts,state="waiting_choice",draft=proof)
    else:
        if j["role"]=="research":
            j["sources"]=label(q["sources"])
        j.update(result=proof,stage="verify",state="ready")

def apply(b,q,units,db):
    op=q["op"]
    if op=="usage":
        sample(b,q)
        return
    need(not b["archived"] or op=="revise","已归档，改口须明确修订")
    if op=="archive":
        need(all(j["state"]=="done" and not j.get("obsolete") for j in b["jobs"].values()),"尚未验收")
        if b["formal"]:
            check_room(b["task"])
            b["decision"]=label(q["hostDecision"])
        b.update(archived=True,delivery=label(q["proof"]))
        return
    key=q["job"]
    j=b["jobs"][key]
    if op=="reserve":
        reserve(b,j,q,units)
        a=j["assignment"]
        if a["channel"]=="herdr":
            db.execute("INSERT OR IGNORE INTO panes(pane,task) VALUES(?,?)",(a["ref"],b["task"]))
            need(db.execute("SELECT task FROM panes WHERE pane=?",(a["ref"],)).fetchone()[0]==b["task"],"pane 已绑定另一任务")
    elif op=="direct":
        need(budget(b)!="paused" and ready(b,j) and j["role"]=="direct","仅直办")
        j.update(state="done",result=label(q["proof"]),authors=["Alma"])
    elif op=="fixed":
        need(j["state"]=="return_to_author" and not j.get("obsolete") and q["author"] in j["target"],"只接原作者修订")
        j.update(state="ready",result=label(q["proof"]))
    elif op=="choose":
        need(not j.get("obsolete") and j["state"]=="waiting_choice" and q["choice"] in j["options"],"待用户确认具体方向")
        j.update(choice=q["choice"],confirmation=label(q["proof"]),stage="implement",state="ready")
    elif op=="revise":
        revise(b,key,label(q["change"]))
    else:
        feedback(b,j,q)

def view(b):
    return dict(task=b["task"],version=len(b["history"]),goal=b["goal"],jobs=b["jobs"],
                affected=b.get("affected",[]),ready=[k for k,j in b["jobs"].items() if ready(b,j) and budget(b)!="paused" and (not b["limit"] or budget(b)=="open" or j["role"]=="direct")],
                formal=b["formal"],budget=budget(b),used=b["used"],limit=b["limit"],unit=b["unit"],
                warnings=b["warnings"],archived=b["archived"],delivery=b.get("delivery"),
                followHold=[j["follow"]["ref"] for j in b["jobs"].values() if j.get("follow") and (budget(b)!="open" or j.get("obsolete"))])

def run(q,path=STATE,units=None):
    op=q["op"]
    if op in ("reserve","audit","plan") and units is None:
        units=inventory()
    if op=="audit":
        return {k:("desktop-check" if not row[1] else matches(k,units)) for k,row in CFG["models"].items()}
    if op=="open":
        need("task" not in q or ROOM.fullmatch(q["task"]),"任务号不合规")
    elif op!="locate":
        need(ROOM.fullmatch(q["task"]),"需完整原号")
    need(not path.is_symlink(),"拒绝链接")
    if op!="open":
        need(path.exists(),"无原单")
    path.parent.mkdir(parents=True,exist_ok=True,mode=0o700)
    db=sqlite3.connect(path,timeout=8)
    try:
        db.execute("BEGIN IMMEDIATE")
        db.execute("CREATE TABLE IF NOT EXISTS orders(task TEXT PRIMARY KEY, ref TEXT UNIQUE, body TEXT)")
        db.execute("CREATE TABLE IF NOT EXISTS panes(pane TEXT PRIMARY KEY, task TEXT)")
        if op=="locate":
            if "pane" in q:
                match=db.execute("SELECT task FROM panes WHERE pane=?",(pane_id(q["pane"]),)).fetchone()
            else:
                match=db.execute("SELECT task FROM orders WHERE ref=?",(label(q["key"]),)).fetchone()
            need(match,"无对应原单，先查交接来源，不自动重发")
            return dict(task=match[0])
        if op=="open":
            row=db.execute("SELECT body FROM orders WHERE ref=? OR task=?",(label(q["key"]),q.get("task"))).fetchall()
            if row:
                b=json.loads(row[0][0])
                need(len(row)==1 and b["key"]==label(q["key"]) and q.get("task",b["task"])==b["task"],"原单键冲突")
                return dict(view(b),reused=True,notice="原单未变，改口用 revise")
            b=start(q)
        else:
            row=db.execute("SELECT body FROM orders WHERE task=?",(q["task"],)).fetchone()
            need(row,"无此任务")
            b=json.loads(row[0])
            if op=="card":
                rows=[]
                for k,j in b["jobs"].items():
                    a=j.get("assignment",{})
                    rows.append(dict(job=k,role=j["role"],stage=j["stage"],after=j["after"],
                        rev=j["rev"],state="superseded" if j.get("obsolete") else j["state"],
                        accept=j["accept"],ticket=a.get("ticket"),assigned=a.get("seat"),
                        authors=j["authors"],reviewedBy=j.get("check",{}).get("by"),
                        accepted=j["state"]=="done" and not j.get("obsolete")))
                return dict(task=b["task"],version=len(b["history"]),archived=b["archived"],jobs=rows)
            if op=="get":
                return b if q.get("history") else view(b)
            if op=="plan":
                j=b["jobs"][q["job"]]
                need(ready(b,j) and j["stage"]!="direct","依赖未完成、已有原单或应直办")
                gate(b,q)
                return dict(candidate=choose(j,q,units),version=len(b["history"]),reserved=False)
            need(q["version"]==len(b["history"]),"旧版事件，按原单回查")
            apply(b,q,units,db)
        event={k:v for k,v in q.items() if k not in ("checks","jobs")}
        if op=="reserve":
            check=q["checks"][b["jobs"][q["job"]]["assignment"]["route"]]
            event["check"]={k:check[k] for k in ("remaining","at","maxCost","approvedLeft","approval") if k in check}
            event["assignment"]=b["jobs"][q["job"]]["assignment"]
        if op=="open":
            event["jobs"]=q["jobs"]
        b["history"].append(dict(event,ts=int(time.time())))
        msg=b.pop("alerts",[])
        data=json.dumps(b,ensure_ascii=False,allow_nan=False)
        if op=="open":
            db.execute("INSERT INTO orders VALUES(?,?,?)",(b["task"],b["key"],data))
        else:
            db.execute("UPDATE orders SET body=? WHERE task=?",(data,b["task"]))
        db.commit()
        return dict(view(b),alerts=msg)
    finally:
        db.close()

if __name__=="__main__":
    os.umask(0o077)
    sys.stdin.reconfigure(encoding="utf-8-sig")
    sys.stdout.reconfigure(encoding="utf-8")
    try:
        configure()
        print(json.dumps(run(json.load(sys.stdin)),ensure_ascii=False,allow_nan=False))
    except (ValueError,KeyError,TypeError,AttributeError,sqlite3.Error,OSError,subprocess.SubprocessError) as e:
        print(json.dumps({"blocked":str(e)},ensure_ascii=False))
        sys.exit(2)
