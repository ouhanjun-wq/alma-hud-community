"""Task-local annotations and read-only projections of approved HUD discussions."""
from pathlib import Path
import os, sys, json, re, time, fcntl, hashlib
sys.path.insert(0,str(Path(__file__).resolve().parent/'Discussion'))
sys.path.insert(0,str(Path(__file__).resolve().parent))
import board as B
import threadkit as T
import feedback as F
STORE=Path.home()/'Library/Application Support/local.aicollab.hudchat/thread-notes'
def localfile(task):
    if not re.fullmatch('task:[0-9a-f]{18}',task):raise ValueError()
    if STORE.is_symlink() or STORE.parent.is_symlink():raise ValueError()
    f=STORE/(task[5:]+'.json')
    if f.is_symlink():raise ValueError()
    return f
def readlocal(task):
    f=localfile(task)
    if not f.exists():return {}
    data=json.loads(f.read_text())
    if not isinstance(data,dict) or data.get('task')!=task:raise ValueError()
    return data
def save(req):
    task=req['task']
    f=localfile(task)
    STORE.mkdir(exist_ok=True,mode=0o700,parents=True)
    with os.fdopen(os.open(str(f)+'.lock',os.O_RDWR|os.O_CREAT|os.O_NOFOLLOW,0o600),'r+') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX)
        obj=readlocal(task)
        if req.get('version')!=T.digest_data(obj):return {'error':'另一窗口已更新，请刷新后再保存。'}
        obj['task']=task
        op=req['op'];mid=req.get('mid','')
        if op!='brief' and not re.fullmatch('[0-9a-f]{12}',mid):raise ValueError()
        if op=='share':
            try:
                r=F.publish(req)
            except (ValueError,KeyError,TypeError,OSError) as e:
                return {'error':str(e) if type(e)==ValueError and str(e) and len(str(e))<100 else '未能确认共享，请刷新核对。'}
            return {'ok':True,'task':task,'feedback':r['id'],'state':F.STATE[r['state']]}
        if op=='status':
            status=req['value']
            if status not in ('ack','draft','blocked','verified','unknown','adopted',''):raise ValueError()
            marks=obj.setdefault('marks',{})
            if status:marks[mid]=status
            else:marks.pop(mid,None)
        elif op=='reply':
            body=req['value'].strip()
            if not body or len(body)>4000:raise ValueError()
            obj.setdefault('comments',[]).append(dict(id=os.urandom(6).hex(),reply_to=mid,text=body,time=int(time.time()*1000)))
        elif op=='delete':
            obj['comments']=[r for r in obj.get('comments',[]) if r['id']!=mid]
        elif op=='brief':
            fields=req['value']
            if not isinstance(fields,dict) or not all(k in T.FIELDS and k!='decision' and isinstance(v,str) and len(v)<=3000 for k,v in fields.items()):raise ValueError()
            obj['brief']={k:v.strip() for k,v in fields.items() if v.strip()}
        else:raise ValueError()
        B.atomic(f,json.dumps(obj,ensure_ascii=False))
        return {'ok':True,'task':task}
def stamp(task):
    d=B.BASE/task[5:]
    out=[]
    for p in (d/'.范围.json',d/'群聊.md',d/'.成员.json',STORE/(task[5:]+'.json')):
        try:out.append(str(p.lstat().st_mtime_ns))
        except OSError:out.append('-')
    return '/'.join(out+[F.stamp(task)])
def approved(info,rows):
    task=info['id'];d=B.BASE/task[5:]
    if not (d/'.范围.json').exists():return {},[],{},''
    paths=[d/'.范围.json',d/'群聊.md']
    if any(p.is_symlink() for p in [d,B.BASE,B.BASE.parent,*paths]):raise ValueError()
    meta=json.loads(paths[0].read_text())
    visible=B.visible_rows({'task':info,'messages':rows},meta)
    rendered=B.render(task,meta,visible)
    if rendered!=paths[1].read_text():raise ValueError()
    fields,refs=T.brief(meta,visible)
    fields={'goal':B.clean(meta['goal']),**{k:B.clean(v) for k,v in fields.items() if k in T.FIELDS}}
    if meta.get('note'):fields['note']=B.clean(meta['note'])
    return fields,visible,refs,rendered.splitlines()[2].split()[1]

