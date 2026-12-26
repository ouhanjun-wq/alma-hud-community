"""Read only task-local, digest-matched desktop attachments. Never read desktop app state."""
import hashlib,json,re
from pathlib import Path

def attach(info,msgs,ctx):
    task=info['id']
    if not re.fullmatch(r'task:[a-f0-9]{18}',task):return
    base=Path.home()/'AI-Collab/群聊'/task[5:]/'桌面交接'
    if base.resolve()!=base:return
    history(task,msgs,ctx)
    if not base.is_dir():return
    byid={m.get('sharedID'):m for m in msgs if m.get('boardOnly') and m.get('sharedID') and not m.get('privateNote')}
    for folder in sorted(base.iterdir()):
        if not re.fullmatch('[a-f0-9]{16}',folder.name) or folder.is_symlink():continue
        try:
            p=folder/'回执.json'
            if p.is_symlink() or p.stat().st_size>16384:continue
            data=json.loads(p.read_text())
            if data['task']!=task or data['token']!='desktop:'+folder.name:continue
            for role in ('question','answer'):
                part=data.get(role)
                if not part:continue
                m=byid.get(part['id'])
                if not m or not (m['model']==part['name'] or (role=='question' and (part['name'],m['model']) in [('Codex','GPT-6.3 Astra'),('antigravity-acp:gemini-pro-orchestrator-neon','Gemini Orchestrator (Neon)')])) or hashlib.sha256(m['body'].encode()).hexdigest()!=part['bodyHash']:continue
                file=folder/('派单.md' if role=='question' else ('中断片段.md' if data['status']=='blocked' else '回稿.md'))
                if file.resolve()!=file or not file.is_file() or file.stat().st_size>12000000:continue
                raw=file.read_bytes()
                if hashlib.sha256(raw).hexdigest()!=part['sha256']:continue
                text=raw.decode('utf8').strip()
                m['files']=list(dict.fromkeys(m.get('files',[])+[str(file)]))
                if role=='question':
                    m.update(dispatch=True,to=data['model'],who='codex',kindText='已派发')
                else:
                    m.update(sourceText=text,reply=byid[data['question']['id']]['event'],who=data['app'])
                items=ctx.setdefault('materials',[])
                if not any(x['path']==str(file) for x in items):
                    items.append(dict(path=str(file),label=data['model']+' · '+file.stem,event=m['event']))
                if role=='answer' and data.get('app')=='DeepSeek Harness':produced(task,folder,data,m,ctx)
        except (OSError,KeyError,TypeError,ValueError,IndexError,AttributeError,RuntimeError):continue

def history(task,msgs,ctx):
    import datetime
    from pathlib import Path
    # Only display the paired Sol input when the verified archival adapter
    # has already matched the answer, task, file digests and original source.
    for m in list(msgs):
        if not m.get('historical') or m.get('model')!='GPT-6.2 Sol':continue
        root=Path.home()/'AI-Collab/独立审阅'/task[5:]
        p=root/'独立题面.md';stamp=root/'回执.json'
        if str(p) not in m.get('files',[]) or str(stamp) not in m.get('files',[]):continue
        try:
            if p.resolve()!=p or stamp.resolve()!=stamp:continue
            r=json.loads(stamp.read_text());text=p.read_bytes()
            if r['task']!=task or r['model']!='gpt-6.2-sol' or hashlib.sha256(text).hexdigest()!=r['prompt_sha256']:continue
            event='history-sol-ask-'+task[5:]
            if any(x.get('event')==event for x in msgs):continue
            t=int(datetime.datetime.fromisoformat(r['start']).timestamp()*1000)
            original=dict(role='assistant',model='GPT-6.3 Astra',who='codex',dispatch=True,to=m['model'],ts=t,
                event=event,files=[str(p)],calls=0,progress=False,linked=True,boardOnly=True,historical=True,
                body=text.decode().strip(),summary={},kindText='独立题面')
            msgs.append(original);m.update(quoted=event,reply=event)
        except (OSError,TypeError,ValueError,KeyError):continue
    msgs.sort(key=lambda x:x.get('ts') or 0)
    root=Path.home()/'AI-Collab/群聊'/task[5:]/'发言原件'
    if not root.is_dir() or root.resolve()!=root:return
    for m in msgs:
        if m.get('progress') or m.get('privateNote') or m.get('role')=='user' or not m.get('event'):continue
        for field in ('body','sourceText'):
            text=(m.get(field) or '').strip()
            if not text or (field=='sourceText' and text==m['body'].strip()):continue
            name='原会话' if field=='sourceText' else ('派单' if m.get('dispatch') else '发言')
            slug=hashlib.sha256((m['event']+'\n'+text).encode()).hexdigest()[:16]
            p=root/slug/(name+'.md')
            try:
                if not p.is_file() or p.resolve()!=p or p.stat().st_size>12000000 or p.read_text().strip()!=text:continue
            except (OSError,UnicodeError):continue
            if str(p) not in m['files']:m['files'].append(str(p))
            label=m.get('to') if m.get('dispatch') else m.get('model')
            items=ctx.setdefault('materials',[])
            if not any(a.get('path')==str(p) for a in items):
                items.append(dict(path=str(p),label=(label or '成员')+' · '+name,event=m['event']))

def produced(task,folder,data,m,ctx):
    """Only use a matched handoff's immutable snapshot, never a link from its prose."""
    manifest=folder/'产物.json'
    if data.get('status')!='complete' or not manifest.is_file() or manifest.resolve()!=manifest or manifest.stat().st_size>32000:return
    info=json.loads(manifest.read_text())
    if info['task']!=task or info['token']!=data['token'] or info['answer']!=m['sharedID']:return
    route=info.get('route',{})
    if route.get('provider')!='deepseek-account' or route.get('model')!='deepseek-flash' or route.get('verified_route')!=True:return
    m['nativeVerified']=True
    m['who']='Harness · 账号'
    if info.get('review_mode')=='informed':m['kindText']='已阅前稿'
    elif info.get('review_mode')=='cross':m['kindText']='交叉评审'
    for record in info['files'][:24]:
        name=record['name']
        if not isinstance(name,str) or name.startswith('.') or Path(name).name!=name:continue
        p=folder/'产物'/name
        if p.resolve()!=p or not p.is_file() or p.stat().st_nlink!=1 or p.stat().st_size!=record['size'] or record['size']>12000000:continue
        if hashlib.sha256(p.read_bytes()).hexdigest()!=record['sha256']:continue
        if str(p) not in m['files']:m['files'].append(str(p))
        if not any(t['path']==str(p) for t in ctx['materials']):
            ctx['materials'].append(dict(path=str(p),label=data['model']+' · 交付文件 '+name,event=m['event']))
