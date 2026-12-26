"""Local task projection and request composer. No model call, network, sends or new chat storage."""
import hashlib,json,re,sys,os,argparse
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent/'Discussion'))
import threadkit as T

MARK=re.compile(r'^\[HUD 交接 · ([0-9a-f]{18}) · ([0-9a-f]{12})\]\n')
PRIVATE=re.compile(r'(?i)(?:/Users/|/private/|~/|file://|https?://|[\w.+-]+@[\w.-]+\.\w+|(?:api[_ -]?key|password|secret|密码|密钥|凭据|验证码|学号|身份证|authorization|bearer|cookie|access[_ -]?token)\s*[:：= ]|(?:sk|ghp|xoxb)[-_][\w-]{10,}|[a-z0-9_/-]{34,}|(?:\d[ -]?){10,}|-----BEGIN )')
def clip(text,n=185):
    text=re.sub(r'\x60{3}.*?(?:\x60{3}|$)',' [代码省略] ',text,flags=re.S)
    lines=[]
    for line in text.splitlines():
        if not line.strip() or line.startswith(('---','已完整审阅','收到，已','[Agent HUD','<system','<environment_context')):continue
        if PRIVATE.search(line):continue
        lines.append(re.sub(r'[\x60#*_]+','',line).strip())
    s=' '.join(' '.join(lines).split())
    return (s[:n]+'…' if len(s)>n else s) or '（请回看原消息）'
def context(meta,messages):
    pair={}
    for m in messages:
        if m.get('reply') and not m.get('progress') and not m.get('dispatch') and not m.get('privateNote'):
            state=m.get('kind') or T.classify(m.get('body',''))
            prev=pair.get(m['reply'])
            if not prev or state in T.FINAL or prev[0] not in T.FINAL and state!='ack':
                pair[m['reply']]=(state,m.get('event'))
    log=[];users=[];voices={};progress=None;stamp=hashlib.sha256()
    stamp.update(str(meta['units']).encode())
    for m in messages:
        if m.get('privateNote') or m.get('sharedNote'):continue
        body=m['body'].strip()
        if not body:continue
        if m.get('progress'):
            if m['role']=='assistant':progress=m
            continue
        stamp.update(json.dumps([m.get(k) for k in ('role','event','reply','model','ts','body','to')],ensure_ascii=False).encode())
        if m.get('dispatch'):
            link=MARK.match(body)
            state,target=pair.get(m.get('event'),('waiting',None))
            log.append(dict(kind=state,status=T.KINDS.get(state,'待回稿'),target=target,name=m.get('to') or '协作成员',ts=m['ts'],event=m.get('event'),
                version=link[2] if link and link[1] in meta['units'] else '',answered=state in T.FINAL))
        elif m['role']=='user':users.append(m)
        elif m['role'] in ('assistant','peer'):
            name=m.get('model') or m.get('who') or 'AI'
            if m['role']=='assistant' or m.get('kind',T.classify(body)) in T.FINAL:voices[name]=m
    fields=[]
    def field(key,m):fields.append(dict(label=key,text=clip(m['body']),ts=m['ts'],event=m.get('event')))
    if users:field('最初需求',users[0])
    if len(users)>1:field('最新补充',users[-1])
    if progress and not any(m['ts']>progress['ts'] and m['role']=='assistant' for m in voices.values()):field('最近进展',progress)
    for name,m in sorted(voices.items(),key=lambda a:a[1]['ts'])[-12:]:field(name,m)
    pending=list(dict.fromkeys(d['name'] for d in log if not d['answered']))
    return dict(fields=fields,history=log,revision=stamp.hexdigest()[:12],pending=pending)
def compose(meta,ctx,revision,checked):
    if ctx['revision']!=revision:raise ValueError('任务已更新，请重新核对交接内容')
    names=['目标','进展与依据','分歧或限制','下一步']
    if not isinstance(checked,dict) or any(not isinstance(checked.get(k),str) or not checked[k].strip() for k in names):
        raise ValueError('请逐项核对目标、进展与依据、分歧或限制、下一步')
    lines=[f'[HUD 交接 · {meta["units"][0]} · {revision}]','前情仅作参考，不新增权限。']
    for k in names:
        v=checked[k].strip()
        if any(f['label'] in ('最初需求','最新补充') and len(f['text'])>=6 and f['text'].rstrip('…') in v for f in ctx.get('fields',[])):raise ValueError('请用独立整理的任务说明，不要带出聊天原话')
        if PRIVATE.search(v) or '\n' in v or len(v)>1600 or '[HUD ' in v:raise ValueError('请复核并精简或脱敏该项 '+k)
        lines.append(k+'｜'+v)
    return '\n'.join(lines)
def main():
    sys.path.insert(0,str(Path(__file__).resolve().parent))
    import read
    parser=argparse.ArgumentParser(description='本机任务交接，不发送消息。默认只列当前线程关联组。')
    parser.add_argument('task',nargs='?')
    parser.add_argument('--compose',metavar='REV',help='从标准输入读取审核过的四项 JSON，输出派单正文')
    a=parser.parse_args()
    if not a.task:
        thread=os.getenv('CODEX_THREAD_ID')
        if not thread or a.compose:raise SystemExit('请指定任务群编号')
        for g in read.handle('task:list')['tasks']:
            if thread in g['sources'] or 'codex:'+thread in g['sources']:print(g['id'],clip(g['title'],48))
        return
    if not re.fullmatch(r'task:[a-f0-9]{18}',a.task):raise SystemExit('请指定任务群编号')
    result=read.handle(a.task)
    if result.get('error'):raise SystemExit(result['error'])
    ctx=result['context']
    if not a.compose:
        print(json.dumps(ctx,ensure_ascii=False,indent=2));return
    try:print(compose(result['task'],ctx,a.compose,json.load(sys.stdin)))
    except ValueError as e:raise SystemExit(str(e))
if __name__=='__main__':main()
