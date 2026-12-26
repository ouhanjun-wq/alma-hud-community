"""Read-only local session adapter. Only visible messages and tool counts leave this process."""
from pathlib import Path
import os,json,sqlite3,re,sys,subprocess,datetime,contextlib,html
from urllib.parse import unquote
sys.path.insert(0,str(Path(__file__).resolve().parent))
import usage as metrics
HOME=Path.home()
SUP=HOME/'Library/Application Support'
CR=HOME/'AI-Collab/Cursor'
def db(p):
    if not p.is_file() or p.is_symlink(): raise FileNotFoundError()
    c=sqlite3.connect(p.as_uri()+'?mode=ro',uri=True,timeout=.5)
    c.execute('pragma query_only=on')
    c.execute('pragma trusted_schema=off')
    return contextlib.closing(c)
def lines(p, required=None):
    z=p.name.endswith('.zst')
    proc=None
    if z:proc=subprocess.Popen(['/opt/homebrew/bin/zstd','-dc',str(p)],stdout=subprocess.PIPE,stderr=subprocess.DEVNULL)
    try:
        with (proc.stdout if z else p.open('rb')) as f:
            from room_index import records
            for l in records(f,p,required):
                if len(l)>50000000:continue
                # Reject impossible matches before decoding large tool payloads.
                # JSON escapes and UTF-16/32 still take the original decoder path.
                if required and not any(word in l for word in required) and b'\\u' not in l and b'\x00' not in l[:4]:continue
                try:x=json.loads(l)
                except (ValueError,UnicodeError,RecursionError):continue
                if isinstance(x,dict):yield x
    finally:
        if proc:proc.wait()
def millis(s):
    if isinstance(s,(float,int)):return int(s)
    try:return int(datetime.datetime.fromisoformat(s.replace('Z','+00:00')).timestamp()*1000)
    except Exception:return 0
def index():
    data={}; titles={}; archives={}
    p=HOME/'.codex/session_index.jsonl'
    if p.is_file():
        for x in lines(p):titles[x.get('id')]=x.get('thread_name')
    for p in CR.glob('*/回执.json'):
        try:
            if p.resolve().parent.parent!=CR:continue
            a=json.loads(p.read_text()); archives['cursor:'+a['session']]=(p.parent,a)
        except Exception:continue
    try:
        with db(SUP/'app.agenthud.mac/ingestion.sqlite') as c:
            for src,uid,path,h in c.execute('select s.source,s.session_id,s.canonical_path,i.head from session_mapping s join ingestion_logs i on s.canonical_path=i.path'):
                if src not in ('codex','antigravity','cursor') or not h:continue
                x=json.loads(h)
                if x.get('gone'):continue
                title=titles.get(uid) or x.get('title') or uid[:14]
                if uid in archives:title=archives[uid][1]['title']
                u=x.get('usage') or {}
                costs=x.get('costs') or {}
                price=(costs.get('priced') or [None])[0]
                data[uid]=dict(id=uid,source=src,title=title[:200],model=x.get('model') or '',project=(x.get('cwd') or '').replace(str(HOME),'~'),ts=millis(x.get('updated')),usage=u,total=sum(u.get(k,0) for k in ('input','output','read','write','reasoning')),usd=price.get('pico')/1e12 if price and price.get('pico') is not None else None,partial=bool(costs.get('unpriced_tokens')),archived=bool(x.get('archived')),_path=path)
    except (OSError,sqlite3.Error):pass
    for uid,(path,a) in archives.items():
        if uid not in data:
            u=a.get('usage') or {}
            data[uid]=dict(id=uid,source='cursor',title=a['title'],model=a['model'],project=str(path).replace(str(HOME),'~'),ts=a['at'],usage={},total=sum(u.get(k,0) for k in ('inputTokens','outputTokens','cacheReadTokens','cacheWriteTokens')),usd=None,partial=True,archived=False,_path='')
        row=data[uid]
        row.update(_archive=path,_receipt=a,collab=True)
        if row['model'] in ('','Unknown'): row['model']=a['model']
        if not row['total']:
            u=a.get('usage',{})
            row['usage']={k:u.get(n,0) for k,n in [('input','inputTokens'),('output','outputTokens'),('read','cacheReadTokens'),('write','cacheWriteTokens')]}
            row['total']=sum(row['usage'].values())
    try:
        with db(SUP/'AgentHUDPrivate/conversations.sqlite') as c:
            for sender,target in c.execute('SELECT DISTINCT from_session,to_session FROM exchange WHERE length(words)>0'):
                for key,peer in [(sender,target),(target,sender)]:
                    if key in data:
                        data[key]['collab']=True
                        data[key].setdefault('_partners',set()).add(peer)
    except (OSError,sqlite3.Error):pass
    for row in data.values():
        row['peers']=sorted({data[k]['model'] for k in row.get('_partners',()) if k in data and data[k]['model']})
    return data