def decorate(info,msgs):
    task=info['id'];err=''
    try:private=readlocal(task)
    except (ValueError,OSError,TypeError):private={};err='本机批注暂不可读'
    try:shared,visible,refs,version=approved(info,msgs)
    except (KeyError,ValueError,TypeError,IndexError,OSError,AttributeError):
        shared,visible,refs,version={},[],{},''
        err='共享版本有变，请核对分组和原稿。'
    exact={};meta={}
    for m in msgs:
        if m['progress'] or m['role']=='user':continue
        mid=T.ident(m);m['mid']=mid;exact[mid]=m
        if not m.get('event'):m['event']='local-'+mid
    for r in visible:
        k=r['id']
        m=exact.get(k)
        if not m:
            # A collected or archived answer can be present through a second channel.
            same=[x for x in exact.values() if x['role']=='peer' and not x.get('dispatch') and
                x.get('ts')==r['time'] and x['body'].strip()==r['text'].strip()]
            if len(same)==1:m=same[0]
            else:
                m=dict(role='peer',model=r['name'],who='codex' if r['name']=='Codex' else '群聊',ts=r['time'],
                       body=r['text'],progress=False,files=[],calls=0,summary={},linked=True,
                       event='board-'+k,mid=k,boardOnly=True)
                msgs.append(m)
        exact[k]=m;m['sharedID']=k
        meta[m['mid']]=refs[k]

    for m in msgs:
        if not m.get('mid'):continue
        k=m['mid'];rid=m.get('sharedID',k)
        a=meta.get(k,{})
        if not m.get('dispatch'):
            state=a.get('kind') or T.classify(m['body'])
            if m['role']=='assistant' and not a:state='draft'
            override=private.get('marks',{}).get(k) if state!='decision' else None
            m['kind']=override or state;m['manual']=bool(override);m['kindText']=T.KINDS.get(m['kind'],'待核对')
        if a.get('based_on'):m['basis']=a['based_on']
        for relation in ('supersedes','reply_to'):
            ref=a.get(relation) or T.marker(m['body']).get(relation)
            if ref and ref in exact and exact[ref] is not m:
                m['quoted']=exact[ref]['event'];m['corrects']=relation=='supersedes';break
    hidden=F.decorate(task,msgs,private)
    for c in private.get('comments',[]):
        if c['id'] in hidden:continue
        target=exact.get(c['reply_to'])
        if not target or target.get('privateNote'):continue
        m=dict(role='peer',who='本机',model='我的批注',body=c['text'],ts=c['time'],linked=True,
               mid=c['id'],event='note-'+c['id'],quoted=target['event'],progress=False,files=[],calls=0,summary={},
               boardOnly=True,privateNote=True)
        exact[c['id']]=m;msgs.append(m)
    msgs.sort(key=lambda m:m['ts'])
    return dict(shared=shared,version=version,error=err,notes=private.get('brief',{}),localVersion=T.digest_data(private))

if __name__=='__main__':
    try:
        req=json.load(sys.stdin)
        answer=save(req)
    except (ValueError,TypeError,AttributeError,KeyError,OSError):answer={'error':'未保存，请核对内容或刷新后再试。'}
    print(json.dumps(answer,ensure_ascii=False))


def counts(msgs):
    tally={'replies':0,'acks':0,'unconfirmed':0,'blocked':0}
    for m in msgs:
        if m.get('dispatch') or m.get('progress') or m['role']=='user' or m.get('privateNote') or m.get('sharedNote'):continue
        state=m.get('kind') or ('draft' if m['role']=='assistant' else T.classify(m['body']))
        tally[{'ack':'acks','blocked':'blocked','unknown':'unconfirmed'}.get(state,'replies')]+=1
    return tally

