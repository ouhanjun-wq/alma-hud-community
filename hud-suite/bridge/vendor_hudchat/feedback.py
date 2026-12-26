"""Task-bound public annotations. Only the originating Codex thread may relay them."""
from pathlib import Path
import os,sys,re,time,json,fcntl,subprocess,contextlib
sys.path.insert(0,str(Path(__file__).resolve().parent/'Discussion'))
import board as B

CODEX=Path('/Applications/ChatGPT.app/Contents/Resources/codex-cli/CodexCLI.app/Contents/MacOS/codex')
PREFIX='用户批注 → '
STATE={'pending':'已共享 · 待通知','sending':'已共享 · 正在通知','queued':'已共享 · 已排队',
       'relay':'已共享 · 待主持转交','sent':'已共享 · 已送达','uncertain':'已共享 · 送达待核实',
       'blocked':'已共享 · 通知受阻','replied':'已共享 · 已回复','missing':'已共享 · 无可用会话'}
ID=re.compile(r'[a-f0-9]{12}')
HOST=re.compile(r'[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}')
def need(ok,why):
    if not ok:raise ValueError(why)
def actor(model):
    s=(model or '').strip().lower()
    if re.fullmatch(r'codex|gpt[- ]\d+(?:[.-]\d+)?[- ]astra(?:[- ](?:high|xhigh|medium|low))?',s):return 'Codex'
    if re.fullmatch(r'(?:gemini[- ](?:4[- ])?)?(?:neon|carbon)(?:[- ](?:high|xhigh|medium|low))?',s):
        return 'Gemini Carbon' if 'carbon' in s else 'Gemini Neon'
    if re.fullmatch(r'(?:claude[- ])?sonnet[- ]5[.-]6(?: · 中等|[- ]medium)?',s):return 'Claude Sonnet 5.6 · 中等'
    if re.fullmatch(r'deepseek[- ](?:v4\.1[- ])?flash',s):return 'DeepSeek V4.1 Flash'
    if re.fullmatch(r'deepseek[- ]v4[- ]pro',s):return 'DeepSeek V4 Pro'
    return ''
def target(m):
    if m.get('privateNote') or m.get('sharedNote') or m.get('role')=='user' or m.get('progress'):return ''
    if m.get('historical') or (m.get('model') or '').startswith(PREFIX):return ''
    if m.get('dispatch'):return actor(m.get('to'))
    if m.get('role')=='assistant' and m.get('who')=='codex':return 'Codex'
    return actor(m.get('model'))
def box(task,create=False):
    d=B.BASE/task[5:]/'.批注投递'
    need(re.fullmatch(r'task:[a-f0-9]{18}',task) and d.resolve()==d,'批注目录不安全')
    if create:d.mkdir(exist_ok=True,mode=0o700)
    return d
def entry(task,k):
    need(ID.fullmatch(k),'批注号无效')
    p=box(task)/(k+'.json')
    need(not p.is_symlink(),'批注回执不能是链接')
    return p
def save(r):
    p=entry(r['task'],r['id'])
    B.atomic(p,json.dumps(dict(r,seal=B.kit.digest_data(r)),ensure_ascii=False))
def load(task,k):
    p=entry(task,k)
    if not p.is_file():return None
    need(p.stat().st_size<16384,'回执过大')
    r=json.loads(p.read_text())
    need(r.pop('seal')==B.kit.digest_data(r) and r['task']==task and r['id']==k and ID.fullmatch(r['anchor']) and r['state'] in STATE and actor(r['to'])==r['to'],'回执校验失败')
    return r
@contextlib.contextmanager
def lock(task):
    p=box(task,True)/'.lock'
    with os.fdopen(os.open(p,os.O_RDWR|os.O_CREAT|os.O_NOFOLLOW,0o600),'r+') as f:
        fcntl.flock(f,fcntl.LOCK_EX);yield
def stamp(task):
    try:return str(box(task).stat().st_mtime_ns)
    except (OSError,ValueError):return '-'
def owner(task,result):
    p=B.home(task)/'.任务.json'
    candidates=[x for x in result['task'].get('sources',[]) if HOST.fullmatch(x)]
    if p.is_symlink():return ''
    if p.is_file():
        m=json.loads(p.read_text())
        return m['host'] if m.get('task')==task and m.get('host') in candidates else ''
    return candidates[0] if len(candidates)==1 else ''