def text(parts):
    if isinstance(parts,str):return parts
    return '\n'.join(p.get('text','') for p in parts if isinstance(p,dict) and p.get('type') in ('text','input_text','output_text'))
def clean(s):
    s=s.strip()
    if s.startswith(('Side conversation boundary.','# AGENTS.md instructions','<environment_context>','<turn_aborted>','<skills_instructions>','<permissions instructions>','<system-reminder>','<subagent_notification>')):return ''
    if s.startswith('# Applications mentioned by the user:') or ('<appshot ' in s and '## My request:' in s):
        s=s.rsplit('## My request:',1)[-1] if '## My request:' in s else re.sub(r'<appshot\b.*?</appshot>','',s,flags=re.S).replace('# Applications mentioned by the user:','')
    s=re.sub(r'<appshot\b.*?</appshot>','',s,flags=re.S)
    if s.startswith('<send_user_message_question_reply>'):
        try:s='\n'.join(a['answer'] for a in json.loads(s.split('>',1)[1].split('</send_user_message_question_reply>')[0]))
        except Exception:return ''
    return s.strip()
def files(s):
    matches=re.findall(r'\]\(<?((?:file://|/Users/|~/)[^\n)>]+)>?\)|:codex-file-citation\{path="([^"]+)"',s)
    result=[]
    for a,b in matches[:80]:
        try:
            path=Path(unquote((a or b).removeprefix('file://'))).expanduser()
            if HOME in path.resolve().parents and path.exists() and str(path) not in result:result.append(str(path))
        except Exception:continue
    return result
def exchanges(uid):
    try:
        with db(SUP/'AgentHUDPrivate/conversations.sqlite') as c:
            c.row_factory=sqlite3.Row
            return [dict(x) for x in c.execute(
                'select id,from_session,to_session,from_source,to_source,words,sent_at_ms,reply_to from exchange '
                'where (from_session=? or to_session=?) and length(words)>0 order by sent_at_ms,id',(uid,uid))]
    except (OSError,sqlite3.Error):return []

def linked_archives(messages,rows):
    # Only link a referenced receipt folder, exact transcript id, or a byte-identical delivered draft.
    paths={Path(k) for m in messages for k in m['files']}
    sizes={}
    for p in paths:
        try:
            if p.suffix.lower()=='.md' and not p.is_symlink() and p.is_file() and CR.parent in p.resolve().parents:
                sizes.setdefault(p.stat().st_size,[]).append(p)
        except OSError:pass
    for k,r in rows.items():
        folder=r.get('_archive')
        if not folder:continue
        sid=k.split(':')[-1]
        if any(folder==p or folder==p.parent or (p.name==sid+'.jsonl' and p.parent.name==sid) for p in paths):
            yield r
            continue
        draft=folder/'回稿.md'
        try:
            if not draft.is_file() or draft.is_symlink():continue
            size=draft.stat().st_size
            if 100<size<=2000000 and size in sizes:
                content=draft.read_bytes()
                if any(p.read_bytes()==content for p in sizes[size]):yield r
        except OSError:pass

