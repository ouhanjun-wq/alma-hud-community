'use strict'
;(()=>{
 const mini=document.body.classList.contains('mini'),root=document.body
 const nav=document.createElement('nav')
 nav.className='group-nav';nav.hidden=true
 nav.setAttribute('aria-label','AI 协作浏览方式')
 $('#collection').after(nav)
 const groupTab=put(nav,'button','','任务群聊'),sessionTab=put(nav,'button','','按会话')
 sessionTab.id='bySession';groupTab.id='byTask'
 const manage=btn($('header'),'ListFilter','群聊成员、来源与合并',()=>showManager())
 const hand=put($('header'),'button','','交接')
 hand.id='handover';hand.title='查看共享上下文和交接记录'
 hand.onclick=()=>{if(data?.task?.id===current?.id)showManager('context')}
 manage.id='taskMenu';manage.hidden=true
 const menu=put($('main'),'section','group-pop')
 menu.hidden=true
 let view=false,groups=[],manual={},loading=false,regroupBusy=false,desired='',resumeView=null,stamp=0,forced=false,returnGroup=null
 const none=(target,s)=>put(target,'div','empty',s)
 const uid=s=>s.id.slice(5)
 const resolve=s=>rows.find(r=>r.id===s)
 const count=()=>$('#count')
 const pending=()=>!!(!menu.hidden||!$('#searchbar').hidden||String(getSelection()).trim()||localBusy)
 let pendingDetail=null,lastRead='',watching=false,dirtyRoom='',dirtyList=false
 window.setMiniPower=s=>{
    root.classList.toggle('motion',!!s.motion);root.classList.toggle('glass',!!s.glass)
 }
 const pulse=b=>{
    if(!root.classList.contains('motion')||document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches||!b?.animate)return
    b.animate([{transform:'scale(.965)'},{transform:'scale(1.015)',offset:.62},{transform:'scale(1)'}],{duration:210,easing:'ease-out'})
 }
 document.addEventListener('click',e=>{
   const b=e.target.closest('#handover,#taskMenu,.group-nav button,#models button,.seat-cell,#sidebar')
   if(b)pulse(b)
 },true)
 const stateText=(s,fail=false)=>{
   let x=$('.live-glyph');if(!x)return
   x.textContent=s;x.title=s;x.classList.toggle('failure',fail)
   let label=$('#heading .sub .numbers')
   if(label)label.hidden=!!(s&&mini)
 }
 function failed(reason='',retained=false){
   const label=retained?'读取失败 · 保留上次成功 '+lastRead:'读取失败 · 点刷新重试'
   stateText(label,true)
   const glyph=$('.live-glyph')
   if(glyph&&reason){
     // Never surface adapter stderr, home paths, tokens or arbitrary error codes.
     const known=['python read timeout','python read busy; retry','分组已变动，请重新选择任务。',
       '本机房间读取未确认，请刷新重试。','本机房间读取未确认，请点击刷新重试。',
       '会话已变动，请刷新列表。','无法读取这份本机记录，请稍后刷新。']
     const text=String(reason);
     glyph.title=label+' · '+(known.includes(text)?text:'本机读取失败')
   }
   $('#count').textContent=retained?'读取失败 · 保留上次成功 · 请刷新':'读取失败 · 请刷新'
 }
 // Automatic room summaries count sessions; detail counts messages. Compare
 // the source count on both sides, while retaining the full message count for display.
 const indexCount=g=>g.autoGrouped&&g.boardStamp&&Array.isArray(g.sources)?g.sources.length:g.count
 const changedRoom=(a,b)=>a.boardStamp!==b.boardStamp||a.ts!==b.ts||indexCount(a)!==indexCount(b)||
    a.eventStamp!==b.eventStamp||a.sources.join()!==b.sources.join()
 const members=(p,g)=>{
   const stack=put(p,'span','members')
   for(const m of g.members)avatar(stack,brand(m,''),m)
   stack.title=g.members.map(readable).join(' · ')
 }
 // Only opaque references and explicit folder labels persist. Never store message text.
 const embedded=!!window.__HUDCHAT_SHIM__&&!mini
 const prefKey='hud.workspace.103'
 let prefs={folders:{},closed:[],flags:{},dates:false},decisions=false,route=null
 try{const v=JSON.parse(localStorage.getItem(prefKey));if(v?.folders&&v.flags&&Array.isArray(v.closed))prefs=v}catch{}
 function savePrefs(){try{localStorage.setItem(prefKey,JSON.stringify(prefs))}catch{count().textContent='存储不可用 · 本次有效'}}
 const folderName=g=>prefs.folders[g.id]||String(g.workspace||g.project||'').split(/[\\/]/).filter(Boolean).pop()||(g.local?'本地群聊':'未分项目')
 const flags=g=>prefs.flags[g.id]||[]
 const waiting=g=>Number(g.blocked||0)+Number(g.unconfirmed||0)+flags(g).length
 const pts=put(nav,'button','','待我确认')
 pts.id='hudPending';pts.hidden=!embedded
 pts.onclick=()=>{if(!view){enter();decisions=true;renderList();return}decisions=!decisions;renderList();$('#threads').scrollTop=0}
 function assignFolder(g){
   if(privateView())return
   menu.replaceChildren();menu.hidden=false
   const box=put(menu,'form','hud-folder-edit')
   put(box,'b','','移动到项目')
   const field=put(box,'input');field.maxLength=60;field.placeholder='输入新项目名或选择已有项目';field.value=folderName(g)
   const choose=put(box,'select');choose.setAttribute('aria-label','已有项目')
   put(choose,'option','','选择已有项目').value=''
   for(const title of new Set(groups.map(folderName)))put(choose,'option','',title).value=title
   choose.onchange=()=>{if(choose.value)field.value=choose.value}
   const row=put(box,'div','hud-folder-actions')
   const end=()=>{menu.hidden=true;menu.replaceChildren()}
   const reset=put(row,'button','','恢复自动');reset.type='button';reset.onclick=()=>{field.value='';box.requestSubmit()}
   const cancel=put(row,'button','','取消');cancel.type='button';cancel.onclick=end
   put(row,'button','note-action','保存项目').type='submit'
   box.onsubmit=e=>{
     e.preventDefault();if(privateView()||current?.id!==g.id)return end()
     const name=field.value.trim().slice(0,60)
     if(name)prefs.folders[g.id]=name;else delete prefs.folders[g.id]
     prefs.closed=prefs.closed.filter(x=>x!==folderName(g));prefs.dates=false;decisions=false
     savePrefs();end();renderList();showMeta(current)
   }
   field.focus();field.select()
 }
 function routeTo(id,event='',session='',kind=''){
   if(privateView())return
   const g=groups.find(x=>x.id===id||x.aliases?.includes(id.slice(5)))
   route={id:g?.id||id,event,session,kind}
   if(!g||!view){enter(id);return}
   if(current?.id!==g.id||!data)open(g);else follow()
 }
 function follow(){
   const r=route
   if(!r||current?.id!==r.id||privateView()||!data)return
   const full=data.messages.concat(data.related||[])
   const m=r.event?full.find(x=>x.uiKey===r.event||x.event===r.event):
     full.slice().reverse().find(x=>!x.progress&&(r.kind?x.kind===r.kind:r.session&&(x.origin===r.session||x.peer===r.session)))
   if(!m&&data.tailOnly){window.hudNeedTarget=true;window.hudFullHistory?.();return}
   route=null;window.hudNeedTarget=false
   if(!m){if(r.event||r.kind||r.session)count().textContent='原消息已变更 · 已打开所属群';return}
   onlyDrafts=false;focusModel=''
   const next=team.includes(m)?'team':'dialog'
   if(mode!==next||!all('.msg').some(x=>x.message===m)){
     mode=next;expanded.add(m.uiKey);render(true)
   }
   requestAnimationFrame(()=>{
     if(current?.id!==r.id||privateView())return
     const node=all('.msg').find(x=>x.message===m)
     if(node){node.scrollIntoView({block:'center'});node.classList.add('located');setTimeout(()=>node.classList.remove('located'),2500)}
   })
 }
 function openFlow(m){
   if(!current?.group||privateView()||m?.privateNote)return
   const available=data.messages.filter(x=>!x.privateNote&&!x.progress&&!x.registration)
   const ix=m?available.indexOf(m):available.length-1
   if(ix<0)return false
   const start=Math.max(0,Math.min(ix-5,available.length-12))
   const refs=available.slice(start,start+12).map(x=>({event:x.uiKey,session:x.origin||x.peer||'',author:x.model||x.who||'你',time:x.ts,kind:x.kindText||'消息',reply:x.quoted||x.reply||''}))
   window.parent.postMessage({type:'hud-message-flow',id:current.id,title:current.title,refs,event:available[ix].uiKey},location.origin)
   return true
 }
 if(embedded){
   window.hudSkipTail=()=>!!route||!!data||!!jumpTo||!!resumeView||positions[preferred]!=null||!!window.studio?.hasReadingPosition?.()
   window.hudWorkspace={lookup:key=>groups.find(g=>g.id===key),routeTo,openFlow,buttons(meta,m){
     if(m.privateNote||!m.uiKey||!current?.group)return
     const id=current.id,key=m.uiKey
     const mark=put(meta,'button','hud-pin')
     const refresh=()=>{const on=flags({id}).includes(key);mark.textContent=on?'已标记':'待确认';mark.title=on?'取消待我确认':'标为待我确认';mark.setAttribute('aria-pressed',String(on))}
     refresh()
     mark.onclick=()=>{
       if(privateView()||current?.id!==id)return
       const old=flags(current)
       prefs.flags[id]=old.includes(key)?old.filter(x=>x!==key):[...old,key]
       savePrefs();refresh();renderList()
     }
     put(meta,'button','hud-to-flow','思维流 ↗').onclick=()=>openFlow(m)
   }}
 }
 function projectHeader(box,query){
   const total=groups.reduce((n,g)=>n+waiting(g),0)
   groupTab.classList.toggle('chosen',!decisions);groupTab.setAttribute('aria-pressed',String(!decisions))
   pts.textContent='待我确认 '+total;pts.classList.toggle('chosen',decisions);pts.setAttribute('aria-pressed',String(decisions))
   const bar=put(box,'div','hud-directory')
   for(const [caption,value] of [['按项目',false],['按日期',true]]){
     const b=put(bar,'button',!decisions&&prefs.dates===value?'chosen':'',caption)
     b.onclick=()=>{prefs.dates=value;decisions=false;savePrefs();renderList()}
   }
   if(decisions){
     for(const g of groups){
       if(!waiting(g)||query&&!(g.title+' '+folderName(g)).toLowerCase().includes(query))continue
       const items=flags(g).map((event,i)=>({event,label:'手动标记 '+(i+1)}))
       if(g.blocked)items.push({kind:'blocked',label:'受阻 '+g.blocked})
       if(g.unconfirmed)items.push({kind:'unknown',label:'待核对 '+g.unconfirmed})
       for(const item of items){
         const line=put(box,'div','hud-decision')
         const b=put(line,'button')
         put(b,'small','',folderName(g)+' · '+item.label);put(b,'b','',g.title)
         b.onclick=()=>routeTo(g.id,item.event||'','',item.kind)
         if(item.event){const clear=put(line,'button','','✓');clear.title='移除手动标记';clear.onclick=()=>{
           prefs.flags[g.id]=flags(g).filter(x=>x!==item.event);savePrefs();renderList()
           if(current?.id===g.id)for(const n of all('.msg'))if(n.message.uiKey===item.event){const p=n.querySelector('.hud-pin');if(p){p.textContent='待确认';p.title='标为待我确认';p.setAttribute('aria-pressed','false')}}
         }}
       }
     }
     if(!box.querySelector('.hud-decision'))none(box,'暂无待确认事项')
     count().textContent=total+' 项 · 标记、受阻与待核对'
   }
 }
 function projectBox(box,folder,bins,query,g){
   if(!bins.has(folder)){
     const title=put(box,'button','hud-folder')
     const label=put(title,'b','',folder),badge=put(title,'span')
     label.title=folder
     const body=put(box,'div','hud-rooms')
     const fold=closed=>{body.hidden=closed;title.setAttribute('aria-expanded',String(!closed))}
     fold(!query&&prefs.closed.includes(folder))
     title.onclick=()=>{fold(!body.hidden);prefs.closed=prefs.closed.filter(x=>x!==folder);if(body.hidden)prefs.closed.push(folder);savePrefs()}
     bins.set(folder,{body,badge,n:0,total:0})
   }
   const item=bins.get(folder);item.total+=waiting(g);item.n++
   item.badge.textContent=item.total?item.total+' 待确认':String(item.n)
   item.badge.classList.toggle('has-pending',item.total>0)
   return item.body
 }

 function renderList(){
   let box=$('#threads'),y=box.scrollTop
   box.replaceChildren()
   const query=$('#filter').value.toLowerCase().trim()
   const bins=new Map(),projects=embedded&&!prefs.dates
   if(embedded){projectHeader(box,query);if(decisions)return}
   const index=new Map(rows.map(r=>[r.id,r]))
   let day='',n=0
   for(const g of groups){
     const past=g.ts>0&&g.ts<=Date.now()-604800000
     if($('#scope').value==='archive'?!past:past&&!query)continue
     const src=(query||$("#vendor").value)?g.sources.map(id=>index.get(id)).filter(Boolean):[]
     if(query&&![g.title,folderName(g),...g.subjects,...g.members,...g.sources,...src.map(x=>x.title+' '+x.source)].join(' ').toLowerCase().includes(query))continue
     if($('#vendor').value&&!src.some(x=>x.source===$('#vendor').value.toLowerCase()))continue
     if($('#scope').value==='7'&&Date.now()-g.ts>604800000)continue
     let d=date(g.ts,true)
     if(!projects&&day!==d){day=d;put(box,'div','day',d)}
     const row=put(projects?projectBox(box,folderName(g),bins,query,g):box,'button','row room'+((current?.id===g.id||origin?.row?.id===g.id)?' on':''))
     row.dataset.id=g.id;row.dataset.studioDate=String(g.ts||0);if(g.aliases?.length)row.dataset.aliases=g.aliases.map(id=>'task:'+id).join(' ');row.dataset.tool=g.source;row.classList.toggle('room-unread',unreadRooms.has(g.id))
     row.title=g.title+'\n'+g.members.map(readable).join(' · ')
     let col=put(row,'div','summary')
     const head=put(col,'div','name')
     put(head,'b','',g.title);put(head,'time','',date(g.ts))
     const foot=put(col,'div','group-info');members(foot,g)
     put(foot,'span','',(g.seats?(g.seats.length===5?'五方':g.seats.length===4?'四方':g.seats.length+' 方')+(g.historyMembers?.length?' · 历史 '+g.historyMembers.length:''):g.members.length+' 位')+' · '+statusCount(g))
     if(g.units.length>1)put(foot,'span','bound','合并')
     row.onpointerenter=()=>window.hudWarmRoom?.(g)
     row.onpointerleave=()=>window.hudStopWarm?.()
     row.onfocus=()=>window.hudWarmRoom?.(g)
     row.onblur=()=>window.hudStopWarm?.()
     row.onclick=()=>{route=null;window.hudNeedTarget=false;if(current?.id!==g.id||!data)open(g)}
     n++
   }
   if(!n)none(box,loading?'正在整理协作…':'没有匹配的任务')
   count().textContent=n+' 个任务群聊';box.scrollTop=y
 }
 function showMeta(g){
   $('#heading').replaceChildren()
   put($('#heading'),'b','',g.title).title=g.title
   let sub=put($('#heading'),'div','sub');put(sub,'span','numbers',statusCount(g))
   if(embedded&&window.openRound&&!privateView()){
     const invite=put(sub,'button','note-action','一起讨论')
     invite.id='round-open';invite.onclick=()=>window.openRound(g)
   }
   if(embedded){
     const b=put(sub,'button','note-action hud-project',folderName(g))
     b.title='移动到项目';b.setAttribute('aria-label','移动到项目');b.onclick=()=>assignFolder(g)
   }
   if(g.mission){
      const bar=put(sub,'button','note-action',g.mission.stage+' · '+g.mission.state)
      bar.title=g.seats.map(x=>x.name+' · '+x.duty+' · '+x.state).join('\n')
      bar.onclick=()=>{if(!privateView())window.openRound?.(g)}
   }
   if(g.seats){
      const c=put(sub,'span','live-glyph')
      c.setAttribute('role','status')
      c.title='上次读取成功 '+lastRead
      if(!data||data.task?.id!==g.id)stateText('正在读取…')
      else if(!mini)c.textContent=' · 已读取 '+lastRead
   }
   sub.title=g.members.map(readable).join(' · ')
   $('#team').textContent='群聊';$('#team').hidden=false
   $('#documents').textContent=g.files?'文件 '+g.files:'文件'
 }
 function open(g,next='team',back=false){
   desired=g.id;unreadRooms.delete(g.id)
   if(!back)returnGroup=null
   select(g,next)
   showMeta(g)
   if(embedded&&$('#body').hasAttribute('inert')&&!privateView()){
     // Old content must never be presented as belonging to the new room.
     const panel=document.createElement('div')
     panel.className='hud-room-opening'
     put(panel,'b','',g.title)
     put(panel,'div','',g.members.map(readable).join(' · '))
     put(panel,'small','',statusCount(g)+' · 正在读取最近消息…')
     $('#body').replaceChildren(panel)
   }
 }
 // The host has already resolved its current thread. Only that exact
 // room may precede the index, and never replace a choice made by the reader.
 window.hudPresentBoundRoom=(g,source)=>{
   if(!view||!loading||groups.length||desired||current||jumpTo||privateView()||
      !g?.group||!g.sources?.includes(source)||!rows.some(row=>row.id===source)||
      $('#filter').value||$('#vendor').value||$('#scope').value!=='all')return
   open({...g});return true
 }
 function setView(on){
   view=on;menu.hidden=true
   root.classList.toggle('task-mode',view)
   sessionTab.classList.toggle('chosen',!view)
   groupTab.classList.toggle('chosen',view)
   groupTab.setAttribute('aria-pressed',String(on));sessionTab.setAttribute('aria-pressed',String(!on))
   $('#filter').placeholder=on?(mini?'任务或成员':'搜索任务或模型'):mini?'搜索会话':'搜索会话、模型或编号'
   $('#scope').querySelector('option[value=archive]').disabled=false
   
 }
 function requestList(force=false){
   if(loading&&!force)return
   loading=true;stamp=Date.now()
   if(!groups.length)renderList()
   if(forced||dirtyList)window.hudFreshRoom?.('task:list')
   dirtyList=false
   call('load','task:list')
 }
 function enter(id=''){
   queuedSignal=false;$('#teams').classList.remove('has-room-update');teamOnly=true
   nav.hidden=false;$('#teams').classList.add('on');$('#allSessions').classList.remove('on')
   if(id)desired=id
   if(!desired&&current)desired=groups.find(g=>g.sources.includes(current.id))?.id||''
   setView(true)
   renderList();requestList(true)
 }
 function exit(toTeam){
   decisions=false;pts.classList.remove("chosen");pts.setAttribute("aria-pressed","false");nav.hidden=!toTeam;setView(false);loading=false;returnGroup=null
   changeCollection(toTeam)
   if(current?.group&&!$('.row')){root.classList.remove('in-group');manage.hidden=true;$('#body').replaceChildren();none($('#body'),'没有匹配的会话');$('#heading').replaceChildren();window.hudRoomSelectionChanged?.();current=null;data=null}
 }
 const ordinaryList=list,ordinarySelect=select,ordinaryReceive=receive
 // A direct choice must outrank the automatic start page and any prior route.
 if(embedded)window.hudPickFromDirectory=(item,isGroup)=>{
   if(privateView()||document.hidden||window.hudHistoryPaused||!item?.id||item.private||
      item.incognito||item.isIncognito||item.noStore||item.hidden||item.archived||item.visibility==='private')return false
   if(isGroup!==item.id.startsWith('task:'))return false
   const chosen=JSON.parse(JSON.stringify(item))
   window.hudExplicitChoice?.()
   route=null;returnGroup=null;jumpTo=null;decisions=false;window.hudNeedTarget=false
   $('#filter').value='';$('#vendor').value='';$('#scope').value=chosen.ts>0&&chosen.ts<=Date.now()-604800000?'archive':'all'
   nav.hidden=!isGroup;teamOnly=isGroup;setView(isGroup)
   $('#teams').classList.toggle('on',isGroup);$('#allSessions').classList.toggle('on',!isGroup)
   if(isGroup){
     if(!groups.some(t=>t.id===chosen.id))groups.unshift(chosen)
     desired=chosen.id;renderList()
     if(current?.id!==chosen.id||!data)open(chosen)
     if(groups.length===1)requestList()
   }else{
     desired='';loading=false
     if(!rows.some(t=>t.id===chosen.id))rows.unshift(chosen)
     ordinaryList()
     if(current?.id!==chosen.id||!data)select(chosen,'dialog')
   }
   if(current?.id!==chosen.id)return false
   parent.postMessage({type:'hudchat-active-task',id:chosen.id,isTask:isGroup},location.origin)
   return true
 }
 list=function(){if(view)renderList();else ordinaryList()}
 select=function(s,next,back=false){
   if(s.id!==current?.id){window.hudRoomSelectionChanged?.();window.roomTools?.reset();pendingDetail=null;pendingAnchor=null;resumeView=null}
   const isTask=!!s.group
   root.classList.toggle('in-group',isTask)
   manage.hidden=!isTask;menu.hidden=true
   if(isTask){panelState(false);next=next==='files'?'files':'team';s.collab=true;pendingDetail=s.id}
   else {$('#team').textContent='协作';if(!back)returnGroup=null}
   ordinarySelect(s,next,back)
   if(isTask)showMeta(s)
 }
 function showSource(id,ts=0){
   const row=resolve(id);if(!row)return
   if(current.group)returnGroup={id:current.id,mode,focusModel,expanded,opened,y:$('#scroll').scrollTop}
   if(ts)jumpTo={id,ts}
   origin={row:current,mode,focusModel,expanded,opened,y:$('#scroll').scrollTop}
   select(row,'dialog',true)
 }
 const baseOrigin=openOrigin,baseBack=$('#back').onclick
 openOrigin=function(m){if(current?.group){showSource(m.origin||m.peer,m.ts)}else baseOrigin(m)}
 $('#back').onclick=()=>{
   if(!returnGroup)return baseBack()
   const a=returnGroup,g=groups.find(r=>r.id===a.id)
   returnGroup=null
   if(!g)return enter()
   open(g,a.mode,true);focusModel=a.focusModel;expanded=a.expanded;opened=a.opened;positions[a.mode]=a.y
 }
 function taskResult(key,d){
   loading=false
   if(!view)return
   if(d.error){failed(d.error,groups.length>0);return}
   if(!d.tasks){failed();return}
   applyLooks(d);manual=d.manual||{}
   const was=current
   const priorRows=new Map(groups.map(g=>[g.id,g]))
   for(const fresh of d.tasks){
      let prior=priorRows.get(fresh.id)
      if(groups.length&&fresh.id!==was?.id&&(!prior||prior.ts!==fresh.ts||fresh.boardStamp!==prior.boardStamp))unreadRooms.add(fresh.id)
   }
   if(was?.group&&pending()&&!d.changed&&!forced){
     const fresh=d.tasks.find(x=>x.id===was.id)
     if(fresh&&changedRoom(fresh,was)){
        const added=fresh.eventTotal-(was.eventTotal||0)
        stateText(added>0?'有 '+added+' 条新消息 · 暂缓更新':'有变更 · 暂缓更新')
     }
     queuedSignal=true;return
   }
   const initial=window.hudInitialRoom?.()
   if(initial&&!groups.length&&!desired&&!d.changed&&d.tasks.some(g=>g.id===initial))desired=initial
   groups=d.tasks
   if(!was&&embedded){
     const candidates=groups.filter(g=>!g.local&&!g.archived)
     const heavy=candidates.slice().sort((a,b)=>(b.eventTotal||b.count)-(a.eventTotal||a.count))[0]
     if(heavy)candidates.splice(1,0,heavy)
     for(const [i,g] of candidates.slice(0,3).entries())setTimeout(()=>{if(view&&!privateView()&&groups.includes(g)&&!$('#body').hasAttribute('inert'))window.hudIdleHead?.(g)},450+900*i)
   }
   window.hudCheckRooms?.(groups)
   if(was?.group&&data?.context){
     const stored=groups.find(g=>g.id===was.id)
     if(stored&&!changedRoom(stored,was)){
       for(const k of ['replies','acks','unconfirmed','blocked'])stored[k]=was[k]
     }
   }
   if(d.changed)desired=groups.find(r=>r.units.includes(d.changed))?.id||''
   renderList()
   let target=groups.find(g=>g.id===desired)||groups.find(g=>g.units.includes(desired.slice(5))||g.aliases?.includes(desired.slice(5)))||groups.find(g=>g.sources.includes(was?.id))
   if(!decisions&&(!target||!all('.room').some(b=>b.dataset.id===target.id)))target=groups.find(r=>r.id===$('.room')?.dataset.id)
   if(!target){
     if(!groups.length){$('#heading').replaceChildren();$('#body').replaceChildren();none($('#body'),'还没有可关联的协作记录')}
     return
   }
   if(route&&target.id===route.id&&was?.id===route.id&&data)follow()
   if(returnGroup&&!d.changed)return
   if(was?.group&&desired===was.id&&!d.changed&&was.id!==target.id&&groups.some(r=>r.id===was.id))return
   if(d.changed||was?.id!==target.id||!data){open(target);$('.room.on')?.scrollIntoView({block:'nearest'})}
   else if(forced||dirtyRoom===target.id||changedRoom(target,was)){
     if(pendingDetail===target.id){queuedSignal=true;retrySignal();return}
     pendingDetail=target.id;stateText('正在读取…')
     const sc=$('#scroll'),spot=all('.msg').find(x=>x.getBoundingClientRect().bottom>sc.getBoundingClientRect().top)
     pendingAnchor={group:target.id,end:sc.scrollHeight-sc.scrollTop-sc.clientHeight<35,id:spot?.message?.uiKey,top:spot?.getBoundingClientRect().top}
     resumeView={id:target.id,mode,y:$('#scroll').scrollTop,near:$('#scroll').scrollHeight-$('#scroll').scrollTop-$('#scroll').clientHeight<32}
     if(dirtyRoom===target.id)dirtyRoom=''
     window.hudFreshRoom?.(target.id)
     call('load',target.id)
   }
   forced=false
 }
 receive=function(key,d,audit){
   if(/^task:(join|add|split):/.test(key)){regroupBusy=false;return taskResult(key,d)}
   if(key==='task:list')return taskResult(key,d)
   if(key==='list'&&!d.error){
     let id=jumpTo?.id||(mini&&typeof pinned!=='undefined'?pinned:'')
     if(id.startsWith('task:')||view&&!jumpTo){
       rows=d.rows;periodData=d.periods||null
       enter(id);return
     }
     if(jumpTo&&view){nav.hidden=true;setView(false)}
   }
   if(key.startsWith('task:')&&key!==current?.id)return
   if(key===pendingDetail)pendingDetail=null
   if(key.startsWith('task:')&&d.error&&data?.task?.id===key){pendingAnchor=null;resumeView=null;failed(d.error,true);return}
   if(d.task&&resumeView?.id===key&&pending()){
      queuedSignal=true;pendingAnchor=null;resumeView=null;stateText('有变更 · 暂缓更新');return
   }
   if(d.task){
     // Manual merges and attached units may return the canonical group ID.
     // Do not let the general receiver replace the selected room unless that
     // exact requested unit appears in the adapter's declared membership.
     if(key.startsWith('task:')&&d.task.id!==key){
       const t=d.task,unit=key.slice(5)
       if(!/^task:[a-f0-9]{18}$/.test(t.id||'')||t.group!==true||!Array.isArray(t.units)||t.units[0]!==t.id.slice(5)||
          !(t.units.includes(unit)||(Array.isArray(t.aliases)&&t.aliases.includes(unit)))){
         const error='本机房间读取未确认，请刷新重试。'
         if(data?.task?.id===key)failed(error,true);else ordinaryReceive(key,{error},audit)
         return
       }
       if(route?.id===key)route.id=t.id
       if(desired===key)desired=t.id
       if(resumeView?.id===key)resumeView.id=t.id
       if(pendingAnchor?.group===key)pendingAnchor.group=t.id
       key=t.id
     }
     lastRead=new Date().toTimeString().slice(0,5)
     current=d.task;current.collab=true
     const item=groups.find(g=>g.id===current.id);if(item)Object.assign(item,current)
     if(resumeView?.id===key){
       preferred=resumeView.mode
       if(resumeView.near&&preferred==='team')delete positions.team
       else positions[preferred]=resumeView.y
       resumeView=null
     }
   }
   ordinaryReceive(key,d,audit)
   if(d.task&&route?.id===key)follow()
   if(d.task&&current?.id===key){
     showMeta(current);manage.hidden=false;renderList()
     if(pendingAnchor&&pendingAnchor.group===current.id){
       const a=pendingAnchor;pendingAnchor=null
       requestAnimationFrame(()=>{
          if(a.group!==current?.id||!menu.hidden)return
          const sc=$('#scroll'),target=all('.msg').find(x=>x.message?.uiKey===a.id)
          if(a.end&&mode==='team')sc.scrollTop=sc.scrollHeight
          else if(target)sc.scrollTop+=target.getBoundingClientRect().top-a.top
       })
     }
     $('#threads .room.on')?.setAttribute('aria-current','true')
   }
 }
 function act(key){
  if(regroupBusy||privateView())return
  menu.hidden=true;regroupBusy=true;$('#count').textContent='正在整理…'
  call('regroup',key)
 }
 // A mutation receipt is not a read revision. Ordinary signals wait; a
 // discarded old receipt only clears its own busy flag and requests a fresh
 // authorized view, never routes to its old task or reexecutes the write.
 window.hudRegroupDone=(key,result,stale=false)=>{
   regroupBusy=false
   if(stale||privateView()){queuedSignal=true;retrySignal();return}
   receive(key,result,false)
 }
 function showManager(kind='info'){
   if(!current?.group||root.matches('.locked,.protected'))return
   const g=current
   menu.classList.remove('reader-mode');menu.replaceChildren();menu.hidden=false
   const header=put(menu,'div','group-commands')
   for(const [k,t] of [['info','来源'],['join','合并任务'],['add','加入会话'],['context','交接']]){
    const b=put(header,'button',kind===k?'chosen':'',t);b.onclick=()=>showManager(k)
   }
   btn(header,'X','关闭',()=>menu.hidden=true)
   let lines=put(menu,'div','group-lines')
   if(kind==='context'){
     const c=data?.context
     if(!c){none(lines,'请等待任务载入');return}
     lines.classList.add('brief')
     showContext(lines,c,g)
   }else if(kind==='info'){
     directory(lines,g.members,'全部成员')
     put(lines,'p','','按任务收发记录和关联回执汇总。点开来源，可查看原始上下文与用量。')
     for(const id of g.sources){
       const s=resolve(id)
       if(!s)continue
       const link=put(lines,'button','source-link')
       avatar(link,brand(s.model,s.source))
       put(link,'span','',s.title);put(link,'small','',shortName(s.model,s.source))
       link.onclick=()=>showSource(id)
     }
     if(g.units.length>1){
       const split=put(lines,'button','group-reset','还原自动分组')
       split.onclick=()=>act('task:split:'+uid(g))
     }
   }else{
     put(lines,'p','',kind==='join'?'选择同一任务的另一段工作，合并后可还原。':'将所选会话的全部公开消息加入此群。原会话保持不变。')
     const input=put(lines,'input');input.type='search';input.placeholder=kind==='join'?'搜索其他任务':'搜索原会话'
     const wrap=put(lines,'div','candidates')
     function choices(){
       wrap.replaceChildren()
       const source=kind==='join'?groups:rows
       const q=input.value.toLowerCase().trim()
       for(const s of source){
         if(s.archived||s.id===g.id||(!s.group&&(g.sources.includes(s.id)||!manual[s.id])))continue
         if(q&&![s.title,s.id,s.model,...(s.members||[])].join(' ').toLowerCase().includes(q))continue
         let b=put(wrap,'button','source-link')
         put(b,'span','',s.title);put(b,'small','',s.group?s.members.length+' 位 AI':shortName(s.model,s.source))
         b.onclick=()=>{
          const label=kind==='join'?'合并此任务':'加入整段会话'
          wrap.replaceChildren()
          put(wrap,'p','',s.title)
          const confirm=put(wrap,'button','confirm-group',label)
          confirm.onclick=()=>act('task:'+kind+':'+uid(g)+':'+(s.group?uid(s):manual[s.id]))
          put(wrap,'button','','取消').onclick=choices
         }
       }
       if(!wrap.childNodes.length)none(wrap,'没有匹配项')
     }
     input.oninput=choices;choices()
   }
 }
 // Task handover: private annotations never enter the publish path.
 const privateView=()=>root.matches('.locked,.protected')
 let localBusy=false,returnQuote=null,onlyDrafts=false
 const stateNames={draft:'已回稿',ack:'仅回执',unknown:'待核对',blocked:'受阻',verified:'已核验',adopted:'已采纳',decision:'Codex 定稿'}
 const fieldNames={goal:'任务目标',keep:'不变项',facts:'核实与出处',open:'未决分歧',next:'下一步',decision:'Codex 裁定',note:'进展与待决问题'}
 function statusCount(g){
   return [g.replies+' 份正文',g.sharedComments?g.sharedComments+' 条批注':'',g.acks?g.acks+' 回执':'',g.unconfirmed?g.unconfirmed+' 待核':'',g.blocked?g.blocked+' 受阻':''].filter(Boolean).join(' · ')
 }
 function locate(event,from){
   if(privateView()||!current?.group)return
   const m=team.find(x=>x.event===event)
   if(!m)return
   menu.hidden=true
   if(from)returnQuote={group:current.id,event:from.event,filter:focusModel,flag:onlyDrafts,y:$('#scroll').scrollTop}
   focusModel='';onlyDrafts=false;mode='team';expanded.add(m.uiKey);render(true)
   requestAnimationFrame(()=>{
     if(privateView())return
     const el=all('.msg').find(x=>x.dataset.event===event)
     if(!el)return
     el.scrollIntoView({block:el.offsetHeight>$('#scroll').clientHeight*.72?'start':'center'})
     el.classList.add('located')
     if(from){
       const b=put(el.querySelector('.part'),'button','reply-back','↩ 返回引用处')
       el.querySelector('.part').prepend(b)
       b.onclick=()=>{
         if(!returnQuote||returnQuote.group!==current?.id)return
         const q=returnQuote;returnQuote=null;focusModel=q.filter;onlyDrafts=q.flag;render(true)
         requestAnimationFrame(()=>{const dst=all('.msg').find(e=>e.dataset.event===q.event)
           if(dst){dst.scrollIntoView({block:'center'});dst.classList.add('located')}else $('#scroll').scrollTop=q.y})
       }
     }
   })
 }
 let noteReturn=null
 function sendNote(op,mid,value,extra={}){
   if(localBusy||!current?.group||privateView()||!data?.context?.localVersion)return
   noteReturn={view:current.id,target:extra.task||current.id}
   localBusy=true
   const t=menu.querySelector('.save-hint')
   if(t)t.textContent=op==='share'?'正在更新群聊文件并通知成员…':'正在本机保存…'
   call('taskNote',JSON.stringify({op,task:current.id,mid,value,version:data.context.localVersion,...extra}))
 }
 window.taskNoteDone=(id,r,stale=false)=>{
   if(noteReturn?.target===id)id=noteReturn.view
   noteReturn=null;localBusy=false
   if(stale||privateView()||current?.id!==id)return
   if(!r.ok){for(const b of menu.querySelectorAll('.note-actions button'))b.disabled=false;let t=menu.querySelector('.save-hint')||put(menu,'div','save-hint');t.textContent=r.error||'未保存';return}
   if(r.feedback){
     document.querySelectorAll('.feedback-saved').forEach(x=>x.remove())
     const bar=put($('main'),'button','feedback-saved',r.state+'  ↗')
     bar.onclick=()=>{locate('board-'+r.feedback);bar.remove()}
     setTimeout(()=>bar.remove(),6000)
   }
   menu.hidden=true;resumeView={id,mode,y:$('#scroll').scrollTop,near:false}
   call('load',id)
 }
 function entryPoint(title){
   if(privateView()||!data?.context||!current?.group)return
   menu.classList.remove('reader-mode');menu.hidden=false;menu.replaceChildren()
   const h=put(menu,'div','group-commands note-top')
   put(h,'b','',title)
   btn(h,'X','关闭',()=>{menu.hidden=true;menu.replaceChildren()})
   return put(menu,'div','group-lines note-editor')
 }
 function reference(m){
   let p=entryPoint(m.privateNote?'私人批注':m.sharedNote?'共享批注':'回复与批注')
   if(!p)return
   const route=m.noteRoom?{task:m.noteRoom,version:m.noteVersion}:{}
   if(m.noteRoom)put(p,'p','hint','所属原群 · '+m.roomTitle)
   const mid=m.sharedID||m.mid
   put(p,'div','source-preview',shortName(m.model,m.who)+' · '+m.body.slice(0,125))
   const keybar=put(p,'div','chips')
   put(keybar,'code','',mid)
   if(!m.privateNote&&!m.recovered){
     const copy=put(keybar,'button','','复制引用号')
     copy.onclick=()=>{if(!privateView()){call('copy',mid);copy.textContent='已复制'}}
   }
   if(m.sharedNote){
     put(p,'p','feedback-status','通知对象 · '+m.feedbackTo+'　'+m.kindText)
     if(m.deliveryDetail)put(p,'p','hint',m.deliveryDetail)
     put(p,'p','save-hint','批注已写入本群的「群聊.md」。原发言保留，回复会引用这条批注。')
     return
   }
   if(!m.dispatch&&!m.privateNote&&m.kind!=='decision'){
     const line=put(p,'label','status-edit','本机判定')
     let c=put(line,'select');c.setAttribute('aria-label','本机判定')
     for(const [k,t] of [['','自动判断'],...Object.entries(stateNames).filter(x=>x[0]!=='decision')]){
       let opt=put(c,'option','',t);opt.value=k
     }
     c.value=m.manual?m.kind:''
     put(line,'button','','应用').onclick=()=>sendNote('status',m.mid,c.value,route)
   }
   if(m.privateNote){
     const del=put(p,'button','note-delete','删除这条批注')
     del.onclick=()=>{del.textContent='确认仅删除本机批注';del.onclick=()=>sendNote('delete',m.mid,'',route)}
   }else{
     const input=put(p,'textarea');input.rows=3;input.maxLength=4000;input.placeholder='写下给原作者的意见或更正…';input.setAttribute('aria-label','引用回复正文')
     const actions=put(p,'div','note-actions')
     const fill=put(actions,'button','keep-local','AI 预填')
     const src=current?.id
     fill.type='button';fill.onclick=()=>{
       if(privateView()||!src||src!==current?.id||input.value)return
       input.value='请结合当前任务目标，核对这条回复中的结论与依据，补充复现步骤，并标明尚未验证的部分。'
       input.dispatchEvent(new Event('input',{bubbles:true}))
     }
     const local=put(actions,'button','keep-local','仅自己可见')
     const label=m.noteTarget
     let share=null
     if(label){
        share=put(actions,'button','save-note','共享并通知 '+shortName(label))
        const nonce=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
        share.onclick=()=>{
          if(!input.value.trim()||localBusy)return
          local.disabled=share.disabled=true
          sendNote('share',m.mid,input.value,{...route,nonce,to:label,boardVersion:m.scopeVersion??data.context.version??''})
        }
     }
     local.onclick=()=>{
        if(!input.value.trim()||localBusy)return
        local.disabled=true;if(share)share.disabled=true
        sendNote('reply',m.mid,input.value,route)
     }
     input.oninput=()=>{local.disabled=!!localBusy||!input.value.trim();if(share)share.disabled=local.disabled}
     input.oninput()
   }
   put(p,'p','save-hint',m.privateNote?'仅自己可见。删除不会影响共享记录。':m.noteTarget?'写入共享文件「群聊.md」，'+(m.noteTarget==='Codex'?'通知本群 Codex':'由 Codex 转交 '+m.noteTarget)+'。原消息不变。':'未能确认原成员，仅可保存为私人批注。')
 }
 function editBrief(c){
   let p=entryPoint('本机备忘 · 不外发')
   if(!p)return
   const edits={}
   for(let [k,t] of Object.entries(fieldNames)){
     if(k==='decision'||k==='note')continue
     const label=put(p,'label','note-field',t),a=put(label,'textarea');a.rows=2;a.maxLength=3000;a.value=c.notes?.[k]||'';a.placeholder=c.shared?.[k]?'已有共享内容，可另记补充':'尚未记录';edits[k]=a
   }
   const source=current?.id
   const fill=put(p,'button','save-note','AI 预填')
   fill.type='button'
   fill.onclick=()=>{
     if(privateView()||!source||source!==current?.id)return
     for(const [k,a] of Object.entries(edits)){
       if(a.value||a.dataset.cleared)continue
       const text=c.shared?.[k]||({goal:current.title,keep:'保留原件与手动修改，公开材料和私人批注分开。',next:'逐项核对「'+current.title+'」的目标，记录缺口和验证结果。'})[k]
       if(typeof text==='string'&&text){a.value=text.slice(0,3000);a.oninput=()=>{a.dataset.cleared='1'}}
     }
   }
   put(p,'button','save-note','保存备忘').onclick=()=>sendNote('brief','',Object.fromEntries(Object.entries(edits).map(([k,a])=>[k,a.value])))
   put(p,'p','save-hint','备忘不进入共享文件。')
 }
 function directory(lines,names,title){
    const find=put(lines,'input','person-search')
    find.type='search';find.placeholder=title+' · 搜索姓名或型号'
    const area=put(lines,'div','person-grid')
    const canonical=n=>String(n||'').toLowerCase().replace(/(\d)-(\d)/g,'$1.$2').replaceAll('-',' ').replace(/^gemini 4 /,'gemini ').replace(/ (?:· 中等|high|xhigh|low|medium)$/,'')
    const populate=()=>{
      area.replaceChildren()
      for(const name of names){
        if(!canonical(name).includes(canonical(find.value.trim())))continue
        const hits=team.filter(x=>x.event&&!x.progress&&canonical(x.dispatch?x.to:x.model)===canonical(name.replace(/ · 桌面$/,'')))
        const hit=hits.slice().reverse().find(x=>!x.dispatch&&['draft','verified','adopted','decision'].includes(x.kind))||hits.slice().reverse().find(x=>!x.dispatch)||hits.at(-1)
        const b=put(area,'button','person')
        avatar(b,brand(name,''),name)
        put(b,'span','',readable(name));b.disabled=!hit
        if(hit){b.title=hit.dispatch?'定位派单':'查看原消息';b.onclick=()=>locate(hit.event)}
      }
      if(!area.children.length)none(area,'没有匹配的成员')
    }
    find.oninput=populate;populate()
 }
 function firstAnswers(){
    const found=new Map()
    for(const m of team){
       if(!m.model||!m.event||m.dispatch||m.progress||m.sharedNote||m.privateNote||m.role==='user'||!['verified','adopted','draft','decision'].includes(m.kind))continue
       const k=String(m.model).toLowerCase().replaceAll('-',' ')
       if(!found.has(k))found.set(k,m)
    }
    return [...found.values()]
 }
 function showContext(lines,c,g){
   if(c.mergedRooms?.length)put(lines,'p','hint','仅合并显示。批注分别写回发言所属的原群，以下摘要属于主群。')
   if(g.participants?.length)directory(lines,g.participants.map(x=>x.name),'本群实际参与者')
   if(g.seats){
      const seats=put(lines,'div','seat-grid')
      for(const seat of g.seats){
        const b=put(seats,'button','seat-cell')
        if(seat.key==='DeepSeek'){
          b.classList.add('deepseek-seat')
          avatar(b,brand(seat.name,''),seat.name)
        }
        put(b,'b','',seat.key==='DeepSeek'?seat.name:seat.key==='Sonnet'?'Sonnet 5.6':seat.key)
        put(b,'small','',seat.state)
        b.title=seat.name
        const msg=team.slice().reverse().find(x=>!x.historical&&(seat.key==='Codex'?!x.dispatch&&/astra|codex/i.test(x.model):seat.key==='DeepSeek'?(x.dispatch?x.to:x.model)===seat.name:new RegExp(seat.key,'i').test(x.dispatch?x.to:x.model)))
        b.disabled=!msg?.event
        if(!b.disabled)b.onclick=()=>locate(msg.event)
      }
      const firsts=firstAnswers()
      if(firsts.length){
        const heading=put(lines,'div','brief-head')
        put(heading,'b','','首轮回答')
        const list=put(lines,'div','person-grid first-answers')
        for(const m of firsts){
          const jump=put(list,'button','person')
          avatar(jump,brand(m.model,m.who),m.model)
          put(jump,'span','',shortName(m.model))
          jump.title='定位并展开第一份完整发言'
          jump.onclick=()=>locate(m.event)
        }
      }
      if(g.historyMembers?.length)directory(lines,g.historyMembers,'历史成员')
   }
   const top=put(lines,'div','brief-head')
   put(top,'b','','共享上下文')
   const approved=Object.entries(fieldNames).filter(([k])=>c.shared?.[k])
   if(approved.length){
     const copy=put(top,'button','','复制共享摘要')
     copy.onclick=()=>{if(privateView()||data?.context!==c)return
       call('copy',['讨论版本 '+c.version,...approved.map(([k,t])=>t+' · '+c.shared[k])].join('\n'));copy.textContent='已复制'}
   }
   put(lines,'p','hint',c.error||(c.version?'讨论版 '+c.version+' · 以下为本任务共享文件内容':'暂无核准的共享文件。下方仅供本机查看。'))
   if(c.materials?.length){
     const rack=put(lines,'details','packet-list');rack.open=c.materials.length<=5
     put(rack,'summary','','交接文件 · '+c.materials.length)
     const search=put(rack,'input','look-files');search.type='search';search.placeholder='搜文件名、成员或版本'
     search.hidden=c.materials.length<=5
     const priorityFile=x=>/本轮定稿/.test(x.label)?0:/Review[.]md|首轮|首稿/.test(x.label)?1:/当前群聊/.test(x.label)?2:/交接快照/.test(x.label)?4:3
     const sorted=[...c.materials].sort((a,b)=>priorityFile(a)-priorityFile(b))
     const noFiles=put(rack,'p','hint','没有匹配的文件');noFiles.hidden=true
     search.oninput=()=>{
       let n=0
       for(const item of rack.querySelectorAll('.packet-entry')){
          item.hidden=!item.textContent.toLowerCase().includes(search.value.trim().toLowerCase())
          if(!item.hidden)n++
       }
       noFiles.hidden=n>0
     }
     for(const a of sorted){
       const card=put(rack,'button','packet-entry')
       put(card,'b','',a.path.split('/').pop());put(card,'small','',a.label+'  ↗')
       card.onclick=()=>showFile(a.path,true)
     }
   }
   function section(k,t,body,ts){
     const card=put(lines,'div','excerpt '+k)
     put(card,'b','',t);if(ts)put(card,'time','',date(ts))
     put(card,'p','',body)
   }
   const priority=['decision','goal','open','facts','keep','next','note']
   for(const [k,t] of approved.sort((a,b)=>priority.indexOf(a[0])-priority.indexOf(b[0])))section(k,t,c.shared[k])
   let jump=put(lines,'div','chips')
   const toggle=put(jump,'button','',onlyDrafts?'显示全部':'只看回稿')
   toggle.onclick=()=>{onlyDrafts=!onlyDrafts;focusModel='';mode='team';menu.hidden=true;render()}
   const corrections=team.filter(m=>m.corrects||m.kind==='decision'||m.kind==='blocked'||m.privateNote||m.sharedNote)
   for(const m of corrections.slice(-5))put(jump,'button','',m.sharedNote?'共享批注 · '+m.feedbackTo:m.privateNote?'私人批注':m.corrects?'更正':m.kindText).onclick=()=>locate(m.event)
   const history=put(lines,'details','route-list');history.open=!mini
   put(history,'summary','','派单记录 · '+c.history.length+'　'+statusCount(current))
   for(const item of c.history.slice().reverse()){
     const row=put(history,'button','route');row.title='回到派单'
     put(row,'b','',shortName(item.name));put(row,'span','',item.version?'交接 '+item.version.slice(0,6):date(item.ts))
     put(row,'small',item.answered?'replied':'pending',item.status||'待回稿')
     row.onclick=()=>locate(item.event)
     if(item.target){let got=put(history,'button','goto-reply',item.answered?'查看正文 ↗':'查看消息 ↗');got.onclick=()=>locate(item.target)}
   }
   const local=put(lines,'div','brief-head local-head')
   put(local,'b','','本机参考')
   if(c.localVersion)put(local,'button','','编辑备忘').onclick=()=>editBrief(c)
   put(lines,'p','hint','本机摘录和批注不会随共享摘要复制。')
   for(const [k,t] of Object.entries(fieldNames))if(c.notes?.[k])section('local','备忘 · '+t,c.notes[k])
   for(const f of c.fields){
      section('local',readable(f.label),f.text,f.ts)
      if(f.event){const card=lines.lastChild;put(card,'button','goto-reply','定位 ↗').onclick=()=>locate(f.event)}
   }
   put(lines,'p','hint','任务编号 · '+g.id+'　快照 '+c.revision)
 }

 let reading=null
 const canRead=path=>/\/(?:local\.aicollab\.hudchat\/packets|AI-Collab\/(?:群聊|Cursor|独立审阅))\//.test(path)&&/\.(md|txt|jsonl?|csv|toml|xml|ini|log|swift|py|js|css|html|tex|yaml|yml|cjs|ts|ino|sh|rst|diff|plist)$/i.test(path)
 function openReader(label,back){
   if(privateView()||!current?.group)return
   const old=document.activeElement
   const prev=back?{top:$('.group-lines')?.scrollTop||0,items:[...menu.childNodes]}:null
   menu.classList.add('reader-mode');menu.replaceChildren();menu.hidden=false
   const h=put(menu,'div','group-commands reading-top')
   const close=()=>{reading=null;menu.hidden=true;menu.replaceChildren();menu.classList.remove('reader-mode')
     if(back&&!privateView()){
       menu.replaceChildren(...prev.items);menu.hidden=false
       if($('.group-lines'))$('.group-lines').scrollTop=prev.top
     }
     if(old?.isConnected)old.focus({preventScroll:true})}
   put(h,'button','',back?'← 交接':'← 返回').onclick=close
   put(h,'b','',label)
   btn(h,'X','关闭全文',close)
   const area=put(menu,'div','reading-scroll')
   const body=put(area,'div','read-text','读取中…')
   reading={task:current.id,body,close}
   return reading
 }
 function fillReader(text){
   if(!reading||privateView()||menu.hidden||!reading.body.isConnected||reading.task!==current?.id)return
   if(text&&text.length<300000&&(!reading.path||/\.md$/i.test(reading.path))&&/(?:^|\n)(?:#{1,4} |\|.+\|\n\|[ :|-]+\|)/.test(text)){
     const b=reading.body,h=menu.querySelector('.reading-top')
     let plain=false
     const toggle=put(h,'button','raw-switch','原文')
     const paint=()=>{
       b.replaceChildren();b.classList.toggle('md-read',!plain)
       if(plain)b.textContent=text;else rich(b,text)
       toggle.textContent=plain?'排版':'原文'
     }
     toggle.onclick=()=>{plain=!plain;paint()};paint()
   }else reading.body.textContent=text||'文件为空、超过 16 MB 或不是 UTF-8 文本，请从文件页在本机打开。'
   put(menu,'div','reading-count',(text?text.length+' 字符 · ':'')+'仅本机阅读')
 }
 function showText(label,text){
   if(openReader(label,false))fillReader(text)
 }
 function showFile(path,back=false){
   if(privateView()||!docs.includes(path))return
   if(!canRead(path)){call(/\.(pdf|png|jpg|jpeg|heic|webp|mp4|mov|rtf)$/i.test(path)?'open':'reveal',path);return}
   const state=openReader(path.split('/').pop(),back)
   if(state){state.path=path;call('readPacket',path)}
 }
 window.packetResult=(key,content)=>{if(key===reading?.path)fillReader(content)}
 new MutationObserver(()=>{if(menu.hidden||privateView()){reading=null;menu.classList.remove('reader-mode')}}).observe(menu,{attributes:true,attributeFilter:['hidden']})


 window.roomTools={first:()=>{const replies=firstAnswers();const m=replies.find(x=>x.role==="peer"&&!/codex|astra/i.test(x.model))||replies[0];if(m)locate(m.event)},canRead,showFile,showText,reference,locate,privateView,
   visible:m=>!onlyDrafts||['draft','verified','adopted','decision'].includes(m.kind),
   reset:()=>{onlyDrafts=false;returnQuote=null},
   bar:box=>{if(onlyDrafts)put(box,'button','draft-filter','只看回稿　× 显示全部').onclick=()=>{onlyDrafts=false;render()}}
 }


 const baseRefresh=$('#refresh').onclick,oldDialog=$('#dialog').onclick,defaultTeam=$('#team').onclick
 $('#refresh').onclick=()=>{if(!view)return baseRefresh();forced=true;requestList(true)}
 $('#team').onclick=()=>{if(current?.group){focusModel='';onlyDrafts=false};defaultTeam()}
 $('#dialog').onclick=()=>{if(!current?.group)oldDialog()}
 $('#teams').onclick=()=>{decisions=false;enter()}
 $('#allSessions').onclick=()=>exit(false)
 groupTab.onclick=()=>{decisions=false;enter()}
 sessionTab.onclick=()=>exit(true)
 const baseInput=$('#filter').oninput
 $('#filter').oninput=()=>{if(!view)return baseInput();renderList();$('#threads').scrollTop=0}
 document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!e.target.closest('.group-pop,#taskMenu,#handover,.note-action')&&!menu.querySelector('.note-editor'))menu.hidden=true},true)
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){if(reading)reading.close();else menu.hidden=true}})
 const unreadRooms=new Set()
 let pendingAnchor=null,queuedSignal=false,signalTimer=0
 function flushSignal(){
    if(!queuedSignal||privateView()||document.hidden||window.hudHistoryPaused)return
    if(!view){$('#teams').classList.add('has-room-update');return}
    if(loading||regroupBusy||pendingDetail||localBusy){retrySignal();return}
    if(pending()&&!watching)return
    watching=false
    queuedSignal=false;$('#teams').classList.remove('has-room-update')
    if(current?.group&&!data){
       // An initial detail dropped by privacy/revision invalidation needs one
       // new authorized read. A failed fresh read is not retried in a loop.
       pendingDetail=current.id;stateText('正在读取…')
       window.hudFreshRoom?.(current.id);call('load',current.id);return
    }
    requestList()
 }
 function retrySignal(){clearTimeout(signalTimer);signalTimer=setTimeout(flushSignal,1100)}
 window.hudReadGenerationDiscarded=()=>{
   // The transport retires this complete read generation synchronously.
   // Its old callbacks never settle new gates; write tickets stay separate.
   loading=false;pendingDetail=null;pendingAnchor=null;resumeView=null
 }
 window.hudSignal=(change={})=>{
   if(change.list)dirtyList=true
   if(change.detail&&current?.group)dirtyRoom=current.id
   watching=true;queuedSignal=true;flushSignal()
 }
 new MutationObserver(()=>{if(menu.hidden)flushSignal()}).observe(menu,{attributes:true,attributeFilter:['hidden']})
 for(const e of ['visibilitychange','selectionchange'])document.addEventListener(e,()=>{if(queuedSignal)retrySignal()})
 new MutationObserver(()=>{if(!privateView())flushSignal()}).observe(root,{attributes:true,attributeFilter:['class']})
 new MutationObserver(()=>{if($('#searchbar').hidden)flushSignal()}).observe($('#searchbar'),{attributes:true,attributeFilter:['hidden']})
 const sync=mini?quickUpdate:window.liveList
 function refresh(d){
   if(!view||!current?.group)return sync(d)
   if(d.rows)rows=d.rows
   if(d.periods)periodData=d.periods
   if(menu.hidden&&Date.now()-stamp>1200&&!String(getSelection()).trim()&&$('#searchbar').hidden&&!root.matches('.locked,.protected'))requestList()
 }
 new MutationObserver(()=>{
   if(!root.matches('.locked,.protected'))return
   window.roomTools?.reset()
   menu.hidden=true;menu.replaceChildren()
   if(mini){groups=[];manual={};returnGroup=null;loading=false;delete $('#models').dataset.shape}
 }).observe(root,{attributes:true,attributeFilter:['class']})
 if(mini)quickUpdate=refresh
 else window.liveList=refresh
})()
