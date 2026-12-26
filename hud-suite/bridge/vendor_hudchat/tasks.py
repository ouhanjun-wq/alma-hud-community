"""Local, read-only task projections. Only explicit links between IDs are persisted."""
import collections,hashlib,json,os,re,tempfile,time
from pathlib import Path
import read as R
from handover import context, MARK
import tasknotes as N
import live_tasks as L
import packet_store

ROOT=R.SUP/'local.aicollab.hudchat'
CONFIG=ROOT/'task-groups-v1.json'
def token(*keys):
    return hashlib.sha256('\t'.join(map(str,keys)).encode()).hexdigest()[:18]
def title(s):
    s=re.sub(r'\s+',' ',s).strip()
    s=re.sub(r'^(?:(?:[Oo][Kk]|嗯|然后|同时|现在|好的?|对了?|那(?:你)?|请你|你(?:现在)?|把|再|帮我|给我|这个|就是)[，。、, ]*)+','',s)
    return s[:42].strip(' ，,。') or '协作任务'
def model(m):
    m=re.sub(r'(?i)^(gemini)-\d+-(\w+)(?:-\w+)?$',lambda x:'Gemini '+x[2].capitalize(),m)
    m=re.sub(r'(?i)^claude-(\w+)-(\d+)-(\d+).*$',lambda x:'Claude '+x[1].capitalize()+' '+x[2]+'.'+x[3],m)
    m=re.sub(r'(?i) (?:\d+(?:K|M) )?(?:High|Medium|Low|XHigh|\(NO ZDR\))$','',m)
    return m
def unit(uid,t,heading):
    return dict(key=token(uid,t),start=t,title=heading,root=uid,msgs=[],peers=set(),tags=set(),archives=[])
def place(g,m,src):
    m=dict(m,peer=src,origin=src,model=model(m.get('model','')),linked=True)
    if m.get('dispatch'):m['to']=model(m.get('to',''))
    g['msgs'].append(m)
# Only explicit continuation language overrides a completed-turn boundary.
_CONT=re.compile(r'^(?:那(?:你)?|好[的啊]?[，, ]*|嗯[，, ]*)?(?:继续(?:刚才|上次|按|做|处理|优化|修改|完善|$)|接着|还是(?:不|没|有)|刚才(?:的|那个)|上面(?:的|那个)|上一版|改成|改回|说错了|更正一下|补充一下|我指的是|我的意思是|不是这个|不对[，,]|再(?:帮我|给我|把这个|把那个)?(?:改一下|优化|检查|试一次|测试|看看|修一下|完善|调整|改成|复核)|按原来|保持原来|在这个基础上|接上次|还是没|我说的是|刚刚那个|上次那个|改一下刚才)')
_NEW=re.compile(r'^(?:那|好[的啊]?[，, ]*)?(?:另一件事|另一个(?:独立)?任务|换个话题|单独开(?:一个)?(?:新)?任务|新任务[：:，, ]|独立任务[：:，, ]|下一个任务|还有一件事)')
def timeline(d,rows,receipts):
    # Reuse the viewer's public transcript filters. Anchor at the user request
    # that starts work after a completed answer, not at an arbitrary time gap.
    uid=d['id'];groups=[];g=None;done=False
    locked={k for block in preferences() for k in block}
    data=R.detail(d,rows)
    events={}
    for m in data['messages']:
        if m['body'].startswith('::browser-complete{'):continue
        if m.get('event'):
            events[m['event']]=m
            continue
        if m['role']=='peer' or m['body'].startswith('[Agent HUD · 追问'):continue
        if m['role']=='user' and (not g or _NEW.match(m['body']) or (done and (
                not _CONT.match(m['body']) or token(uid,m['ts']) in locked or g['key'] in locked
                or (N.B.BASE/token(uid,m['ts'])/'.范围.json').is_file()))):
            g=unit(uid,m['ts'],title(m['body']))
            groups.append(g);done=False
        if g:
            place(g,m,uid)
            if m['role']=='assistant' and not m['progress']:done=True
    def at(ts):
        return next((u for u in reversed(groups) if u['start']<=ts),None)
    owners={};byPeer={}
    for e in R.exchanges(uid):
        mid=e['id'];m=events.get(mid)
        if not m or not e['words']:continue
        if m['body'].startswith('[Agent HUD · 追问'):
            text=m['body'].partition('\n')[2].strip()
            if text:m=dict(m,body=text)
        out=e['from_session']==uid
        other=e['to_session'] if out else e['from_session']
        if not other:continue
        user=at(e['sent_at_ms'])
        target=owners.get(e['reply_to'])
        if not target:
            target=user if out else byPeer.get(other,user)
        if not target:
            target=unit(uid,mid,rows.get(other,{}).get('title') or d['title'])
            target['start']=e['sent_at_ms'];groups.insert(0,target)
        # An explicit new project heading can start a second job even before
        # the previous answer finished. Late replies keep their original owner.
        label=re.match(r'^【([^】\n]{4,52})】',m['body']) if out else None
        if label and not e['reply_to'] and label[1] not in target['tags']:
            prior=[v['ts'] for v in target['msgs'] if v.get('dispatch')]
            if prior:
                turn=next((v for v in target['msgs'] if v['role']=='user' and max(prior)<v['ts']<=m['ts']),None)
                if turn:
                    branch=unit(uid,turn['ts'],title(turn['body']))
                    branch['msgs']=[v for v in target['msgs'] if not v.get('event') and v['ts']>=turn['ts']]
                    target['msgs']=[v for v in target['msgs'] if v.get('event') or v['ts']<turn['ts']]
                    groups.insert(groups.index(target)+1,branch)
                    target=branch
        owners[mid]=target
        byPeer[other]=target
        target['peers'].add(other)
        if out:m=dict(m,destination=other)
        place(target,m,uid if out else other)
        if out:
            # Only explicit task codes may coalesce work across source threads.
            match=re.match(r'^\[([A-Z]{2,9}[0-9]{1,6})(?:[-\] ])',m['body'])
            if match:target['tags'].add(match[1])
            code=re.match(r'^【([^】\n]{4,52})】',m['body'])
            if code:target['tags'].add(code[1])
    # Explicit links or identical archived Markdown, limited to the work period.
    for i,g in enumerate(groups):
        end=groups[i+1]['start'] if i+1<len(groups) else max(g['start'],d['ts'])+1500
        for r in R.linked_archives(g['msgs'],rows):
            stamp=r['_receipt']['at']
            if g['start']-2000<=stamp<=end:receipts[r['id']].append((2,g))
    return groups
