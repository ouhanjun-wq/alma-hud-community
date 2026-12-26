"""Private, replaceable directory projection. Never cache a transcript or note."""
import hashlib,json,os,tempfile,time,stat
from pathlib import Path
ROOT=Path.home()/'Library/Caches/com.yetone.alma.local/HUD-task-index'
def digest(data):
    return hashlib.sha256(json.dumps(data,separators=(',',':'),ensure_ascii=False,default=str,sort_keys=True).encode()).hexdigest()
def filekey(p):
    try:
        st=p.lstat()
        return (st.st_dev,st.st_ino,st.st_size,st.st_mtime_ns,st.st_ctime_ns)
    except OSError:return None
def folder():
    ROOT.mkdir(parents=True,exist_ok=True,mode=0o700)
    s=ROOT.lstat()
    if ROOT.resolve()!=ROOT or not stat.S_ISDIR(s.st_mode) or s.st_uid!=os.getuid() or s.st_mode&0o077:raise OSError()
    return ROOT
def load(name,key,ttl):
    try:
        f=folder()/name
        if f.is_symlink() or f.stat().st_size>8000000 or not 0<=time.time()-f.stat().st_mtime<ttl:return None
        r=json.loads(f.read_bytes())
        if r.get('key')==key:return r['value']
    except (OSError,ValueError,KeyError,TypeError,AttributeError):pass
def save(name,key,value):
    try:
        d=folder()
        with tempfile.NamedTemporaryFile(dir=d,delete=False,mode='w') as f:
            json.dump({'key':key,'value':value},f,ensure_ascii=False,separators=(',',':'))
        os.replace(f.name,d/name)
    except (OSError,TypeError,ValueError):pass
def stamp(tasks,rows):
    paths=[tasks.CONFIG,Path(tasks.__file__),Path(tasks.R.__file__),Path(tasks.L.__file__),Path(tasks.N.__file__),Path(tasks.__file__).parent.parent/'hudchat_full.py']
    for p in [tasks.R.SUP/'AgentHUDPrivate/conversations.sqlite']:
        paths.extend([p,Path(str(p)+'-wal')])
    for base in (tasks.L.BASE,tasks.N.STORE,tasks.L.SOL,tasks.L.HOME/'AI-Collab/模型外观',tasks.R.CR):
        paths.append(base)
        if base.is_dir() and not base.is_symlink():
            paths.extend(sorted(x for x in base.rglob('*') if x.is_file() and not x.is_symlink()))
    members=[]
    for uid,r in sorted(rows.items()):
        if r.get('archived'):continue
        src=r.get('source')
        if src not in ('codex','cursor','antigravity') and not r.get('collab'):continue
        members.append((uid,r.get('model'),r.get('title'),r.get('collab'),r.get('parentId'),sorted(r.get('_partners',()))))
        if r.get('collab') or r.get('_archive'):
            if r.get('_path'):paths.append(Path(r['_path']))
            members.append((uid,r.get('ts'),r.get('total')))
    return digest([members,[(str(p),filekey(p)) for p in paths]])
def directory(tasks,rows):
    # The automatic rooms and the session mapping are rebuilt from the live index.
    # Manual groups with arbitrary sources always take the authoritative path.
    if tasks.preferences():return tasks.handle('task:list',rows)
    try:key=stamp(tasks,rows)
    except (OSError,ValueError):return tasks.handle('task:list',rows)
    cached=load('directory-v1.json',key,90)
    if isinstance(cached,list) and all(isinstance(t,dict) and all(s in rows and not rows[s].get('archived') for s in t['sources']) for t in cached):
        return dict(tasks=cached,manual={k:tasks.token('standalone',k) for k,v in rows.items() if not v['archived']},appearances=tasks.L.appearances(),changed='')
    d=tasks.handle('task:list',rows)
    try:
        allowed=set('files boardStamp eventStamp sharedComments id group acks subjects replies ts blocked historyMembers usage model eventTotal count source seats units total unconfirmed sources title members aliases'.split())
        if d.get('tasks') and all(set(t)<=allowed for t in d['tasks']) and key==stamp(tasks,rows):
            save('directory-v1.json',key,d['tasks'])
    except (OSError,ValueError):pass
    return d

def records(f,p,required):
    """Store byte offsets only. Re-read and validate each original line on a hit."""
    if not required or p.name.endswith('.zst') or not p.is_file() or p.stat().st_size<32768:
        yield from f
        return
    def stamp_file():
        st=os.fstat(f.fileno())
        return [st.st_dev,st.st_ino,st.st_size,st.st_mtime_ns,st.st_ctime_ns]
    stamp0=stamp_file()
    tag=digest([str(p),[w.decode() for w in required],'r3'])
    fn='offset-'+tag[:28]+'.json'
    hits=load(fn,stamp0,7*86400)
    if isinstance(hits,list) and all(type(i) is int and 0<=i<stamp0[2] for i in hits) and hits==sorted(set(hits)):
        for i in hits:
            f.seek(i)
            yield f.readline()
        return
    offsets=[]
    pos=0
    for line in f:
        i=pos;pos+=len(line)
        if len(line)>50000000:continue
        if not any(w in line for w in required) and b'\\u' not in line and b'\x00' not in line[:4]:continue
        if required==(b'response_item',b'turn_context'):
            try:
                d=json.loads(line)
                if not isinstance(d,dict):continue
                if d.get('type')!='turn_context':
                    payload=d.get('payload')
                    if d.get('type')!='response_item' or not isinstance(payload,dict):continue
                    if payload.get('type') not in ('function_call','custom_tool_call','web_search_call','message'):continue
                    if payload.get('type')=='message' and (payload.get('channel') in ('analysis','summary') or payload.get('role') not in ('user','assistant')):continue
            except (ValueError,UnicodeError,RecursionError):continue
        offsets.append(i)
        yield line
    if stamp_file()==stamp0:save(fn,stamp0,offsets)
