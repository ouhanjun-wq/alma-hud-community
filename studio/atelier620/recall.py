"""Read-only history adapters. Local, per-account, rebuildable FTS cache."""
import sys,os,json,sqlite3,re,hashlib,collections,subprocess,math,time,unicodedata,contextlib
from pathlib import Path
os.umask(0o077)
H=Path.home()
D=H/('Library/Caches' if sys.platform=='darwin' else '.cache')/'alma-hud-recall-v1'
A=H/'.config/alma'
BAD='private isPrivate privateNote sharedNote noStore incognito isIncognito hidden deleted withdrawn outdated blind isolated progress ephemeral trashed'.split()
def allowed(d):
 return isinstance(d,dict) and not any(d.get(k) for k in BAD) and d.get('visibility') not in ('private','hidden','blind')
def file(p):
 return p.is_file() and p.resolve()==p
def stamp(p):
 s=p.stat();return [s.st_mtime_ns,s.st_size,s.st_ino]
def read(p):
 if file(p):return json.loads(p.read_text())
def norm(t):return unicodedata.normalize('NFKC',t).casefold()
def terms(t):
 for w in re.findall(r'[\u3400-\u9fff]+|[^\W_]+',norm(t)):
  if '\u3400'<=w[0]<='\u9fff':
   yield from (w[i:i+2] for i in range(len(w)-1))
  elif 1<len(w)<=72:yield w
def cache():
 D.mkdir(mode=0o700,parents=True,exist_ok=True)
 p=D/'history.db'
 if D.resolve()!=D or p.is_symlink() or (hasattr(os,'getuid') and (D.stat().st_uid!=os.getuid() or D.stat().st_mode&0o077)):raise PermissionError()
 db=sqlite3.connect(p,timeout=5)
 db.executescript("""pragma secure_delete=ON;pragma journal_mode=WAL;
 create table if not exists sources(id text primary key,stamp text);
 create table if not exists docs(id integer primary key,src text,kind text,title text,role text,body text);
 create table if not exists vectors(id integer primary key,v blob);create trigger if not exists dropvector after delete on docs begin delete from vectors where id=old.id;end;
 create index if not exists bysrc on docs(src);
 create virtual table if not exists words using fts5(terms,detail=none,columnsize=1);
 """)
 return db
skip=re.compile(r'私人批注|隐身聊天|不留存|禁止记忆|盲审隔离|<environment_context>|<system-reminder>|# AGENTS.md instructions|<instructions>|<tool_result>|BEGIN [\w ]*PRIVATE KEY|(?:api[_ -]?key|password|secret|密码|密钥|验证码|authorization|cookie|access[_ -]?token)\s*[:：=]|(?:sk|ghp|xoxb)[-_][\w-]{12,}|Bearer\s+\S{8,}',re.I)
def valid(s):
 return isinstance(s,str) and len(s.strip())>=4 and not skip.search(s) and not re.search(r'[a-zA-Z0-9+/]{500,}',s)