def cursor_runs(d,arcs):
    # Read only the title and timestamp of a cursor_job launch, never its
    # arguments as message text, internal analysis or raw tool output.
    p=Path(d['_path'])
    if not arcs or not p.is_file() or R.HOME/'.codex' not in p.resolve().parents:return
    if not p.name.endswith(('.jsonl','.jsonl.zst')):return
    for entry in R.lines(p, (b'cursor_job.py',)):
        c=entry.get('payload') or {}
        if entry.get('type')!='response_item' or c.get('type') not in ('custom_tool_call','function_call'):continue
        if c.get('name') not in ('exec','exec_command','functions.exec','functions.exec_command'):continue
        s=c.get('input') or c.get('arguments') or ''
        if not isinstance(s,str) or 'cursor_job.py' not in s:continue
        t=R.millis(entry.get('timestamp'))
        for r in arcs:
            a=r['_receipt'];start=a['at']-int(a.get('duration_ms',0))
            if abs(start-t)>150000:continue
            if any('--title '+q+a['title']+q in s for q in ("'",'"')):
                yield t,r
def archive(g,r,rows):
    a=r['_receipt'];uid=r['id']
    try:msgs=R.detail(r,rows)['messages']
    except (OSError,ValueError):return
    if not msgs:return
    g['archives'].append(a['title']);g['peers'].add(uid)
    for m in msgs:
        if m['role']=='user':
            sender=rows.get(g['root'],{})
            m=dict(m,origin_ts=m['ts'],role='assistant',who='codex' if sender.get('source')=='codex' else '协作任务',
                   model=sender.get('model','') if sender.get('source')=='codex' else '',
                   dispatch=True,to=a['model'],event='ask-'+uid)
        else:
            m=dict(m,role='peer',model=a['model'],event='answer-'+uid,reply='ask-'+uid)
        place(g,m,uid)
