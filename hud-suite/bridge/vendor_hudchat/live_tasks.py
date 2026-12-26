"""Display-only HUD integration; no network, no re-dispatch, no changes to archives."""
import json, re, datetime
from pathlib import Path
import tasknotes as N
from threadkit import FINAL, classify
BASE=N.B.BASE
HOME=Path.home()
SOL=HOME/'AI-Collab/独立审阅'
def get(path,empty=None):
    try:
        if path.resolve()!=path or not path.is_file() or path.stat().st_size>12_000_000:return empty or {}
        x=json.loads(path.read_text())
        return x if isinstance(x,dict) else (empty or {})
    except (OSError,ValueError,RuntimeError):return empty or {}
def reserved():
    if not BASE.is_dir() or BASE.resolve()!=BASE:return {}
    out={}
    for folder in BASE.iterdir():
        if not re.fullmatch('[0-9a-f]{18}',folder.name):continue
        m=get(folder/'.任务.json')
        if (m.get('task')=='task:'+folder.name and isinstance(m.get('title'),str)
            and re.fullmatch(r'[a-f0-9-]{36}',str(m.get('host',''))) and type(m.get('started')) is int):
            out[folder.name]=m
    return out
def stub(key,obj,unit):
    g=unit(obj['host'],obj['started'],obj['title'])
    g['key']=key;g['tags'].add(obj['title'])
    return g
def desktop(info,msgs):
    folder=BASE/info['id'][5:]/'.桌面交接'
    records={}
    if folder.resolve()==folder and folder.is_dir():
        for path in folder.glob('*.json'):
            r=get(path)
            if not r or r.pop('seal',None)!=N.T.digest_data(r) or r.get('task')!=info['id']:continue
            if r.get('token')!='desktop:'+path.stem:continue
            if r.get('aid'):records[r['aid']]=r
    for m in msgs:
        if not m.get('boardOnly') or m.get('privateNote') or m.get('sharedNote'):continue
        tag=re.match(r'^【桌面派单 → ([^】\n]+)】\n',m['body']) if m.get('model') in ('Codex','Gemini Orchestrator (Neon)') else None
        if tag:
            m.update(dispatch=True,role='assistant',to=tag[1],model=('GPT-6.3 Astra' if m['model']=='Codex' else m['model']),kindText='已派单')
        elif m.get('model')=='Codex':
            m['model']='GPT-6.3 Astra'
        if m.get('quoted') and not m.get('reply'):m['reply']=m['quoted']
        if who(m['model'])=='Sonnet':m['who']='Claude 桌面'
        r=records.get(m.get('sharedID'))
        if r and r.get('status')=='complete' and r.get('answer'):
            try:
                if N.B.clean(r['answer'])==m['body']:m['sourceText']=r['answer']
            except ValueError:pass
def signature(task):
    paths=[BASE/task[5:]/'.席位状态.json',BASE/task[5:]/'桌面交接',BASE/task[5:]/'发言原件',HOME/'AI-Collab/模型外观',BASE/task[5:]/'.桌面交接',BASE/task[5:]/'.任务.json',SOL/task[5:]/'回执.json',SOL/task[5:]/'回稿.md']
    stamps=[]
    for sub in ['桌面交接','发言原件']:
        root=BASE/task[5:]/sub
        if root.is_dir() and root.resolve()==root:
            paths.extend(sorted(x for x in root.glob('*/*') if not x.parent.is_symlink()))
    for sub in (BASE/task[5:]/'桌面交接').glob('*/产物'):
        if sub.is_dir() and sub.resolve()==sub:paths.extend(sorted(sub.iterdir()))
    looks=HOME/'AI-Collab/模型外观'
    if looks.is_dir() and looks.resolve()==looks:paths.extend(sorted(looks.glob('*')))
    for p in paths:
        try:stamps.append(str(p.lstat().st_mtime_ns))
        except OSError:stamps.append('-')
    return N.stamp(task)+'/'+'/'.join(stamps)
def who(name):
    s=name.lower()
    if 'orchestrator' in s:return 'Host'
    if ' · openai api' in s:return name
    if re.fullmatch(r'deepseek[ -](?:v[0-9]+(?:[.][0-9]+)?[ -])?(?:flash|pro)',s):return 'DeepSeek'
    if 'sonnet' in s:
        return 'Sonnet' if re.search(r'sonnet[ -]5[.-]6(?!\d)',s) else 'old'
    if 'carbon' in s:return 'Carbon'
    if 'neon' in s:return 'Neon'
    if re.search(r'6[.-]2[ -]sol',s):return 'Sol'
    if s=='codex' or 'astra' in s:return 'Codex'
    return name
def archive_sol(info,msgs,ctx):
    folder=SOL/info['id'][5:];receipt=get(folder/'回执.json')
    if not receipt or receipt.get('task')!=info['id'] or receipt.get('model')!='gpt-6.2-sol':return
    try:
        files=[folder/'独立题面.md',folder/'回稿.md',folder/'回执.json']
        if any(f.resolve()!=f or not f.is_file() for f in files):return
        prompt,answer=(f.read_text() for f in files[:2])
        if N.B.digest(prompt)!=receipt.get('prompt_sha256') or N.B.digest(answer)!=receipt.get('answer_sha256'):return
        t=[int(datetime.datetime.fromisoformat(receipt[k]).timestamp()*1000) for k in ['start','end']]
        turn=next((m for m in msgs if m.get('boardOnly') and who(m.get('model',''))=='Sol' and m['body']==N.B.clean(answer)),None)
        if not turn:
            turn=dict(role='peer',who='独立审阅',model='GPT-6.2 Sol',ts=t[1],body=answer,files=[],calls=0,summary={},progress=False,linked=True,event='sol-'+info['id'][5:],mid=N.T.key('sol-'+info['id']+'\n'+answer),boardOnly=True,kind='draft',kindText='历史回稿')
            msgs.append(turn)
        turn['sourceText']=answer;turn['historical']=True
        turn['files']=list(dict.fromkeys(turn['files']+[str(f) for f in files]))
        for f in files:ctx.setdefault('materials',[]).append(dict(path=str(f),label='Sol · 历史存档'))
    except (OSError,ValueError,TypeError,KeyError):return