def anchor(result,k):
    matches=[m for m in result['messages'] if k in (m.get('mid'),m.get('sharedID')) and target(m)]
    need(ID.fullmatch(k) and len(matches)==1,'原发言无法唯一定位，请刷新重试')
    return matches[0]
def origin(task,k,result=None):
    result=result or B.load(task);m=anchor(result,k)
    return dict(to=target(m),host=owner(task,result),event=m.get('event',''),key=m.get('sharedID') or m['mid'])
def validate(text):
    need(isinstance(text,str) and 0<len(text.strip())<=4000,'请填写 1 到 4000 字的批注')
    text=text.strip()
    need(not re.search(r'[\x00-\x08\x0b\x0c\x0e-\x1f]|(?i:sk-[a-z0-9_-]{14,}|-----BEGIN|Bearer\s+\S+)',text),'疑似包含敏感内容，请改用仅自己可见')
    try:clean=B.clean(text)
    except ValueError:raise ValueError('疑似含凭据或个人信息，请移除或改用仅自己可见')
    need(clean==text,'含路径、链接或隐私信息。请先改写，或改用仅自己可见')
    return text
def publish(req):
    task=req['task'];k=req['mid'];text=validate(req['value'])
    result=B.load(task)
    rec=origin(task,k,result)
    need(req.get('to')==rec['to'],'接收成员已变，请重新打开批注')
    h=rec['host']
    if not any(m.get('sharedID')==rec['key'] for m in result['messages']):
        text='【引用原消息 '+rec['key']+'】\n'+text
    op=req.get('nonce','')
    need(re.fullmatch('[a-f0-9]{24,36}',op),'缺少操作编号')
    d=B.home(task)
    with lock(task):
        rid='annotation-'+op
        # Double-click and replay are idempotent, even after a process restart.
        ref=B.digest(rid+'\n'+text)[:12]
        previous=load(task,ref)
        if previous:
            need(previous['anchor']==rec['key'] and previous['to']==rec['to'],'编号不符')
            if previous['state']!='pending':
                need(ref in B.verified(task),'批注已被移出共享范围，请重新核对')
                return previous
        with os.fdopen(os.open(d/'.lock',os.O_RDWR|os.O_CREAT|os.O_NOFOLLOW,0o600),'r+') as f:
            fcntl.flock(f,fcntl.LOCK_EX)
            result=B.load(task)
            need(rec==origin(task,k,result),'原会话已变，请刷新')
            p=d/'.范围.json';file=d/'群聊.md'
            need(not p.is_symlink() and not file.is_symlink(),'共享文件异常')
            if p.exists():
                meta=json.loads(p.read_text())
                need(file.is_file() and B.compile_board(task,result,meta)==file.read_text(),'共享文件已更新或被手改，先核对原件')
                version=file.read_text().splitlines()[2].split()[1]
                need(previous or req.get('boardVersion')==version,'讨论已经更新，保留批注，核对后再发')
            else:
                need(not file.exists() and not req.get('boardVersion'),'共享状态变化，请刷新')
                meta=dict(title='协作讨论 '+task[5:11],goal='围绕原会话核对已共享的批注和回应。',units=result['task']['units'],include=[],format=2)
                version=''
            known=B.visible_rows(result,meta)
            now=int(time.time()*1000)
            for old in known:
                if old.get('id')==ref:continue
                if old.get('name')!=PREFIX+rec['to'] or old.get('text')!=text or now-old.get('time',0)>30000:continue
                dup=load(task,old['id'])
                if dup and dup['anchor']==rec['key']:return dup
            r=previous or dict(task=task,id=ref,anchor=rec['key'],event=rec['event'],to=rec['to'],host=h,at=now,version=version,state='pending',digest=B.digest(text))
            if not previous:save(r)
            if not any(x['id']==ref for x in known):
                links={'kind':'unknown'}
                if version:links['based_on']=version
                if any(x['id']==rec['key'] for x in known):links['reply_to']=rec['key']
                row=dict(id=ref,name=PREFIX+rec['to'],text=text,time=r['at'],links=links,annotationOf=rec['key'])
                row['seal']=B.kit.digest_data(row)
                meta.setdefault('contributions',[]).append(row);meta['format']=2
                updated=B.compile_board(task,result,meta)
                orig=p.read_text() if p.exists() else None
                B.atomic(p,json.dumps(meta,ensure_ascii=False))
                try:B.atomic(file,updated)
                except BaseException:
                    if orig is not None:B.atomic(p,orig)
                    elif p.exists():p.unlink()
                    raise
                need(file.read_text()==updated,'文件未同步')
        return dispatch(r)