def build(rows):
    manual_rooms=L.reserved()
    units={};receipts=collections.defaultdict(list)
    arcs=[r for r in rows.values() if r.get('_archive') and not r['archived']]
    for uid,d in rows.items():
        if d['source']!='codex' or d['archived']:continue
        matches=list(cursor_runs(d,[r for r in arcs if d['ts']>=r['_receipt']['at']-r['_receipt'].get('duration_ms',0)-180000 and d['ts']-r['ts']<604800000]))
        if not d.get('collab') and not matches:continue
        try:groups=timeline(d,rows,receipts)
        except (ValueError,OSError):continue
        for t,r in matches:
            group=next((g for g in reversed(groups) if g['start']<=t),None)
            if group:receipts[r['id']].append((3,group))
        for g in groups:units[g['key']]=g
    for r in arcs:
        try:
            record=R.detail(r,rows)['messages']
            prompt=next((m['body'] for m in record if m['role']=='user'),'')
            handoff=MARK.match(prompt)
            if handoff and handoff[1] in units:receipts[r['id']].append((4,units[handoff[1]]))
            tags=set(re.findall(r'【([^】\n]{4,52})】',prompt[:900]))
            tags.update(re.findall(r'^\[([A-Z]{2,9}[0-9]{1,6})[-\]]',prompt))
            for g in units.values():
                if g['tags'] & tags and -1500<=r['_receipt']['at']-g['start']<86400000:
                    receipts[r['id']].append((2,g))
        except (OSError,ValueError):pass
        choices=receipts[r['id']]
        candidates={g['key']:g for n,g in choices if n==max(i for i,_ in choices)}
        if len(candidates)==1:g=next(iter(candidates.values()))
        else:
            g=unit(r['id'],r['ts'],r['title']);units[g['key']]=g
        archive(g,r,rows)
    # A task is visible even before any remote provider has replied.
    for ident,item in manual_rooms.items():
        if ident in units:continue
        root=item['host'];g=L.stub(ident,item,unit)
        for other in list(units.values()):
            if other['root']!=root:continue
            linked={m.get('event') for m in other['msgs'] if m.get('dispatch') and (m['body'].startswith('[群聊 task:'+ident+']') or m['body'].startswith('【'+item['title']+'】')) and m['ts']>=item['started']-3000}
            if not linked:continue
            other.setdefault('assigned',set()).add(ident)
            for msg in other['msgs']:
                if msg.get('reply') in linked:linked.add(msg.get('event'))
            moved=[m for m in other['msgs'] if m.get('event') and m['event'] in linked]
            other['msgs']=[m for m in other['msgs'] if not m.get('event') or m['event'] not in linked]
            if not any(m.get('event') for m in other['msgs']):
                other['peers'].clear()
                g['msgs'].extend(m for m in other['msgs'] if not m.get('boardOnly'))
            g['msgs'].extend(moved);g['peers'].update(m.get('peer') for m in moved if m.get('peer'))
        g['peers'].add(root)
        g['msgs'].append(dict(role='assistant',who='codex',model='GPT-6.3 Astra',event='start-'+ident,ts=item['started'],body=item['goal'],files=[],calls=0,registration=True,progress=True,linked=True,peer=root,origin=root,summary={}))
        units[ident]=g
    # Only a real outgoing handover links later episodes to an existing task.
    for k,g in list(units.items()):
        links={v[1] for m in g['msgs'] if m.get('dispatch') for v in [MARK.match(m['body'])] if v and v[1]!=k}
        if len(links)!=1:continue
        parent=units.get(next(iter(links)))
        if not parent or parent['start']>=g['start'] or not parent['peers']:continue
        parent['msgs'].extend(g['msgs']);parent['peers'].update(g['peers']|{g['root']})
        parent['archives'].extend(g['archives']);del units[k]
    return {k:g for k,g in units.items() if g['peers'] and g['msgs']}
def messages(group):
    seen=set();out=[]
    for x in sorted((m for g in group for m in g['msgs']),key=lambda m:m['ts']):
        k=x.get('event') or (x['origin'],x['role'],x['ts'],x['body'])
        if k in seen:continue
        seen.add(k);out.append(x)
    return out
def summary(group,rows):
    msgs=messages(group)
    units=[g['key'] for g in group]
    members=sorted({m['model'] for m in msgs if m['model']}|{m['to'] for m in msgs if m.get('dispatch') and m.get('to')})
    sources=list(dict.fromkeys([g['root'] for g in group]+[s for g in group for s in sorted(g['peers']) if s in rows]))
    names=[t for g in group for t in g['archives']]
    label=next((re.sub(r'^(?:Claude )?Fable [0-9.]+ · ','',s) for s in names if s),None)
    if len(names)>1:
        prefix=os.path.commonprefix(names).strip(' ·-')
        if len(prefix)>3 and not prefix.startswith('Fable'):label=prefix+' · 多轮协作'
    if not label:
        primary=group[0]
        recipients=[rows.get(id,{}).get('title','') for id in primary['peers']]
        label=primary['title']
        if len(label)<7 and recipients:label=next((t for t in recipients if t),label)
    if len(group)==1 and group[0]['tags']:
        label=next((t for t in sorted(group[0]['tags']) if len(t)>=6),label)
    if len(group)==1 and len(members)>1 and not names and not group[0]['tags']:
        candidates=[rows[k]['title'] for k in sources[1:] if k in rows]
        if len(candidates)==1 and not re.search(r'[a-zA-Z]{5,}',candidates[0]) and len(candidates[0])>5:
            if len(R.exchanges(sources[1]))<=3:label=candidates[0]
    # Keep related aliases searchable even when the machine-generated title differs.
    return dict(id='task:'+units[0],group=True,units=units,title=label,subjects=[g['title'] for g in group]+names,
        members=members,sources=sources,source=rows.get(group[0]['root'],{}).get('source','codex'),model='',usage={},total=0,ts=max(m['ts'] for m in msgs),
        **N.counts(msgs),
        files=len(set(f for m in msgs for f in m['files'])),count=sum(1 for m in msgs if not m['progress']))