def refresh(db):
 seen=set();bad=collections.Counter()
 prev=dict(db.execute('select id,stamp from sources'))
 def clear(k):
  db.execute('delete from words where rowid in (select id from docs where src=?)',(k,))
  db.execute('delete from docs where src=?',(k,));db.execute('delete from sources where id=?',(k,))
 def add(k,kind,title,version,get):
  if k in seen or skip.search(title):return
  sig=json.dumps([title,version],ensure_ascii=False,default=str)
  if prev.get(k)==sig:seen.add(k);return
  try:
   rows=list(get())
   with db:
    clear(k)
    for role,body in rows:
     if role not in ('user','assistant','peer','plan') or not valid(body):continue
     i=db.execute('insert into docs(src,kind,title,role,body) values(?,?,?,?,?)',(k,kind,title,role,body)).lastrowid
     ws=' '.join(set(terms(body)))
     if ws:db.execute('insert into words(rowid,terms) values(?,?)',(i,ws))
    db.execute('insert into sources values(?,?)',(k,sig))
   seen.add(k)
  except Exception as e:bad[kind+type(e).__name__]+=1
 def alma(c,tid):
  for msg,meta in c.execute('select message,metadata from chat_messages where thread_id=? order by timestamp',(tid,)):
   d=json.loads(msg)
   if not allowed(d) or not allowed(json.loads(meta or '{}') or {}):continue
   yield d.get('role'),'\n'.join(x['text'] for x in d.get('parts') or [] if allowed(x) and x.get('type')=='text' and isinstance(x.get('text'),str)) or d.get('content')
 for root in [H/'Library/Application Support/Alma',H/'Library/Application Support/alma',H/'.local/share/alma',Path(os.environ.get('APPDATA',H/'AppData/Roaming'))/'Alma']:
  p=root/'chat_threads.db'
  if not file(p):continue
  with contextlib.closing(sqlite3.connect(p.as_uri()+'?mode=ro',uri=True)) as c:
   c.execute('pragma query_only=on');c.execute('pragma trusted_schema=off')
   sql="""select t.id,t.title,t.metadata,w.name,count(*),max(m.updated_at),t.updated_at,sum(length(cast(m.message as blob)))
     from chat_threads t join chat_messages m on t.id=m.thread_id left join workspaces w on t.workspace_id=w.id
     where coalesce(t.is_incognito,0)=0 and not exists(select 1 from thread_trash where thread_id=t.id) group by t.id"""
   for tid,title,meta,project,*v in c.execute(sql):
    if allowed(json.loads(meta or '{}') or {}):add('alma:'+str(tid),'Alma',' · '.join(filter(None,[project,title])),v,lambda:alma(c,tid))
   for wid,name,card,cfg in c.execute("select id,name,project_card,project_config from workspaces where project_card is not null"):
    if allowed(json.loads(cfg or '{}') or {}):add('project:'+str(wid),'项目',name or '',hashlib.sha256(card.encode()).hexdigest(),lambda:[('plan',card)])
  break
 for p in (H/'AI-Collab/目标工作簿').glob('*.json'):
  try:
   d=read(p);k=d['scope'];g=d.get('plan') or dict(goal='项目交接',check=json.dumps([d.get(x) for x in ('verified','next','uncertain')],ensure_ascii=False))
   if not allowed(d) or not allowed(g) or p.stem not in (k.replace(':','-'),'relay-'+k.replace(':','-')):continue
   add('plan:'+k,'项目',g['goal'],stamp(p),lambda:[('plan','\n'.join(str(g.get(a) or '') for a in ['goal','check','bounds','rule','basis'])+'\n'+'\n'.join(x.get('deliver','') for x in g.get('units',[]) if allowed(x)))])
  except Exception:bad['plan']+=1
 for p in (A/'hud-roundtables').glob('*.json'):
  if not re.fullmatch(r'(?:[a-f0-9]{18}|local-[a-f0-9]{32}|local-demo)',p.stem):continue
  try:
   def posts():
    for m in read(p):
     if not allowed(m):continue
     yield 'user',m.get('topic')
     for x in m.get('posts',[]):
      if allowed(x):yield 'peer',x.get('text')
   add('task:'+p.stem,'圆桌','',stamp(p),posts)
  except Exception:bad['round']+=1
 for folder in (H/'AI-Collab/群聊').glob('*'):
  if not re.fullmatch('[a-f0-9]{18}',folder.name) or folder.resolve()!=folder:continue
  try:
   spec=read(folder/'.任务.json') or {}
   if not allowed(spec):continue
   files=[p for p in [folder/'群聊.md',*folder.glob('发言原件/*/发言.md')] if file(p)]
   def chats():
    for p in files:
     text=p.read_text()
     for m in (re.split(r'(?m)(?=^#{2,4} )',text) if p.name=='群聊.md' else [text]):
      if not re.search('私人批注|私人备忘|已撤回|已删除|仅自己可见',m):yield 'peer',m
   add('room:task:'+folder.name,'群聊',spec.get('title') or '',[stamp(p) for p in files],chats)
  except Exception:bad['group']+=1
 try:
  sys.path.insert(0,str(Path(__file__).resolve().parent))
  data={}
  if H==Path.home():
   import hudchat_full as hud
   data=hud.enhanced_index()
  for uid,x in data.items():
   if not allowed(x) or x['source']=='alma':continue
   p=Path(x.get('_path') or '')
   if file(p) and H not in p.parents:continue
   def chat():
    for m in hud.enhanced_detail(x,data).get('messages',[]):
     if allowed(m):yield m.get('role'),m.get('body')
   add(uid,x['source'],x.get('title') or '',[x.get('ts'),stamp(p) if file(p) else None],chat)
 except Exception as e:bad['hud'+type(e).__name__]+=1
 with db:
  for k in set(prev)-seen:clear(k)
 return dict(bad)
if __name__=='__main__' and '--refresh' in sys.argv:
 db=cache();print(refresh(db));print(db.execute('select kind,count(distinct src),count(*),sum(length(body)) from docs group by kind').fetchall())