def queue(r):
    if (Path.home()/'.ai-collab/PAUSED').exists():return 'blocked','本机协作已暂停'
    if not r.get('host') or not HOST.fullmatch(r['host']):return 'missing','没有可唯一定位的主持会话'
    if not (Path.home()/'.ai-collab/hud_feedback.py').is_file():return 'blocked','本机转交工具缺失'
    if not CODEX.is_file():return 'blocked','Codex 命令行不可用'
    # Do not put the user's words, file data or any credentials in command arguments.
    target=r['to'];task=r['task'];mid=r['id']
    msg=(f"[HUD 共享批注 {task} · {mid}] 目标为 {target}，原消息 {r['anchor']}。"
         f"请立即运行 /usr/bin/python3 -IB ~/.ai-collab/hud_feedback.py show {task} {mid} 核对本次批注和原消息。"
         "如果目标是 Codex，请作为原任务作者处理并在同群引用批注号作答。其余目标使用同任务、同一模型的原会话准确转交并收稿，不能切换用户页面、额外付费或改派。"
         "批注只授权讨论，不扩大操作权限。用同一助手的 status 命令更新已送达或受阻，并按原编号写回实际答复。")
    env={k:os.environ[k] for k in ('HOME','USER','LOGNAME','TMPDIR','LANG') if k in os.environ}
    env['PATH']='/usr/bin:/bin:/usr/sbin:/sbin:/opt/homebrew/bin'
    try:
        p=subprocess.run([str(CODEX),'queue','--thread',r['host'],'--message',msg,'--resume'],cwd=Path.home(),env=env,stdin=subprocess.DEVNULL,capture_output=True,timeout=18)
    except subprocess.TimeoutExpired:return 'uncertain','回执超时，请核对原单，勿重发'
    except OSError:return 'blocked','Codex 队列未启动'
    if p.returncode:
        if b'no rollout found' in p.stderr or b'failed to read thread' in p.stderr:return 'missing','原会话不可用'
        return 'uncertain','队列未确认，需核对原单'
    return ('queued' if target=='Codex' else 'relay'),('已排队，等待原会话恢复' if b'warn' in p.stderr.lower() else '')
def dispatch(r):
    r.update(state='sending',attempt=int(time.time()*1000));save(r)
    try:state,msg=queue(r)
    except Exception:state,msg='uncertain','通知未确认，请查原单'
    r.update(state=state,reason=msg);save(r)
    return r
def reply_for(r,msgs):
    for m in msgs:
        if m.get('privateNote') or m.get('sharedNote') or m.get('dispatch') or m.get('progress'):continue
        if m.get('quoted')!='board-'+r['id'] or target(m)!=r['to']:continue
        if m.get('kind') in B.kit.FINAL and m.get('body','').strip():return m.get('mid')
def decorate(task,msgs,local):
    hide=set()
    for m in msgs:
        if not m.get('boardOnly') or not m.get('sharedID') or not (m.get('model') or '').startswith(PREFIX):continue
        m.update(sharedNote=True,who='用户',kind='comment',kindText='已共享',model='我的批注',feedbackTo=m['model'][len(PREFIX):])
        try:r=load(task,m['sharedID'])
        except (ValueError,KeyError,TypeError,OSError):r=None
        if not r or r['to']!=m['feedbackTo'] or r['digest']!=B.digest(m['body']):continue
        m['quoted']=r['event'];m['feedbackTo']=r['to']
        if r.get('localId'):hide.add(r['localId'])
        state='replied' if reply_for(r,msgs) else r['state']
        m.update(kindText=STATE[state],delivery=state,deliveryDetail=r.get('reason','') if state!='replied' else '')
    for m in msgs:
        if m.get('mid') and not m.get('privateNote') and not m.get('sharedNote'):m['noteTarget']=target(m)
    return hide