def attach_deliveries(msgs,R):
    # Match the exact sending session, dispatch and response. Never extract analysis or tool output.
    sources={}
    for m in msgs:
        uid=m.get('peer','')
        if m.get('role')!='peer' or m.get('boardOnly') or not m.get('reply') or not re.fullmatch('antigravity:[0-9a-f-]{36}',uid):continue
        if not any(x.get('dispatch') and x.get('event')==m['reply'] for x in msgs):continue
        sources.setdefault(uid.split(':')[1],{})[m['reply']]=m
    # An explicitly addressed Gemini turn can finish locally before a HUD acknowledgement arrives.
    paired={x['reply'] for x in msgs if x.get('reply') and x.get('role')=='peer'}
    for ask in list(msgs):
        uid=ask.get('destination','');mid=ask.get('event','')
        if not ask.get('dispatch') or mid in paired or not re.fullmatch(r'm-[a-f0-9]{12,}',mid):continue
        if not re.fullmatch(r'antigravity:[0-9a-f-]{36}',uid):continue
        sources.setdefault(uid.split(':')[1],{})[mid]=dict(role='peer',who='antigravity',peer=uid,origin=uid,
            event='pending-'+mid,reply=mid,ts=ask['ts'],model=ask.get('to',''),body='',files=[],calls=0,
            summary={},linked=True,progress=False,kind='unknown',placeholder=True)
    root=R.HOME/'.gemini/antigravity-agent-hud/brain'
    for sid,asks in sources.items():
        p=root/sid/'.system_generated/logs/transcript_full.jsonl'
        try:
            if not p.is_file() or p.resolve()!=p:continue
            pending=None;found={};turn=None;parts=[];collected={}
            def finish():
                if turn and parts:
                    collected[turn['event']]=list(parts)
            for j in R.lines(p):
                if j.get('type')=='USER_INPUT':
                    finish();parts=[];pending=None;turn=None
                    header=(j.get('content') or '').split('<USER_REQUEST>')[-1].strip().splitlines()
                    if header and header[0].startswith('[Agent HUD'):
                        ids=re.findall(r'(?<![a-z0-9])m-[a-f0-9]{12,}',header[0])
                        if ids:turn=asks.get(ids[0])
                if j.get('type')!='PLANNER_RESPONSE' or j.get('status')!='DONE':continue
                text=(j.get('content') or '').strip()
                if text and turn and not j.get('truncated_fields') and not j.get('tool_calls'):
                    parts.append(text)
                for c in j.get('tool_calls',[]):
                    args=c.get('args',{})
                    if not isinstance(args,dict) or args.get('ToolName')!='send_message':continue
                    a=args.get('Arguments',{})
                    if not isinstance(a,dict):continue
                    pending=asks.get(a.get('reply_to'))
                    if pending and a.get('text','').strip()!=pending['body'].strip():pending=None
                if pending and text and not j.get('truncated_fields') and text!=pending['body'].strip():
                    found[pending['event']]=(pending,text)
                    pending=None
                elif pending and not j.get('tool_calls'):
                    pending=None
            finish()
            for reply in asks.values():
                ev=reply['event']
                options=collected.get(ev,[])
                if ev in found:options=[found[ev][1]]+options
                options=list(dict.fromkeys(x for x in options if x.strip()!=reply['body'].strip()))
                if options:
                    best=max(options,key=len)
                    if reply.get('kind') in ('ack','unknown') and T.classify(best)!='ack' or len(best)>len(reply['body'])*1.18:
                        found[ev]=(reply,best)
                    else:found.pop(ev,None)
                    # Keep all distinct final-turn text accessible even when the HUD copy is already substantive.
                    reply['sourceText']='\n\n'.join(options)
            for ev,(m,text) in found.items():
                if any(t.get('reply')==m['reply'] and t.get('body')==text for t in msgs):continue
                kind=T.classify(text)
                if not text.strip() or kind=='ack' and not m.get('placeholder'):continue
                msgs.append(dict(m,event='draft-'+ev,body=text,quoted=m['reply'] if m.get('placeholder') else ev,mid=T.key('draft-'+ev+'\n'+text),ts=m['ts']+1,
                    files=[],kind=kind,kindText='本机正文' if kind=='draft' else T.KINDS[kind],sourceText=m.get('sourceText','') if m.get('placeholder') else '',boardOnly=True,sharedID='',recovered=True,manual=False))
        except (OSError,ValueError,KeyError,TypeError,AttributeError):continue
    msgs.sort(key=lambda m:m['ts'])