def overlay(info,msgs,ctx=None):
    # Metadata for list items must agree with the detail without inventing attendance.
    task=info['id'];folder=BASE/task[5:];slots=get(folder/'.成员.json')
    info['boardStamp']=signature(task)
    # Stable across list/detail. Account for local Gemini output even without HUD acknowledgement.
    raw=[(m.get('event'),m.get('to'),m.get('model'),len(m.get('body',''))) for m in msgs if m.get('event') and not m.get('boardOnly')]
    extra=[]
    for uid in set(m.get('destination','') for m in msgs):
        if re.fullmatch('antigravity:[a-f0-9-]{36}',uid):
            log=HOME/'.gemini/antigravity-agent-hud/brain'/uid.split(':')[-1]/'.system_generated/logs/transcript_full.jsonl'
            try:extra.append((uid,log.stat().st_mtime_ns))
            except OSError:pass
    info['eventStamp']=N.T.digest_data([raw,sorted(extra)])
    if ctx is None:
        if not slots and not (folder/'.范围.json').is_file():return
        msgs=[dict(x) for x in msgs]
        ctx=N.decorate(info,msgs)
        archive_sol(info,msgs,ctx)
    else:archive_sol(info,msgs,ctx)
    desktop(info,msgs)
    from desktop_files import attach
    attach(info,msgs,ctx)
    import feedback as F
    for m in msgs:
        if not m.get('sharedNote') and not m.get('privateNote') and m.get('mid'):
            m['noteTarget']=F.target(m)
    info['sharedComments']=sum(1 for m in msgs if m.get('sharedNote'))
    info['eventTotal']=sum(1 for m in msgs if m.get('event') and not m.get('progress') and not m.get('privateNote') and not m.get('recovered'))
    primary=list(slots)
    chair='Host' if 'Host' in slots else 'Codex'
    active=all(k in slots for k in (chair,'Neon','Carbon','Sonnet'))
    marks={k:'待派发' for k in primary};guests=[];names=list(info.get('members',[]))
    for m in msgs:
        if m.get('privateNote') or m.get('sharedNote') or m.get('progress') or m['role']=='user':continue
        label=(m.get('to') if m.get('dispatch') else m.get('model')) or ''
        k=who(label)
        if not label or label.lower()=='unknown':continue
        if m.get('boardOnly') and k not in [who(n) for n in names]:names.append(label)
        if k in ('Sol','old') or (active and k not in marks):
            if active and label not in guests:guests.append(label)
            m['historical']=True
        if k not in marks:continue
        if k=='DeepSeek' and active and not m.get('dispatch') and m.get('kind') in FINAL and not m.get('nativeVerified'):
            marks[k]='待核实';continue
        state=m.get('kind')
        if m.get('dispatch'):marks[k]='待回'
        elif state=='blocked':marks[k]='受阻'
        elif state in FINAL and marks[k]!='Codex 定稿':marks[k]=m.get('kindText','已回稿')
        elif marks[k] in ('待派发','待回','仅回执','待核对'):marks[k]=m.get('kindText','待核对')
    if active:
        for k in primary:
            status=get(folder/'.席位状态.json').get(k)
            if status in ('无空白会话','未授权','暂不可用','等待核对') and marks[k]=='待派发':marks[k]=status
        if marks[chair]=='待派发':marks[chair]='主持中'
        info['seats']=[{'key':k,'name':slots[k] if k!='Codex' else 'Codex','state':marks[k]} for k in primary]
        info['historyMembers']=guests
        info['members']=[slots[chair] if chair=='Host' else 'GPT-6.3 Astra']+[slots[k] for k in primary if k!=chair]+guests
    else:info['members']=names
    info['ts']=max([info.get('ts',0)]+[x.get('ts',0) for x in msgs])
    info['replies']=N.counts(msgs)['replies']
    info['files']=len({ctx.get('sameCopy',{}).get(f,f) for x in msgs for f in x.get('files',[])}|{x['path'] for x in ctx.get('materials',[])})
    info.update(N.counts(msgs))


def appearances():
    import base64
    folder=HOME/'AI-Collab/模型外观'
    result={}
    if not folder.is_dir() or folder.resolve()!=folder:return result
    for p in sorted(folder.glob('*.json'))[:48]:
        try:
            if p.stat().st_size>4096:continue
            v=get(p)
            if not all(re.fullmatch('#[0-9A-Fa-f]{6}',v[k]) for k in ['light','dark']):continue
            if not re.fullmatch(r'[a-zA-Z0-9_-]+\.png',v['icon']):continue
            img=folder/v['icon']
            if img.resolve()!=img or img.stat().st_size>131072:continue
            raw=img.read_bytes()
            if not raw.startswith(b'\x89PNG\r\n\x1a\n') or len(raw)<24 or any(not 1<=int.from_bytes(raw[i:i+4],'big')<=1024 for i in (16,20)):continue
            if not isinstance(v['names'],list):continue
            val=dict(light=v['light'],dark=v['dark'],icon='data:image/png;base64,'+base64.b64encode(raw).decode())
            for name in v['names'][:6]:
                if isinstance(name,str) and name.strip() and len(name)<100:result[name.lower()]=val
        except (OSError,ValueError,TypeError,KeyError,RuntimeError):continue
    return result
