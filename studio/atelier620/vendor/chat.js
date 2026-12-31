'use strict'
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s))
const call=(op,key='')=>window.webkit.messageHandlers.hud.postMessage({op,key})
const put=(p,tag,cl='',s='')=>{let el=document.createElement(tag);el.className=cl;el.textContent=s;p.append(el);return el}
const icon=(p,name)=>p.innerHTML=ic[name]||''
const btn=(p,i,t,fn)=>{let b=put(p,'button');b.title=t;b.setAttribute('aria-label',t);icon(b,i);b.onclick=fn;return b}
const names={codex:'Codex',cursor:'Cursor',antigravity:'Antigravity'}
const num=n=>Number(n||0).toLocaleString('en-US')
const compact=n=>n>999999?(n/1e6).toFixed(1)+'M':n>999?Math.round(n/1000)+'k':String(n||'—')
const brand=(m,s)=>/claude|opus|sonnet|fable/i.test(m)?'claude':/gemini|neon|carbon|helium|argon|hydrogen/i.test(m)?'gemini':/grok/i.test(m)?'grok':/gpt|astra/i.test(m)||/codex/i.test(m)||!m&&s==='codex'?'chatgpt':/cursor/i.test(m)||!m&&s==='cursor'?'cursor':!m&&s==='antigravity'?'antigravity':'generic'
function modelTone(m,s){
 if(/^deepseek/i.test(m))return 'deepseek'
 const flavor=String(m||'').match(/fable|opus|sonnet|carbon|neon|helium|hydrogen|argon|grok|astra|terra|sol\b/i)
 return flavor?flavor[0].toLowerCase():brand(m,s)
}
let appearances=Object.create(null)
function applyLooks(d){
 if(!d.appearances)return
 appearances=Object.assign(Object.create(null),d.appearances)
 delete $('#models').dataset.shape
}
function avatar(p,kind,name=''){
 const box=put(p,'span','avatar'),v=appearances[String(name).toLowerCase()]
 box.title=readable(name)
 if(v){
   if(!p.classList.contains('members')){
   p.style.setProperty('--custom-light',v.light);p.style.setProperty('--custom-dark',v.dark)
   p.classList.add('custom-look')}
 }else if(kind==='generic'){box.textContent='◇';return}
 let img=put(box,'img');img.src=v?.icon||'icons/'+kind+'.png';img.alt=name||kind
}
function date(t,day=false){
 if(!t)return ''
 let d=new Date(t),a=new Date(),y=new Date();y.setDate(a.getDate()-1)
 if(day)return d.toDateString()===a.toDateString()?'今天':d.toDateString()===y.toDateString()?'昨天':d.toLocaleDateString('zh-CN',{month:'long',day:'numeric',year:d.getFullYear()===a.getFullYear()?undefined:'numeric'})
 return d.toTimeString().slice(0,5)
}
let rows=[],current,data,docs=[],mode='dialog',hits=[],idx=0,request=0
const localName=(s,m)=>names[s]||s||'助手'
let expanded=new Set(),opened=new Set(),refreshView=null
let teamOnly=false,team=[],focusModel='',origin=null,positions={},preferred='dialog'
const readable=m=>String(m||'').replace(/^unknown$/i,'型号待核实')
 .replace(/^gemini-\d+-(neon|carbon|helium|argon|hydrogen)/i,(_,n)=>'Gemini '+n[0].toUpperCase()+n.slice(1))
 .replace(/^claude-(opus|sonnet|fable)-(\d+)-(\d+)/i,(_,n,a,b)=>'Claude '+n[0].toUpperCase()+n.slice(1)+' '+a+'.'+b)
 .replace(/^gpt-/i,'GPT-').replace(/^grok-/i,'Grok ').replace(/-(high|medium|low|xhigh)$/i,(_,n)=>' '+n[0].toUpperCase()+n.slice(1))