def detail(d,allrows):
    src=d['source']; uid=d['id']; sid=uid.split(':')[-1]
    model=d['model'];out=[];calls=0;skips=0;extras=[];summary={}
    events=exchanges(uid) if src in ('codex','antigravity') else []
    byid={e['id']:e for e in events}
    def add(role,txt,ts=0,who='',m='',progress=False):
        nonlocal calls,skips
        txt=clean(txt) if role=='user' else txt.strip()
        if not txt:
            skips+=1;return
        peerkey=''
        if role=='user' and txt.startswith('[Agent HUD ·'):
            head,_,txt=txt.partition('\n')
            match=re.search(r'(?:antigravity:|cursor:)?[0-9a-f]{8}-[0-9a-f-]{27,}',head)
            peerkey=match.group(0) if match else ''
            mid=re.search(r'\bm-[0-9a-f]+\b',head)
            evt=byid.get(mid.group()) if mid else None
            if evt and evt['from_session']==peerkey and evt['words'].strip()==txt.strip():return
            other=allrows.get(peerkey,{})
            role='peer';who=other.get('source') or 'Agent HUD';m=other.get('model') or ''
        if not txt.strip():return
        out.append(dict(role=role,body=txt.strip(),who=who or ('你' if role=='user' else src),model=m if role!='assistant' else m or model,ts=millis(ts),calls=calls,summary=summary.copy(),progress=progress,files=files(txt),peer=peerkey))
        calls=0
        summary.clear()
    path=Path(d['_path'])
    if src=='codex' and (HOME/'.codex') in path.resolve().parents and path.name.endswith(('.jsonl','.jsonl.zst')):
        current=model
        for item in lines(path, (b'response_item',b'turn_context')):
            p=item.get('payload') or {}; typ=item.get('type')
            if typ=='turn_context':current=p.get('model') or model
            if typ!='response_item':continue
            if p.get('type') in ['function_call','custom_tool_call','web_search_call']:
                calls+=1
                key=p.get('name') or p.get('type','')
                tag={'exec':'本地工具','exec_command':'本地命令','web_search_call':'搜索','apply_patch':'文件修改','view_image':'查看图片','write_stdin':'检查任务进度','wait':'等待结果','js':'界面操作','request_user_input_async':'询问偏好','send_message_to_user_async':'进度提醒'}.get(key,'工具')
                summary[tag]=summary.get(tag,0)+1
            if p.get('type')!='message':continue
            role=p.get('role')
            if role not in ('user','assistant') or p.get('channel') in ('analysis','summary'):continue
            add(role,text(p.get('content',[])),item.get('timestamp'),m=current if role=='assistant' else '',progress=p.get('phase')=='commentary')
    elif src=='cursor' and re.fullmatch('[a-f0-9-]{36}',sid):
        folder=d.get('_archive')
        if folder:
            extras=[str(folder/name) for name in ('回稿.md','回执.json','对话.html') if (folder/name).is_file()]
        for path in (HOME/'.cursor/projects').glob('*/agent-transcripts/'+sid+'/'+sid+'.jsonl'):
            if (HOME/'.cursor/projects') not in path.resolve().parents:continue
            for e in lines(path):
                role=e.get('role')
                if role not in ['user','assistant']:continue
                parts=e.get('message',{}).get('content',[])
                calls+=sum(1 for c in parts if isinstance(c,dict) and c.get('type')=='tool_use')
                if folder:continue
                s=text(parts)
                if role=='user' and '<user_query>' in s:s=s.split('<user_query>',1)[1].rsplit('</user_query>',1)[0]
                if s.strip():add(role,s,who='协作任务' if role=='user' and folder else '')
            break
        if folder:
            toolTotal=calls
            calls=0
            if not out and (folder/'对话.html').is_file():
                ss=(folder/'对话.html').read_text().split('<pre>',1)
                if len(ss)>1:add('user',html.unescape(ss[1].split('</pre>')[0]),who='协作任务')
            calls=toolTotal
            if (folder/'回稿.md').is_file() and not any(a['role']=='assistant' for a in out):add('assistant',(folder/'回稿.md').read_text(),d['ts'])
            receipt=d['_receipt']
            for msg in out:
                msg.update(peer=uid,linked=True)
                if msg['role']=='assistant':
                    msg.update(ts=receipt['at'],model=receipt['model'])
                    msg['files']+=extras
                elif receipt.get('duration_ms'):
                    msg.update(ts=receipt['at']-receipt['duration_ms'],approx=True)
    elif src=='antigravity':
        if (HOME/'.gemini') in path.resolve().parents and path.name=='transcript.jsonl' and path.is_file():
            for x in lines(path):
                if x.get('type')=='USER_INPUT' and x.get('source')=='USER_EXPLICIT':
                    s=x.get('content','').split('<USER_REQUEST>')[-1].split('</USER_REQUEST>')[0].strip()
                    if not s.startswith('[Agent HUD') and not any(a['body']==s for a in out):add('user',s,x.get('created_at'))
                if x.get('type')=='PLANNER_RESPONSE' and x.get('status')=='DONE' and not x.get('tool_calls') and x.get('content') and not x.get('truncated_fields'):
                    s=x['content'].strip()
                    if not any(s==a['body'] for a in out):add('assistant',s,x.get('created_at'),m=x.get('model',''))
    # Keep original turn/tool associations. HUD events are not additional tool invocations.
    trailing,totals=calls,summary.copy()
    calls=0
    summary.clear()
    related=[]
    for e in events:
        mine=e['from_session']==uid
        other=e['to_session'] if mine else e['from_session']
        sender=allrows.get(e['from_session'],{})
        target=allrows.get(e['to_session'],{})
        body=e['words'].strip()
        if not body:continue
        existing=next((m for m in out if not m.get('event') and m['body']==body and
                  (m.get('peer')==other or (src=='antigravity' and m['role']==('assistant' if mine else 'user')))),None)
        if existing is None:
            add('assistant' if mine else 'peer',body,e['sent_at_ms'],e['from_source'],sender.get('model',''))
            existing=out[-1]
        existing.update(ts=e['sent_at_ms'],peer=other,event=e['id'],reply=e.get('reply_to'),
                        to=target.get('model') or e['to_source'],dispatch=e['from_source']=='codex',
                        linked=True)
    if src=='codex':
        for r in linked_archives(out,allrows):
            try:
                for msg in detail(r,allrows)['messages']:
                    related.append(dict(msg,reference=True))
            except (OSError,ValueError):continue
    if src!='cursor':out.sort(key=lambda x:x['ts'])
    return dict(messages=out,related=related,hidden=skips,calls=trailing,summary=totals)
def original_board(key):
    import tasks
    return tasks.collect(key,index(),single=True)
def handle(key):
    a=index()
    if key.startswith('task:'):
        import tasks
        return tasks.handle(key,a)
    if key=='list':
        result={'rows':[{k:v for k,v in x.items() if not k.startswith('_')} for x in sorted(a.values(),key=lambda x:-x['ts'])]}
        try:
            with db(SUP/'app.agenthud.mac/ingestion.sqlite') as c:result['periods']=metrics.periods(c)
        except (OSError,sqlite3.Error):pass
        return result
    if key not in a:return {'error':'会话已变动，请刷新列表。'}
    result=detail(a[key],a)
    try:
        with db(SUP/'app.agenthud.mac/ingestion.sqlite') as c:result['trend']=metrics.detail(c,a[key])
    except (OSError,sqlite3.Error):pass
    return result
if __name__=='__main__':
    try:print(json.dumps(handle(sys.argv[1]),ensure_ascii=False))
    except Exception as e:print(json.dumps({'error':'无法读取这份本机记录，请稍后刷新。','code':type(e).__name__}))
