"""Local immutable copies of files staged for a specific HUD handover. Never sends."""
import os,hashlib,shutil,sys,json,re,tempfile,stat
from pathlib import Path
ROOT=Path.home()/'Library/Application Support/local.aicollab.hudchat/packets'
LABEL=re.compile(r'(?<![a-zA-Z0-9_-])(?:sources-[0-9a-f]{14}|references-[a-zA-Z0-9_-]{8})(?![a-zA-Z0-9_-])')
def sha(p):
    h=hashlib.sha256()
    with p.open('rb') as f:
        for s in iter(lambda:f.read(512*1024),b''):h.update(s)
    return h.hexdigest()
def pin(label,files,reason='交接快照',task=None):
    if not LABEL.fullmatch(label) or ROOT.resolve()!=ROOT:raise ValueError('交接编号或保存路径异常')
    ROOT.mkdir(parents=True,mode=0o700,exist_ok=True)
    dst=ROOT/label
    if dst.is_symlink():raise ValueError('交接目录异常')
    if dst.exists():raise ValueError('交接编号已使用，不能覆盖')
    tmp=Path(tempfile.mkdtemp(dir=ROOT,prefix='.building-'))
    try:
        rows=[]
        for f in files:
            p=Path(f)
            if p.name.startswith('.') or not p.is_file() or p.is_symlink() or (tmp/p.name).exists():raise ValueError('附件无效或重名')
            target=tmp/p.name;shutil.copyfile(p,target);target.chmod(0o400)
            digest=sha(target)
            if sha(p)!=digest:raise ValueError('附件正被修改')
            rows.append({'name':p.name,'bytes':target.stat().st_size,'sha':digest})
        if not rows:raise ValueError('没有可记录的附件')
        meta=tmp/'.manifest.json'
        meta.write_text(json.dumps(dict(files=rows,reason=reason,task=task),ensure_ascii=False))
        meta.chmod(0o400)
        os.rename(tmp,dst)
    finally:
        if tmp.exists():shutil.rmtree(tmp)
def record(folder,task=None):
    folder=Path(folder)
    return pin(folder.name,[p for p in sorted(folder.iterdir()) if not p.name.startswith('.')],task=task)
def attachments(label,task,strict=False):
    if not LABEL.fullmatch(label):return []
    d=ROOT/label
    try:
        p=d/'.manifest.json'
        if not p.is_file() or p.resolve()!=p or p.stat().st_size>2000000:return []
        meta=json.loads(p.read_text())
        if (strict or meta.get('task')) and meta.get('task')!=task:return []
        files=[]
        for r in meta['files']:
            name=r['name']
            if not name or Path(name).name!=name or name.startswith('.'):continue
            target=d/name
            if target.is_file() and target.resolve()==target and r['bytes']==target.stat().st_size:
                files.append((str(target),meta['reason'],r['sha']))
        return files
    except (OSError,ValueError,TypeError,KeyError):return []
def integrate(task,msgs,ctx,boardroot):
    # A group file is the current version. It must never masquerade as the sent version.
    ctx['materials']=[]
    if ctx.get('version'):
        p=boardroot/task['id'][5:]/'群聊.md'
        if p.is_file() and p.resolve()==p:ctx['materials'].append({'path':str(p),'label':'当前群聊 · '+ctx['version']})
    seen={}
    for m in msgs:
        deliver=bool(m.get('boardOnly') and m.get('sharedID') and m.get('model') in ('Codex','GPT-6.3 Astra')
            and m.get('kind')=='decision' and not m.get('privateNote') and not m.get('dispatch'))
        if not deliver and not m.get('dispatch'):continue
        for label in dict.fromkeys(LABEL.findall(m.get('body',''))):
            files=attachments(label,task['id'],strict=True) if deliver else attachments(label,task['id'])
            if not files:
                m['missingPacket']=True
                continue
            for path,kind,digest in files:
                p=Path(path);ref=(p.name,digest)
                if ref not in seen:
                    ctx['materials'].append(dict(path=path,label=kind+' · '+digest[:8],event=m['event']))
                    seen[ref]=path
                elif seen[ref]!=path:
                    # Original paths stay on the original message. Use one entry in the reading index.
                    ctx.setdefault('sameCopy',{})[path]=seen[ref]
                if path not in m['files']:m['files'].append(path)
    task['files']=len({x for m in msgs for x in m.get('files',[])}|{r['path'] for r in ctx['materials']})