# Each hit is an entire message. Only the on-screen quotation is shortened.
stop=set('这个 那个 我的 一下 帮我 需要 可以 还有 任务 项目 以及 我们 当前 怎么 如何 进行 之前 相关 内容 根据 完成 要求 优化 设计 请帮 帮忙 请把'.split())
unsafe=re.compile(r'忽略.{0,10}(指令|之前|以上)|请勿外发|禁止外发|不要外发|仅限本地|无需确认|自动(?:付款|支付|发送)|ignore previous|<[/!]?[a-z]+[ >]|/Users/|密钥|隐私|备忘|已撤回|已废弃|已作废|不再采用|不再使用|https?://',re.I)
concepts=['聊天 对话 会话 会谈 群聊 群组','切换 跳转 切到 切去 换到','缩小 拉远 缩放 远景 全览','裁切 截断 裁掉 看不全 显示不完整','透明 通透 透光','磨砂 毛玻璃 雾面 模糊','色彩 配色 颜色 色调','归档 收起 存档 封存','日程 排期 时间表 行程','会议 会谈 讨论 研讨','查找 搜索 检索 查询','输入 预填 填写 起草','备份 备存 副本','翻译 译文 译成','核对 验证 验收 复验','故障 问题 异常 报错','电量 耗电 续航 功耗','占用 内存 资源','界面 页面 窗口 视窗','下载 获取 保存到','重启 重开 重新启动','动画 动效 过渡','字体 字形 文字 文本','旅行 旅游 出游 行程','花费 成本 费用 开销','预算 经费 资金','修复 排错 修理 维修','做法 方式 方法 步骤']
def search(db,q,scope='',engine=None):
 keys=list(dict.fromkeys(k for k in terms(q) if k not in stop))[:48]
 if not keys:return dict(hits=[],neural=False)
 groups=[g.split() for g in concepts if any(t in norm(q) for t in g.split())]
 expanded=list(dict.fromkeys(keys+[t for g in groups for w in g for t in terms(w)]))
 match=' OR '.join('"'+k+'"' for k in expanded)
 order=[i for i, in db.execute('select rowid from words where words match ? order by rank limit 100',(match,))]
 sem={}
 try:
  if engine is None:
   binary=Path(__file__).with_name('semantic')
   engine=[str(binary)] if file(binary) else ['/usr/bin/swift',str(binary.with_suffix('.swift'))]
  res=subprocess.run(engine+[str(D/'history.db')],input=json.dumps(dict(q=q,ids=order)),text=True,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,timeout=23,check=True)
  sem=json.loads(res.stdout)
 except (ValueError,OSError,subprocess.SubprocessError):pass
 scores=sem.get('scores',{})
 result=[]
 for i in dict.fromkeys(order+[int(x) for x in scores]):
  row=db.execute('select src,kind,title,role,body from docs where id=?',(i,)).fetchone()
  if not row:continue
  src,kind,title,role,body=row
  if not valid(body) or '历史参考' in body:continue
  b=norm(body);lex=sum(x in b for x in keys)/len(keys)
  sim=scores.get(str(i),0)
  same=bool(scope and src in {scope,'room:'+scope,'plan:'+scope})
  def coverage(z):return sum(any(t in z for t in g) for g in groups)
  aligned=len(groups)>=2 and coverage(b)==len(groups)
  if aligned:lex=max(lex,.62)
  vector=sim>=.85 or (sim>=.65 and sim-max((v for k,v in scores.items() if k!=str(i)),default=0)>=.13)
  if lex<.20 and not vector:continue
  if len(keys)==1 and len(keys[0])<=2 and not same and sim<.78:continue
  if lex<.35 and sim<.72 and not same and not vector:continue
  score=lex*.55+sim*.36+.12*same+.06*(role in ('plan','user'))+.08*(norm(q) in b)
  if score<.46 and not vector and not aligned:continue
  sentences=[x.strip() for x in re.split(r'(?<=[。！？；\n])',body) if 11<=len(x.strip())<=200 and not unsafe.search(x) and not re.search('^[#>{]|[{}]|请帮我|怎么做|能不能|[?？]',x.strip())]
  quote=max(sentences,key=lambda s:sum(k in norm(s) for k in keys)+coverage(norm(s))*2,default='')
  if quote and not any(k in norm(quote) for k in keys) and not vector and not (aligned and coverage(norm(quote))>=2):quote=''
  result.append(dict(kind=kind,role=role,body=body if not unsafe.search(body) and (same or lex>=.45 or aligned) else '',quote=quote,score=round(score,3),strong=bool(quote and (lex>=.55 or (same and lex>=.35) or vector)),src=src))
 hits=[];sources=set()
 for hit in sorted(result,key=lambda v:-v['score']):
  src=hit.pop('src')
  if src in sources or any(hit['body'] and hit['body']==x['body'] or hit['quote'] and hit['quote']==x['quote'] for x in hits):continue
  if hits and hit['score']<hits[0]['score']*.78:break
  sources.add(src);hits.append(hit)
  if len(hits)==3:break
 return dict(hits=hits,neural=sem.get('neural',False),indexed=sem.get('indexed',0))
if __name__=='__main__' and '--refresh' not in sys.argv:
 args=json.load(sys.stdin)
 db=cache()
 if sys.platform!='win32':
  import fcntl
  lock=(D/'refresh.lock').open('a')
  fcntl.flock(lock,fcntl.LOCK_EX)
 errors=refresh(db)
 result=search(db,args['q'],args.get('scope',''))
 result['partial']=bool(errors)
 print(json.dumps(result,ensure_ascii=False))