def preferences():
    try:
        if CONFIG.is_symlink():return []
        v=json.loads(CONFIG.read_text())
        return [list(dict.fromkeys(g)) for g in v if isinstance(g,list) and len(g)>1 and all(isinstance(k,str) and re.fullmatch('[0-9a-f]{18}',k) for k in g)]
    except (OSError,TypeError,ValueError):return []

def update(sets):
    ROOT.mkdir(parents=True,exist_ok=True,mode=0o700)
    if ROOT.is_symlink() or CONFIG.is_symlink():raise ValueError()
    with tempfile.NamedTemporaryFile(mode='w',dir=ROOT,delete=False) as fh:
        json.dump(sets,fh);tmp=fh.name
    os.replace(tmp,CONFIG)

def projected(group,rows):
    meta=summary(group,rows)
    msgs=messages(group)
    meta['boardStamp']=N.stamp(meta['id'])
    details=N.decorate(meta,msgs)
    N.attach_deliveries(msgs,R)
    L.desktop(meta,msgs)
    ctx=context(meta,msgs)
    ctx.update(details)
    packet_store.integrate(meta,msgs,ctx,N.B.BASE)
    L.overlay(meta,msgs,ctx)
    return dict(task=meta,messages=msgs,context=ctx)

def combined(group,rows,automatic=False):
    # Merge for display only. Never concatenate outgoing Markdown or recipient lists.
    data=[projected([u],rows) for u in group]
    if automatic:
        for other in data[1:]:filter_secondary(other)
    out=data[0];meta=summary(group,rows);ctx=out['context']
    if automatic:
        for field in ('seats','historyMembers'):
            if field in out['task']:meta[field]=out['task'][field]
    seen=set();msgs=[];docs={};origins=[];errors=[]
    for v in data:
        src=v['task'];c=v['context']
        origins.append(src['id'])
        if c.get('error'):errors.append(c['error'])
        for m in v['messages']:
            ev=m.get('event') or (m.get('origin'),m.get('role'),m.get('ts'),m.get('body'))
            if ev in seen:continue
            seen.add(ev)
            m.update(noteRoom=src['id'],noteVersion=c.get('localVersion'),scopeVersion=c.get('version',''),roomTitle=src['title'])
            msgs.append(m)
        for entry in c.get('materials',[]):
            docs.setdefault(entry['path'],dict(entry,label=src['title'][:16]+' · '+entry['label']))
    msgs.sort(key=lambda m:m.get('ts') or 0)
    ctx['materials']=list(docs.values())
    ctx['error']=' '.join(dict.fromkeys(errors))
    ctx['mergedRooms']=origins
    ctx['history']=sorted([x for d in data for x in d['context'].get('history',[])],key=lambda m:m.get('ts',0))
    meta.update(N.counts(msgs))
    meta['members']=list(dict.fromkeys(x for d in data for x in d['task']['members']))
    meta['ts']=max(d['task']['ts'] for d in data)
    meta['boardStamp']='/'.join(d['task']['boardStamp'] for d in data)
    meta['eventStamp']='/'.join(d['task'].get('eventStamp','') for d in data)
    meta['eventTotal']=len(msgs)
    meta['sharedComments']=sum(bool(m.get('sharedNote')) for m in msgs)
    meta['files']=len({p for m in msgs for p in m.get('files',[])}|set(docs))
    return dict(task=meta,messages=msgs,context=ctx)

filter_secondary=lambda x:x
def attached(group,rows):
    out=combined(group,rows,automatic=True)
    meta=out['task'];head=group[0]['key']
    meta['title']=L.reserved()[head]['title']
    meta['aliases']=meta['units'][1:]
    meta['count']=sum(not m.get('progress') for m in out['messages'])
    meta['units']=[head]
    return out