const shortName=(m,s)=>readable(m).replace(/^Claude |^Gemini /,'').replace(/ (?:300K |1M )?(?:High|Low|Medium|Xhigh)$/i,'')||names[s]||'其他'
const peerRow=m=>rows.find(r=>r.id===m.peer)
const speaker=m=>m.sharedNote?(m.feedbackTo==='Codex'?'GPT-6.3 Astra':m.feedbackTo):current?.group&&(m.role==='user'||m.progress)?'':m.dispatch?m.to:(m.role==='user'?peerRow(m)?.model:m.model)
function goMode(next){
 if(current?.group&&next==='team'&&!team.length)next='dialog'
 if(!$('#meter').hidden)panelState(false)
 if(!data)return
 fillHistory(true)
 window.studio?.remember()
 positions[mode]=$('#scroll').scrollTop
 mode=next;render()
}
function openOrigin(m){
 const row=peerRow(m)
 if(!row||row===current)return
 origin={row:current,mode,focusModel,y:$('#scroll').scrollTop,expanded,opened}
 select(row,'dialog',true)
}
function filters(){
 let bar=$('#models')
 bar.hidden=mode!=='team'
 if(bar.hidden)return
 let models=[...new Set(team.map(speaker).filter(Boolean))]
 if(!models.includes(focusModel))focusModel=''
 const signature=JSON.stringify([current.id,models,team.length,team.map(x=>[speaker(x),x.kind])])
 if(bar.dataset.shape===signature){
   for(let b of bar.querySelectorAll('button')){
      if(b.classList.contains('first-jump'))continue
      b.classList.toggle('on',b.dataset.filter===focusModel)
      b.setAttribute('aria-pressed',String(b.dataset.filter===focusModel))
   }
   return
 }
 bar.dataset.shape=signature
 bar.replaceChildren()
 for(let m of ['',...models]){
  let b=put(bar,'button',focusModel===m?'on':'');b.title=m||'全部协作消息';b.setAttribute('aria-pressed',String(focusModel===m))
  b.dataset.filter=m;if(m)b.dataset.voice=modelTone(m,'')
  if(m&&m!=='你'){
    b.classList.add('av-'+brand(m,''))
    if(/carbon/i.test(m))b.classList.add('carbon')
    if(/fable|sonnet/i.test(m))b.classList.add('fable')
    avatar(b,brand(m,''),m)
  }
  put(b,'span','',m?shortName(m):'全部')
  put(b,'small','',String(m?team.filter(v=>speaker(v)===m&&(!current.group||['draft','verified','adopted','decision'].includes(v.kind))).length:current.group?current.replies:team.length))
  b.onclick=()=>{focusModel=m;positions.team=0;render()}
  if(!m&&current?.group&&team.some(v=>!v.dispatch&&!v.privateNote&&v.model&&['verified','adopted','draft','decision'].includes(v.kind))){
    const jump=put(bar,'button','first-jump')
    put(jump,'span','','首轮')
    jump.title='展开第一位回稿人的首轮回答。交接栏可逐人查看。'
    jump.onclick=()=>window.roomTools.first()
    const whale=team.find(v=>v.event&&!v.dispatch&&!v.privateNote&&v.model&&/^DeepSeek /i.test(v.model)&&['draft','verified','adopted','decision'].includes(v.kind))
    if(whale){
      const ds=put(bar,'button','first-jump')
      ds.title='DeepSeek 首轮回答'
      avatar(ds,brand(whale.model,''),whale.model)
      put(ds,'span','','首稿')
      ds.onclick=()=>window.roomTools.locate(whale.event)
    }
  }
 }
}
function changeCollection(only){
 teamOnly=only
 $('#teams').classList.toggle('on',only)
 $('#allSessions').classList.toggle('on',!only)
 list()
 const on=$('.row.on')
 if(on&&only&&data&&team.length)goMode('team')
 else if(on&&!only&&data)goMode('dialog')
 else $('.row')?.click()
}
function list(){
 let box=$('#threads');box.replaceChildren()
 let q=$('#filter').value.toLowerCase().trim(),n=0,last=''
 for(const s of rows){
  if(teamOnly&&!s.collab)continue
  if($('#vendor').value&&$('#vendor').value.toLowerCase()!==s.source)continue
  const old=s.ts>0&&s.ts<=Date.now()-604800000
  if($('#scope').value==='archive'?!s.archived&&!old:s.archived||old&&!q)continue
  if($('#scope').value==='7'&&s.ts<Date.now()-604800000)continue
  if(q&&![s.title,s.model,readable(s.model),s.id,s.project,names[s.source],...(s.peers||[]),s.source==='cursor'?'coser grok build':''].join(' ').toLowerCase().includes(q))continue
  let day=date(s.ts,true)
  if(last!==day){put(box,'div','day',day);last=day}
  let b=put(box,'button','row'+(current?.id===s.id?' on':''));b.dataset.id=s.id;b.dataset.tool=s.source;b.dataset.voice=modelTone(s.model,s.source);b.title=names[s.source]+' · '+s.title+'\n'+s.model+' · '+s.project
  avatar(b,brand(s.model,s.source),s.model);let title=put(b,'div','summary'),r=put(title,'div','name')
  put(r,'b','',s.title);if(s.collab){let a=put(r,'i','team-mark');icon(a,'MessagesSquare');a.title='有协作记录'}put(r,'time','',date(s.ts))
  put(title,'div','sub',names[s.source]+'  ·  '+readable(s.model)+'  ·  '+compact(s.total))
  if(teamOnly&&s.peers?.length){
    let tags=put(title,'div','participants')
    const participants=[...new Set(s.peers.map(x=>shortName(x)))]
    tags.textContent=participants.join(' · ')
    tags.title=s.peers.join(' / ')
  }
  b.onclick=()=>select(s,teamOnly?'team':'dialog');n++
 }
 if(!n)put(box,'div','empty','没有匹配的会话')
 $('#count').textContent=n+' 个会话　·　本机只读'
}
function select(s,next='dialog',linked=false){
 document.body.dataset.tool=s.source
 window.studio?.remember()
 cancelHistory()
 if(!linked)origin=null
 $('#back').hidden=!origin
 $('#collapse').hidden=!!origin
 preferred=next;focusModel='';team=[];positions={};expanded=new Set();opened=new Set()
 $('#team').hidden=true;$('#models').hidden=true
 clearTimeout(request);hits=[];idx=-1;$('#hits').textContent='' 
 current=s;data=null;docs=[];$('#heading').replaceChildren()
 put($('#heading'),'b','',s.title).title=s.title
 let sub=put($('#heading'),'div','sub',names[s.source]+'  ·  '+readable(s.model))
 put(sub,'span','',compact(s.total)+' Token');sub.title=s.project+' · '+s.id
 all('.row').forEach(b=>b.classList.toggle('on',b.dataset.id===s.id))
 metricPeers=[];skipRead=false
 let badge=$('#usage span')||put($('#usage'),'span')
 badge.textContent=compact(s.total)
 drawDashboard()
 if(window.studio)window.studio.loading(s);else{$('#body').replaceChildren();put($('#body'),'div','empty','正在读取本地消息…')}
 $('#searchbar').hidden=true;$('#q').value='';$('#documents').textContent='文件'
 call('load',s.id)
}
function file(p,path,ref){
 let name=path.split('/').pop(),ext=name.includes('.')?name.split('.').pop().toLowerCase():''
 let f=put(p,'div','file '+(ext==='pdf'?'pdf':''));f.title=path
 icon(put(f,'i'),/^(png|jpg|jpeg|webp|heic)$/.test(ext)?'FileImage':ext==='zip'?'FileArchive':ext==='html'?'FileCode2':'FileText')
 let desc=put(f,'div');put(desc,'b','',name);put(desc,'small','',(ext.toUpperCase()||'目录')+'  ·  '+path.split('/').slice(-2,-1)[0])
 if(current?.group&&window.roomTools?.canRead(path))btn(f,'FileText','在群聊中阅读',()=>window.roomTools.showFile(path))
 if(/^(pdf|jpg|jpeg|heic|png|md|mov|mp4|webp|txt|rtf)$/.test(ext))btn(f,'SquareArrowOutUpRight','打开文件',()=>call('open',path))
 if(ref)btn(f,'MessageCircleMore','回到引用这份文件的消息',()=>{
   focusModel=''
   if(current?.group&&ref.event){window.roomTools.locate(ref.event);return}
   goMode(data.related?.includes(ref)?'team':'dialog')
   const article=all('.msg').find(el=>el.message===ref)
   if(article){article.scrollIntoView({block:'center'});article.classList.add('located')}
 })
 btn(f,'FolderOpen' ,'在访达中显示',()=>call('reveal',path))
}
function rich(el,raw){
 const allowed='P DIV BR EM STRONG B I S DEL HR BLOCKQUOTE H1 H2 H3 H4 H5 H6 UL OL LI CODE PRE TABLE THEAD TBODY TR TH TD'.split(' ')
 const clean=(parent,n)=>{
  if(n.nodeType===3){parent.append(document.createTextNode(n.textContent));return}
  if(n.nodeType!==1)return
  if(n.tagName==='IMG'){parent.append(document.createTextNode(n.getAttribute('alt')||'图片'));return}
  let dest=allowed.includes(n.tagName)?put(parent,n.tagName.toLowerCase()):parent
  if(n.tagName==='CODE')dest.dataset.lang=(n.className.match(/^language-([a-zA-Z0-9_+#.-]{1,24})$/)||[])[1]||''
  if(n.tagName==='A'){
    let href=n.getAttribute('href')||''
    if(/^https?:\/\//i.test(href)){
      dest=put(parent,'a');dest.dataset.link=href
    }else if(/^(file:|\/Users\/|~\/)/.test(href))dest=put(parent,'span','local-ref')
  }
  if(n.tagName==='OL'&&Number.isInteger(n.start)&&n.start>1&&n.start<100000)dest.start=n.start
  for(const child of n.childNodes)clean(dest,child)
 }
 let val=raw.replace(/:codex-file-citation\{path="([^"]+)"[^}]*\}/g,(_,p)=>p.split('/').pop()).replace(/^【(.{2,100})】\s*$/gm,'#### $1').replace(/^\s*={8,}\s*$/gm,'')
 try{
  let tmp=document.createElement('template')
  tmp.innerHTML=marked.parse(val,{breaks:true,gfm:true,renderer:Object.assign(new marked.Renderer(),{html({text}){return (text||'').replaceAll('&','&amp;').replaceAll('<','&lt;')}})})
  for(let c of tmp.content.childNodes)clean(el,c)
  proseExtras(el)
 }catch{el.innerText=raw}
}
function bubble(p,m){
 const saved=!current?.group&&window.studio?.reuse?.get(m.uiKey)
 if(saved&&saved.message.body===m.body&&saved.message.model===m.model&&saved.message.files.join('\n')===m.files.join('\n')){
    saved.message=m;p.append(saved);return
 }
 let kind=brand(m.model,m.who),msg=put(p,'article','msg '+m.role+' av-'+kind);if(/fable|sonnet/i.test(m.model))msg.classList.add('fable');if(/carbon/i.test(m.model))msg.classList.add('carbon');if(/helium/i.test(m.model))msg.classList.add('helium')
 msg.message=m
 if(m.sharedNote)msg.classList.add('shared-comment')
 msg.dataset.voice=modelTone(m.model,m.who)
 if(m.role!=='user')msg.dataset.tool=m.who
 if(m.role!=='user')avatar(msg,kind,m.model)
 if(m.dispatch)msg.classList.add('dispatch')
 let part=put(msg,'div','part'),meta=put(part,'div','meta')
 if(window.studio&&m.role!=='user')avatar(meta,kind,m.model)
 const source=localName(m.who,m.model)
 let speakerName=put(meta,'b',m.model?'mod':'',m.model?readable(m.model):source)
 if(m.sharedNote){speakerName.textContent='我的批注 → '+shortName(m.feedbackTo);speakerName.title=m.feedbackTo}
 else if(m.model){speakerName.title=m.model;put(meta,'span','host',source)}
 if(m.event)msg.dataset.event=m.event
 if(current.group)window.hudWorkspace?.buttons(meta,m)
 if(current.group&&window.roomTools){
   if(m.mid) {
     msg.dataset.ref=m.sharedID||m.mid
     if(m.kind)msg.dataset.kind=m.kind
     if(m.historical)put(meta,'span','turn-state','历史')
     if(m.kindText||m.privateNote)put(meta,'span','turn-state',m.privateNote?'仅本机':m.kindText+(m.manual?' · 手标':''))
     const act=put(meta,'button','note-action',m.sharedNote?'状态':m.privateNote?'管理':'引用')
     act.title=m.privateNote?'管理本机批注':'引用回复或更正状态';act.onclick=()=>window.roomTools.reference(m)
   }
   const parent=m.quoted||m.reply
   if(parent){
     const ask=team.find(x=>x.event===parent)
     if(ask){
       const text=ask.body.replace(/^【[^】]+】/,'').replaceAll('**','').replace(/\s+/g,' ').slice(0,68)
       const quote=put(part,'button','reply-ref',(m.corrects?'更正 ':m.recovered?'正文对应回执 · ':'↩ ')+shortName(ask.model,ask.who)+' · '+text)
       quote.title='定位引用并展开';quote.onclick=()=>window.roomTools.locate(parent,m)
     }else put(part,'div','missing-ref','已引用 · 原消息未在本群')
   }
   if(m.basis)put(part,'div','turn-basis','依据版本 '+m.basis)
   const correction=team.find(x=>x.corrects&&x.quoted===m.event)
   if(correction)put(part,'button','reply-ref','此处有更正 · 查看新版 ↗').onclick=()=>window.roomTools.locate(correction.event,m)
 }
 if(m.reply&&mode==='team'&&!current.group&&team.some(t=>t.event===m.reply&&(!focusModel||speaker(t)===focusModel))){
   btn(meta,'MessageCircleMore','回看对应提问',()=>{
     let dest=all('.msg').find(e=>e.dataset.event===m.reply)
     if(dest){dest.scrollIntoView({block:'center'});dest.classList.add('located')}
   })
 }
 if(current.group&&m.dispatch){
   const flow=data.context?.history?.find(v=>v.event===m.event)
   if(flow?.version)msg.classList.add('handoff')
 }
 if(m.dispatch&&m.to)put(meta,'span','target','→ '+shortName(m.to)).title=m.to
 if(m.reference)put(meta,'span','target','关联归档')
 if(m.approx)meta.title='开始时间按回执耗时估算'
 if(m.peer&&m.peer!==current.id&&peerRow(m)&&(!current.group||m.role!=='user'))btn(meta,'SquareArrowOutUpRight','查看来源会话和用量',()=>openOrigin(m))
 if(m.ts)put(meta,'time','',(m.approx?'约 ':'')+date(m.ts)).title=new Date(m.ts).toLocaleString()
 let cp=btn(meta,'Copy','复制消息',()=>{call('copy',m.body);icon(cp,'Check');setTimeout(()=>icon(cp,'Copy'),1300)})
 let b=put(part,'div','bubble'),el=put(b,'div','prose')
 if(m.role==='user'||m.sharedNote){el.textContent=m.body}
 else if(window.studio&&m.body.length>4500&&!expanded.has(m.uiKey)){
   rich(el,m.body.slice(0,1800));el.pendingBody=m.body
 }else rich(el,m.body)
 const constrain=height=>{
 if(current.group&&(m.dispatch||m.kind==='ack'&&m.body.length>160)||height>560||m.body.length>2400||(m.dispatch&&height>(current.group?58:112))){
  el.classList.toggle('cut',!expanded.has(m.uiKey))
  let exp=put(b,'button','more')
  function sync(){
    let closed=el.classList.contains('cut')
    if(closed)expanded.delete(m.uiKey);else expanded.add(m.uiKey)
    exp.textContent=closed&&current.group&&m.kind==='ack'?'展开回执 ↓':closed?(current.group&&m.dispatch?(msg.classList.contains('handoff')?'查看交接内容 · ':'查看派单 · '):'展开全文 · ')+num(m.body.length)+' 字  ↓':'收起全文  ↑'
    exp.setAttribute('aria-expanded',String(!closed))
  }
  exp.onclick=()=>{if(el.pendingBody){el.replaceChildren();rich(el,el.pendingBody);delete el.pendingBody}el.classList.toggle('cut');sync();if(el.classList.contains('cut'))msg.scrollIntoView({block:'start'});updateBottom()}
  sync()
 }
 }
 // These branches are independent of height. Collapse before first layout.
 if(current.group&&(m.dispatch||m.kind==='ack'&&m.body.length>160)||m.body.length>2400)constrain(0)
 else if(window.studio?.measure)window.studio.measure.push([el,constrain]);else constrain(el.scrollHeight)
 if(current?.group&&window.roomTools){
   if(m.missingPacket)put(part,'div','turn-basis','历史交接附件未找到 · 可查看派单和原会话')
   if(m.dispatch||m.body.length>460||m.sourceText&&m.sourceText.trim()!==m.body.trim()){
     let line=put(part,'div','reading-links')
     const action=(label,text)=>{put(line,'button','',label).onclick=()=>roomTools.showText(label+' · '+shortName(m.model,m.who),text)}
     action(m.dispatch?'派单全文':m.kind==='ack'?'回执全文':m.kind==='blocked'?'受阻记录':'回稿全文',m.body)
     if(m.sourceText&&m.sourceText.trim()!==m.body.trim())action(m.historical?'存档全文':'原会话全文',m.sourceText)
   }
 }
 if((current?.group||window.studio)&&m.files.length>2){
   file(part,m.files[0]);put(part,'button','more attachments','查看本条全部 '+m.files.length+' 个文件').onclick=()=>{goMode('files');all('.file').find(x=>x.title===(data.context?.sameCopy?.[m.files[0]]||m.files[0]))?.scrollIntoView({block:'start'})}
 }else for(let path of m.files)file(part,path)
 if(current?.group)window.folioMessage?.(msg,m)
}
// Keep the original row builders, message identities and entry animation.
// On a fresh long room, draw the latest screen first and prepend history in order.
let historyJob=null
function cancelHistory(){
 const job=historyJob
 if(!job)return
 cancelAnimationFrame(job.raf);historyJob=null
 job.box.removeAttribute('aria-busy')
}
function measureBubbles(){
 const batch=window.studio?.measure
 if(!batch)return
 window.studio.measure=null
 const heights=batch.map(([el])=>el.scrollHeight)
 batch.forEach(([,fn],i)=>fn(heights[i]))
}
function fillHistory(allNow=false){
 const job=historyJob
 if(!job)return
 if(job.room!==current||job.data!==data||job.mode!==mode||job.box!==$('#body')){cancelHistory();return}
 const {box,sc,queue}=job
 cancelAnimationFrame(job.raf)
 if(!allNow&&window.hudWorkspace&&sc.scrollTop>Math.max(420,sc.clientHeight*1.4)){
   box.removeAttribute('aria-busy');return
 }
 if(!allNow&&(document.hidden||window.hudHistoryPaused||document.body.matches('.locked,.protected')))return
 const batch=document.createDocumentFragment()
 const top=sc.scrollTop,prev=sc.scrollHeight
 const start=performance.now()
 window.studio.measure=[]
 let n=0
 while(queue.length){
   const item=queue.pop()
   if(item.nodeType)batch.prepend(item)
   else{
     const part=document.createDocumentFragment()
     bubble(part,item.message);batch.prepend(part);n++
   }
   if(!allNow&&(n>=16||performance.now()-start>5))break
 }
 box.prepend(batch)
 measureBubbles()
 sc.scrollTop=top+sc.scrollHeight-prev
 if(!queue.length){cancelHistory();updateBottom();return}
 job.raf=requestAnimationFrame(()=>fillHistory())
}
function resumeHistory(){
 if(!historyJob)return
 cancelAnimationFrame(historyJob.raf)
 historyJob.raf=requestAnimationFrame(()=>fillHistory())
}
$('#scroll').addEventListener('scroll',()=>{
 if(historyJob&&$('#scroll').scrollTop<Math.max(420,$('#scroll').clientHeight*1.4))resumeHistory()
},{passive:true})
document.addEventListener('visibilitychange',resumeHistory)
window.addEventListener('hud-history-resume',resumeHistory)
function render(keep=false){
 cancelHistory()
 if(!data)return
 let box=$('#body'),scroll=$('#scroll'),y=scroll.scrollTop
 if(window.studio)window.studio.measure=[]
 filters();box.replaceChildren();$('#team').classList.toggle('on',mode==='team'||(!!current?.group&&mode==='dialog'&&!team.length));$('#dialog').classList.toggle('on',mode==='dialog'&&!current?.group);$('#documents').classList.toggle('on',mode==='files')
 if(mode==='files'){
   put(box,'div','day','会话中的本地文件 · '+docs.length)
   let f=put(box,'div','allfiles');for(let path of docs)file(f,path,[...data.messages,...(data.related||[])].find(m=>!m.progress&&m.files.includes(path)))
   if(!docs.length)put(f,'div','empty','没有可定位的本地文件')
 }else{
 const liveBox=box
 let pending=[],tools=0,day='',tags={},owner='',stepNo=0;function stats(m){tools+=m.calls;for(let [k,v] of Object.entries(m.summary||{}))tags[k]=(tags[k]||0)+v}
 function process(){
  if(!pending.length&&!tools)return
  let d=put(box,'details'),s=put(d,'summary');icon(put(s,'i'),'Clock3')
  let uid=mode+':'+focusModel+':'+stepNo++
  d.open=opened.has(uid);d.ontoggle=()=>{if(d.open)opened.add(uid);else opened.delete(uid)}
  if(owner)put(s,'b','actor',shortName(owner))
  put(s,'span','','处理过程'+(pending.length?' · '+pending.length+' 条进度':'')+(tools?' · '+tools+' 次工具调用':''));icon(put(s,'i'),'ChevronRight')
  for(let m of pending)put(d,'div','step',date(m.ts)+'   '+(m.dispatch?'发给 '+shortName(m.to)+' · ':'')+m.body)
  if(tools)put(d,'div','step',Object.entries(tags).map(([k,v])=>k+' × '+v).join('　  ')||'共 '+tools+' 次工具调用')
  pending=[];tools=0;tags={};owner=''
 }
 let visible=mode==='team'?team.filter(m=>!focusModel||speaker(m)===focusModel||current.group&&m.role==='user'&&focusModel!=='你'):data.messages
 if(current?.group&&mode==='team'&&window.roomTools){window.roomTools.bar(box);visible=visible.filter(window.roomTools.visible)}
 const progressive=visible.length>100&&current?.group&&mode!=='files'&&!keep&&!jumpTo&&positions[mode]==null&&
   (window.hudRestoreTail||window.studio?.freshView?.())&&$('#searchbar').hidden&&!focusModel&&!expanded.size
 const queue=[]
 let tail=0
 if(progressive){
   let left=window.hudRestoreTail?48:18
   for(let i=visible.length-1;i>=0;i--){
     if(!(mode==='dialog'&&visible[i].dispatch&&current.source==='codex')&&!visible[i].progress&&!visible[i].registration&&!--left){tail=i;break}
   }
   if(tail)box=document.createDocumentFragment()
 }
 let pos=0
 for(let m of visible){
   if(tail&&pos++===tail){
     while(box.firstChild)queue.push(box.removeChild(box.firstChild))
     box=liveBox
   }
   let dt=date(m.ts,true)||date(current.ts,true)
   if(day!==dt){process();day=dt;put(box,'div','date',dt)}
   if(m.registration){process();put(box,'div','goal-line',m.body);continue}
   let isStep=m.progress||mode==='dialog'&&m.dispatch&&current.source==='codex'
   let author=isStep&&m.model?m.model:current.model
   if(owner&&owner!==author)process()
   owner=author
   stats(m)
   if(isStep){pending.push(m);if(m.files.length){process();for(let path of m.files)file(box,path)}continue}
   process()
   if(box===liveBox)bubble(box,m)
   else{
     while(box.firstChild)queue.push(box.removeChild(box.firstChild))
     queue.push({message:m})
   }
 }
 if(mode==='dialog'){owner=owner||current.model;stats(data)}process()
 if(queue.length){
   box.setAttribute('aria-busy','true')
   historyJob={box,sc:scroll,queue,room:current,data,mode,raf:0}
   historyJob.raf=requestAnimationFrame(()=>{if(historyJob)resumeHistory()})
 }
 if(!visible.length)put(box,'div','empty',current?.group?'当前筛选下没有回稿。':'仅有用量记录，尚未找到可显示的对话。')
 }
 measureBubbles()
 if(window.studio&&!keep&&positions[mode]==null&&mode!=='files')window.studio.latest()
 else if(keep||positions[mode]!=null)scroll.scrollTop=keep?y:positions[mode]
 else if(mode==='dialog'&&current.source==='codex'&&box.offsetHeight>scroll.clientHeight*2){
   const latest=all('.msg.user').at(-1)
   scroll.scrollTop=latest?Math.max(0,latest.offsetTop-box.offsetTop-20):scroll.scrollHeight
 }else scroll.scrollTop=0
 window.studio?.reposition(keep)
 if(!$('#searchbar').hidden&&$('#q').value)search()
 updateBottom()
}
let jumpTo=null
function focusReply(id,at){
 panelState(false)
 $('#filter').value='';$('#scope').value='all';$('#vendor').value=''
 teamOnly=false;$('#allSessions').classList.add('on');$('#teams').classList.remove('on')
 refreshView=null
 jumpTo={id,ts:Number(at)}
}
function receive(key,d,audit){
 if(key!=='list'&&key!==current?.id)return
 if(d.error){if(window.studio)window.studio.ready();$('#body').textContent=d.error;if(audit)call('test','ERR '+d.code);return}
 if(key==='list'){
  periodData=d.periods||null;rows=d.rows;list()
  let first=rows.find(r=>r.id===jumpTo?.id&&!r.archived)||rows.find(r=>r.id===current?.id)||rows.find(r=>!r.archived)
  if(first){
    const view=refreshView;refreshView=null
    select(first,view?.mode||(teamOnly?'team':'dialog'))
    if(view&&view.id===first.id){focusModel=view.focus;positions[view.mode]=view.y;opened=view.opened;expanded=view.expanded}
  }else if(audit)call('test','empty')
  return
 }
 if(current?.id!==key)return
 applyLooks(d);data=d
 let full=[...d.messages,...(d.related||[])]
 const occur=new Map()
 full.forEach((m,i)=>{
   if(!current?.group||!window.hudWorkspace||m.event){m.uiKey=m.event||[m.ts,m.role,m.peer,i].join('/');return}
   const k=[m.origin||m.peer||'',m.ts,m.role].join('/'),ordinal=occur.get(k)||0
   occur.set(k,ordinal+1);m.uiKey=k+'/'+ordinal
 })
 team=full.filter(m=>m.linked||m.role==='peer').sort((a,b)=>a.ts-b.ts)
 if(team.length){
   const peers=new Set(current.peers||[])
   for(const m of team){
     const row=peerRow(m)
     if(row&&row!==current&&row.model)peers.add(row.model)
   }
   if(!current.collab||peers.size!==(current.peers||[]).length){
     current.collab=true;current.peers=[...peers];list()
   }
   const linked=[...new Set(team.map(m=>m.peer))].filter(k=>k&&k!==current.id).map(k=>rows.find(r=>r.id===k)).filter(Boolean)
   metricPeers=linked
 }
 $('#team').hidden=!team.length;$('#team').textContent='协作 '+team.length
 docs=[...new Set([...(d.context?.materials||[]).map(x=>x.path),...full.flatMap(m=>m.files).map(path=>d.context?.sameCopy?.[path]||path)])]
 $('#documents').textContent='文件 '+docs.length;mode=preferred==='team'&&!team.length?'dialog':preferred;render();drawDashboard()
 if(jumpTo){
   const {id,ts}=jumpTo;jumpTo=null
   if(id===key){
      const node=all('.msg').find(el=>el.message.role!=='user'&&el.message.ts===ts) || all('.msg:not(.user)').at(-1)
      if(node){
       node.querySelector('.more[aria-expanded="false"]')?.click()
       node.classList.add('located')
       node.scrollIntoView({block:'start'})
       $('.row.on')?.scrollIntoView({block:'nearest'})
       updateBottom()
      }
   }
 }
 if(window.studio)window.studio.ready()
 if(audit){
 const tests=['01a2a27d','cursor:40d93a0e','cursor:1ed5df73','antigravity:b43a7eeb']
 if(!window.done)window.done=[]
 window.done.push([key,all('.msg').length,docs.length])
 let next=rows.find(x=>tests.some(t=>x.id.startsWith(t))&&!window.done.some(y=>y[0]===x.id))
 if(next)select(next)
 else call('test',(window.done.filter(x=>tests.some(t=>x[0].startsWith(t))&&x[1]>=2).length===4?'OK':'CHECK')+' '+rows.length+' / '+window.done.map(x=>x.slice(1).join(':')).join(','))
 }
}
function search(){
 if(data?.tailOnly&&$('#q').value.trim()){window.hudFullHistory().then(ok=>{if(ok)search()});return}
 if(!data)return
 if($('#q').value.trim())fillHistory(true)
 for(const m of all('mark'))m.replaceWith(document.createTextNode(m.textContent))
 let needle=$('#q').value.trim().toLowerCase();hits=[];idx=-1
 if(needle){
 for(let p of all('.prose'))if(p.pendingBody&&p.pendingBody.toLowerCase().includes(needle)){p.replaceChildren();rich(p,p.pendingBody);delete p.pendingBody}
 for(let root of all('.prose,.step,.file b')){
   root.normalize()
   let w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),texts=[],t
   while(t=w.nextNode())texts.push(t)
   for(let n of texts){
    let pos
    while(n&&hits.length<1000&&(pos=n.data.toLowerCase().indexOf(needle))>=0&&pos+needle.length<=n.length){
      let piece=n.splitText(pos);n=piece.splitText(needle.length);let m=document.createElement('mark');piece.replaceWith(m);m.append(piece);hits.push(m)
    }
   }
 }}
 jump(1)
}
function jump(dir){
 if(!hits.length){$('#hits').textContent=$('#q').value?'没有结果':'';return}
 hits[idx]?.classList.remove('now');idx=(idx+dir+hits.length)%hits.length;let hit=hits[idx];hit.classList.add('now')
 let d=hit.closest('details');if(d)d.open=true
 let p=hit.closest('.cut');if(p)p.nextElementSibling.click()
 hit.scrollIntoView({block:'center'});$('#hits').textContent=(idx+1)+' / '+hits.length
}
function updateBottom(){let s=$('#scroll');$('#bottom').hidden=s.scrollHeight-s.scrollTop-s.clientHeight<120}
function theme(dark){document.body.classList.toggle('dark',dark);icon($('#theme'),dark?'Sun':'Moon')}
for(let e of all('[data-i]'))icon(e,e.dataset.i)
theme(matchMedia('(prefers-color-scheme:dark)').matches)
$('#theme').onclick=()=>theme(!document.body.classList.contains('dark'))
$('#bottom').onclick=()=>$('#scroll').scrollTop=$('#scroll').scrollHeight
$('#scroll').onscroll=updateBottom
$('#filter').oninput=$('#vendor').onchange=$('#scope').onchange=list
$('#collapse').onclick=()=>{document.body.classList.toggle('noside');updateBottom()}
$('#refresh').onclick=()=>{
 if(current)refreshView={id:current.id,mode,focus:focusModel,y:$('#scroll').scrollTop,opened,expanded}
 call('load','list')
}
$('#dialog').onclick=()=>goMode('dialog')
$('#team').onclick=()=>goMode('team')
$('#documents').onclick=()=>goMode('files')
$('#allSessions').onclick=()=>changeCollection(false)
$('#teams').onclick=()=>changeCollection(true)
$('#back').onclick=()=>{
 if(!origin)return
 const saved=origin
 select(saved.row,saved.mode)
 focusModel=saved.focusModel;positions[saved.mode]=saved.y;opened=saved.opened;expanded=saved.expanded
}
$('#usage').onclick=()=>panelState($('#meter').hidden)
$('#find').onclick=()=>{panelState(false);$('#searchbar').hidden=false;$('#q').focus()}
$('#q').oninput=()=>{clearTimeout(request);request=setTimeout(search,120)}
$('#cancel').onclick=()=>{clearTimeout(request);$('#searchbar').hidden=true;$('#q').value='';search()}
$('#prev').onclick=()=>jump(-1);$('#next').onclick=()=>jump(1)
window.onkeydown=e=>{
 if(e.key==='Escape'){if(!$('#meter').hidden)panelState(false);else $('#cancel').click()}
 if(e.key==='Enter'&&e.target===$('#q')){e.preventDefault();jump(e.shiftKey?-1:1)}
 if(!e.metaKey&&!e.ctrlKey)return
 if(['k','r','f'].includes(e.key))e.preventDefault()
 if(e.key==='k'){document.body.classList.remove('noside');$('#filter').focus()}
 if(e.key==='r')$('#refresh').click()
 if(e.key==='f')$('#find').click()
}
call('load','list')