def collect(key,rows,write=False,single=False):
    units=build(rows)
    saved=preferences()
    if single and key.startswith('task:'):
        ident=key[5:]
        prior=L.get(N.B.BASE/ident/'.范围.json').get('units',[ident])
        if prior==[ident]:saved=[]
    mapping={k:token('standalone',k) for k,d in rows.items() if not d['archived']}
    index={v:k for k,v in mapping.items()}
    def keys(k):
        return next((g for g in saved if k in g),[k])
    parts=key.split(':')
    action=parts[1]
    if write and action in ('join','add','split'):
        a=parts[2]
        if a not in units:return dict(error='任务已变化，请刷新重试。')
        old=keys(a)
        affected=[old]
        if action=='split':
            merged=[]
        else:
            b=parts[3]
            if action=='join':
                if b not in units:return dict(error='找不到这条任务。')
                affected.append(keys(b));merged=list(dict.fromkeys(old+keys(b)))
            else:
                if b not in index:return dict(error='找不到这个来源。')
                merged=list(dict.fromkeys(old+[b]))
        saved=[g for g in saved if g not in affected]
        if len(merged)>1:saved.append(merged)
        update(saved)
        action='list'
    # Keep the original projection and note routing for each unit. An explicit
    # registration can otherwise leave a second, partial copy of the same turn.
    routed={}
    protected={k for group in saved for k in group}
    registrations=L.reserved()
    if not single and not write:
        for k,u in units.items():
            links=u.get('assigned',set())
            if len(links)!=1 or k in protected or k in registrations or (N.B.BASE/k/'.范围.json').exists():continue
            target=next(iter(links));owner=units.get(target)
            if not owner or target in protected or u['root']!=owner['root']:continue
            if not u['peers'] or not u['peers']<=owner['peers']:continue
            if any(m.get('dispatch') and re.search(r'\[群聊 task:(?!'+target+r'\])',m['body']) for m in u['msgs']):continue
            routed.setdefault(target,[]).append(k)
    folded={k for v in routed.values() for k in v}
    groups=[]
    used=set()
    for k in units:
        if k in used or k in folded:continue
        chunks=keys(k)+routed.get(k,[])
        group=[units[t] for t in chunks if t in units]
        used.update(chunks)
        for t in chunks:
            if t not in index:continue
            d=rows[index[t]]
            u=unit(d['id'],d['ts'],d['title'])
            u['key']=t
            try:
                for m in R.detail(d,rows)['messages']:
                    if not m['body'].startswith('::browser-complete'):
                        place(u,m,m['peer'] if m.get('peer') in rows and m['role']=='peer' else d['id'])
            except (OSError,ValueError):continue
            group.append(u)
        groups.append(group)
    if action=='list':
        items=[summary(g,rows) for g in groups]
        for item,g in zip(items,groups):
            if g[0]['key'] in routed:
                item.update(attached(g,rows)['task'])
            elif len(g)>1 and any((N.B.BASE/u['key']/'.范围.json').is_file() for u in g) and not L.get(N.B.BASE/g[0]['key']/'.范围.json').get('units')==item['units']:
                item.update(combined(g,rows)['task'])
            else:L.overlay(item,messages(g))
        return dict(appearances=L.appearances(),tasks=sorted(items,key=lambda s:-s['ts']),manual=mapping,changed=parts[2] if len(parts)>2 else '')
    group=next((g for g in groups if any(u['key']==action for u in g)),None)
    if not group:return dict(error='分组已变动，请重新选择任务。')
    isSeparate=len(group)>1 and any((N.B.BASE/u['key']/'.范围.json').is_file() for u in group) and L.get(N.B.BASE/group[0]['key']/'.范围.json').get('units')!=[u['key'] for u in group]
    answer=attached(group,rows) if group[0]['key'] in routed else combined(group,rows) if isSeparate else projected(group,rows)
    return dict(appearances=L.appearances(),**answer,related=[],hidden=0,calls=0,summary={})

def handle(key,rows):
    if not re.fullmatch('task:(?:list|[a-f0-9]{18}|split:[a-f0-9]{18}|(?:join|add):[a-f0-9]{18}:[a-f0-9]{18})',key):
        return dict(error='任务编号无效。')
    if key.startswith(('task:join:','task:split:','task:add:')):
        import fcntl
        ROOT.mkdir(mode=0o700,parents=True,exist_ok=True)
        with open(ROOT/'groups.lock','a') as lock:
            fcntl.flock(lock,fcntl.LOCK_EX)
            return collect(key,rows,True)
    return collect(key,rows)
