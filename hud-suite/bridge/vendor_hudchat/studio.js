'use strict'
;(()=>{
const body=document.body
$('#theme').addEventListener('click',()=>{if(body.dataset.palette==='linen')call('paperDark',String(body.classList.contains('dark')))})
if(window.studio||body.classList.contains('mini'))return
body.classList.add('studio')
let enabled=true, plugged=false, active=false, routing=false, shield=false, syncing=false
let unread=0,deferred=null,loadedAt=0,mouseBusy=false,waiting=false
const updated=new Set(), ease='cubic-bezier(.22,1,.36,1)', anims=new Set()
const run=(el,frames,ms=210,opts={})=>{
 if(!el||!active||document.hidden)return
 const a=el.animate(frames,{duration:ms,easing:ease,...opts})
 anims.add(a);a.finished.then(()=>anims.delete(a),()=>anims.delete(a))
 return a
}
const footer=$('footer')
const toggle=put(footer,'button','power-control')
toggle.setAttribute('role','switch')
const bolt=put(toggle,'i');bolt.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M14 2 4 14h7l-1 8 10-13h-7Z"/></svg>'
bolt.setAttribute('aria-hidden','true')
const privacy=btn(footer,'','隐藏会话',()=>lock(true))
privacy.id='privacy'
privacy.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M2 12Q12 -4 22 12Q12 28 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>'
footer.prepend(toggle,privacy)
const mini=btn($('header'),'PanelsTopLeft','打开桌面迷你会话',()=>call('mini'))
mini.id='mini-launch'
const unlock=put(body,'button','shield','显示会话')
unlock.hidden=true;unlock.onclick=()=>lock(false)
const bottom=$('#bottom'),news=put(bottom,'span','new-text')
function lock(on){
 shield=on
 body.classList.toggle('protected',on)
 unlock.hidden=!on
 if(on){unlock.focus();getSelection()?.removeAllRanges()}
 else {privacy.focus();window.dispatchEvent(new Event('hud-history-resume'));call('syncList','list')}
}
function power(s){
 enabled=s.enabled;plugged=s.ac
 active=!!(enabled&&plugged&&!s.reduced)
 if(!active){
  for(const a of anims)a.cancel()
  anims.clear()
  $('#body').classList.remove('arriving')
 }
 body.classList.toggle('motion',active)
 body.classList.toggle('glass',!!(enabled&&plugged&&s.glass))
 toggle.setAttribute('aria-checked',String(enabled))
 const status=!enabled?'已手动关闭':!plugged?'电池供电 · 已暂停':s.reduced?'系统已减少动态效果':'已接电源 · 已开启'
 toggle.title='增强动效 · '+status+(enabled?'。点击关闭':'。点击恢复插电自动开启')
 toggle.setAttribute('aria-label','增强动效，'+status)
 if(s.size&&s.size!==parseFloat(document.documentElement.style.getPropertyValue('--reading-size')))font(s.size)
}
window.setDesktopPower=power
toggle.onclick=()=>{call('motion',enabled?'off':'on')}
function font(px){
 let anchor=point()
 document.documentElement.style.setProperty('--reading-size',px+'px')
 restore(anchor)
}
window.setDesktopText=font
window.switchReading=on=>{const a=point();body.classList.toggle('sans-mode',on);restore(a)}
power({ac:false,enabled:true,glass:false})
function point(){
 const sc=$('#scroll'),t=sc.getBoundingClientRect().top
 const el=all('#body>.msg,#body>details,#body>.date').find(e=>e.getBoundingClientRect().bottom>t+2)
 return {el,t,key:el?.message?.uiKey,y:el?.getBoundingClientRect().top-t,scroll:sc.scrollTop}
}
function restore(a){
 if(!a)return
 const el=a.el?.isConnected?a.el:a.key?all('.msg').find(e=>e.message?.uiKey===a.key):null
 const sc=$('#scroll')
 if(el)sc.scrollTop+=el.getBoundingClientRect().top-sc.getBoundingClientRect().top-a.y
 else sc.scrollTop=a.scroll
}
function latest(){
 const sc=$('#scroll'),items=all('#body>.msg'),last=items.at(-1)
 const q=items.filter(e=>e.message.role==='user').at(-1)
 const top=el=>el.getBoundingClientRect().top-sc.getBoundingClientRect().top+sc.scrollTop
 if(!last||last===q)sc.scrollTop=sc.scrollHeight
 else if(q&&top(last)-top(q)<sc.clientHeight*.52)sc.scrollTop=top(q)-18
 else sc.scrollTop=top(last)-18
}
let transfer=0,lastEntry=-1000,entryEffects=new Set(),enterFrame=0
function enterPage(switching=false){
 if(!active||document.hidden||syncing||!$('#meter').hidden)return
 const now=performance.now(),rapid=now-lastEntry<165
 lastEntry=now
 for(const a of entryEffects)a.cancel()
 entryEffects.clear()
 const sc=$('#scroll').getBoundingClientRect()
 const visible=[]
 for(const el of all('#body>.msg,#body>.allfiles>.file,#body>.empty,#body>details')){
   const r=el.getBoundingClientRect()
   if(r.bottom<=sc.top||r.top>=sc.bottom)continue
   visible.push(el)
   if(visible.length===5)break
 }
 if(!visible.length)return
 if(mode==='team'&&!rapid)run($('#models'),[{opacity:.64,transform:'translateY(-3px)'},{opacity:1,transform:'none'}],160)
 for(let [i,el] of visible.entries()){
   const delay=rapid?0:Math.min(i,3)*22
   const effect=run(el,rapid?[{opacity:.84},{opacity:1}]:[
     {opacity:.22,transform:'translate3d(0,6px,0)'},
     {opacity:1,transform:'translate3d(0,0,0)'}
   ],rapid?90:switching?210:226,{delay,fill:'backwards',easing:'cubic-bezier(.26,.76,.19,1)'})
   if(effect){
    entryEffects.add(effect)
    const clean=()=>entryEffects.delete(effect)
    effect.finished.then(clean,clean)
   }
 }
}
function stageEntry(){
 if(!active||syncing||document.hidden)return
 const box=$('#body')
 box.classList.add('arriving')
 cancelAnimationFrame(enterFrame)
 enterFrame=requestAnimationFrame(()=>{
   box.classList.remove('arriving')
   if(!routing)enterPage()
 })
}
function loading(s){
 routing=true;deferred=null;unread=0;waiting=false
 updated.delete(s.id);$('.row.on')?.classList.remove('changed')
 bottom.classList.remove('has-news');news.textContent=''
 clearTimeout(transfer)
 $('#body').setAttribute('inert','')
 $('#scroll').classList.remove('loading')
 transfer=setTimeout(()=>{
   if(!routing)return
   $('#scroll').classList.add('loading')
 },160)
}
function ready(){
 clearTimeout(transfer)
 $('#body').removeAttribute('inert');$('#scroll').classList.remove('loading')
 if(routing&&!syncing)stageEntry()
 routing=false
 loadedAt=Date.now()
}
const anchors=new Map()
const skey=()=>[current?.id,mode,focusModel].join('|')
function remember(){
 if(!data||!current||syncing||routing)return
 const a=point()
 anchors.delete(skey())
 anchors.set(skey(),{key:a.key,y:a.y,scroll:a.scroll,tail:!!data.tailOnly,bottom:$('#scroll').scrollHeight-$('#scroll').clientHeight-a.scroll<10})
 if(anchors.size>80)anchors.delete(anchors.keys().next().value)
}
function reposition(keep){
 if(keep||syncing||jumpTo||!anchors.has(skey()))return
 const a=anchors.get(skey())
 if(a.bottom&&mode!=='files')latest()
 else restore(a)
}
window.studio={hasReadingPosition:()=>[...anchors].some(([k,a])=>k.startsWith(current.id+"|")&&!a.tail&&!a.bottom),latest,loading,ready,remember,reposition,
 freshView:()=>routing&&!syncing&&(!anchors.has(skey())||anchors.get(skey()).bottom)}
const oldList=list
list=function(){
 const y=$('#threads').scrollTop
 oldList()
 for(const row of all('.row')){
   if(updated.has(row.dataset.id))row.classList.add('changed')
   const sub=row.querySelector('.sub')
   sub.textContent=sub.textContent.split(/\s+·\s+/).slice(1).join('  ·  ')
 }
 $('#threads').scrollTop=y
}
$('#filter').oninput=()=>{list();$('#threads').scrollTop=0}
$('#vendor').onchange=$('#scope').onchange=()=>{list();$('#threads').scrollTop=0}
function mark(){
 news.textContent=unread?unread+' 条新回复':''
 bottom.classList.toggle('has-news',!!unread)
 if(unread)bottom.hidden=false
}
const baseBottom=updateBottom
updateBottom=function(){
 baseBottom()
 const s=$('#scroll')
 if(s.scrollHeight-s.clientHeight-s.scrollTop<8&&!deferred)unread=0
 mark()
}
$('#scroll').onscroll=updateBottom
bottom.onclick=()=>{
 if(deferred){$('#cancel').click();getSelection()?.removeAllRanges();resume()}
 unread=0;mark();latest();updateBottom()
}
let queuedList=null,idleTimer
function paintList(){
 if(!queuedList)return
 if(mouseBusy||shield)return
 const old=$('#threads').scrollTop,oldRows=all('.row')
 const first=oldRows.find(r=>r.offsetTop>=old)
 const delta=first?.offsetTop-old
 rows=queuedList;queuedList=null
 list()
 if(old>0&&first){
  const row=all('.row').find(r=>r.dataset.id===first.dataset.id)
  if(row)$('#threads').scrollTop=row.offsetTop-delta
 }
}
$('#threads').addEventListener('pointerenter',()=>mouseBusy=true)
$('#threads').addEventListener('pointerleave',()=>{mouseBusy=false;clearTimeout(idleTimer);idleTimer=setTimeout(paintList,310)})
window.liveList=d=>{
 if(shield||!d.rows||routing||!current||!data)return
 const old=new Map(rows.map(r=>[r.id,r.ts])),listed=new Map(all('.row').map(e=>[e.dataset.id,e]))
 let listChange=d.rows.length!==rows.length
 for(const r of d.rows){
  if(!old.has(r.id)||old.get(r.id)!==r.ts)listChange=true
  if(r.id!==current.id&&r.ts>(old.get(r.id)||0)&&!r.archived){
   updated.add(r.id)
   const el=listed.get(r.id);if(el)el.classList.add('changed')
  }
 }
 const now=d.rows.find(r=>r.id===current.id)
 if(d.periods)periodData=d.periods
 const needs=now&&(now.ts!==current.ts||now.total!==current.total||Date.now()-loadedAt>60000||waiting)
 if(now){current=now;$('#heading b').textContent=now.title;$('#heading .sub span').textContent=compact(now.total)+' Token';$('#usage span').textContent=compact(now.total)}
 if(listChange||waiting){queuedList=d.rows;paintList()}
 waiting=false
 if(needs)call('syncDetail',current.id)
 else if(!$('#meter').hidden)drawDashboard()
}
function relevant(m){return m.role!=='user'&&!m.progress&&!m.dispatch}
function blocked(){return shield||!$('#searchbar').hidden||!!String(getSelection()).trim()}
function resume(){
 if(!deferred||blocked())return
 const [key,d]=deferred;deferred=null;window.liveDetail(key,d)
}
document.addEventListener('selectionchange',()=>{if(deferred&&!blocked())resume()})
$('#cancel').addEventListener('click',resume)
window.liveDetail=(key,d)=>{
 if(key!==current?.id||!data||d.error||routing)return
 const prev=data.messages, next=d.messages
 const n=next.slice(prev.length).filter(relevant).length
 if(blocked()){deferred=[key,d];unread=Math.max(unread,n);mark();return}
 const anchor=point(),sc=$('#scroll'),isBottom=sc.scrollHeight-sc.clientHeight-anchor.scroll<32
 const same=next.length===prev.length&&prev.every((m,i)=>m.ts===next[i].ts&&m.body===next[i].body)
 const stamp=Date.now();loadedAt=stamp
 if(same&&data.calls===d.calls&&data.related?.length===d.related?.length){data.trend=d.trend;drawDashboard();return}
 const oldMap=new Map(all('.msg').map(el=>[el.message.uiKey,el]))
 syncing=true;preferred=mode;positions[mode]=anchor.scroll
 window.studio.reuse=oldMap
 try{receive(key,d,false)}finally{syncing=false;window.studio.reuse=null}
 const added=[]
 for(const node of all('.msg')){
   const old=oldMap.get(node.message.uiKey)
   if(old!==node)added.push(node)
 }
 if(isBottom&&mode==='dialog'){
   if(n)latest();else sc.scrollTop=sc.scrollHeight
   for(const el of added.slice(-2))run(el,[{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],220)
 }else{restore(anchor);unread+=n}
 updateBottom()
}
$('#refresh').onclick=()=>{
 if(!current||!data)return call('load','list')
 waiting=true
 run($('#refresh svg'),[{transform:'rotate(0)'},{transform:'rotate(360deg)'}],460)
 call('syncList','list')
}
// Animate one indicator between the selected segments. Reconstruct its last
// on-screen rectangle when another click interrupts the movement.
const slideJobs=new WeakMap(),sequences=new Map()
function segment(box){
 const b=box?.querySelector('button.on');if(!b)return null
 return {rect:b.getBoundingClientRect(),button:b}
}
function slide(before,box){
 const dest=segment(box)
 if(!active||!dest||!before||before.width===0||dest.rect.width===0)return
 const r=dest.rect
 if(Math.abs(before.left-r.left)<1&&Math.abs(before.width-r.width)<1)return
 const moving=slideJobs.get(box)
 if(moving){moving.node.remove();moving.fx?.cancel()}
 const chip=put(box,'i','sliding-pill')
 const parent=box.getBoundingClientRect()
 chip.style.left=(r.left-parent.left+box.scrollLeft)+'px'
 chip.style.top=(r.top-parent.top)+'px';chip.style.width=r.width+'px';chip.style.height=r.height+'px'
 box.classList.add('sliding')
 const fx=run(chip,[
    {transform:'translateX('+(before.left-r.left)+'px) scaleX('+before.width/r.width+')'},
    {transform:'translateX('+Math.sign(r.left-before.left)*1.35+'px) scaleX(1.015)',offset:.73},
    {transform:'none'}
 ],285,{easing:'cubic-bezier(.25,.54,.25,1)'})
 slideJobs.set(box,{node:chip,fx})
 const done=()=>{chip.remove();if(slideJobs.get(box)?.node===chip){slideJobs.delete(box);box.classList.remove('sliding')}}
 if(fx)fx.finished.then(done,done);else done()
}
let closing=null
const oldPanel=panelState
panelState=function(on,scope){
 const el=$('#meter')
 if(closing){const x=closing;closing=null;x.cancel()}
 if(!on&&active&&!el.hidden&&!scope&&!document.hidden){
   const fx=closing=run(el,[{opacity:1,transform:'none'},{opacity:0,transform:'scale(.965) translateY(-4px)'}],115,{easing:'cubic-bezier(.4,0,1,1)'})
   if(fx){
     const done=()=>{if(closing===fx){closing=null;oldPanel(false)}}
     fx.finished.then(done,done);return
   }
 }
 oldPanel(on,scope)
 if(on){
   run(el,[{transform:'scale(.92) translateY(-5px)'},{transform:'none'}],255,{easing:'cubic-bezier(.24,.82,.23,1)'})
   const reveal=(selector,from,ms,delay)=>run(el.querySelector(selector),[from,{transform:'none',opacity:1}],ms,{delay,fill:'backwards'})
   reveal('.hero',{opacity:.24,transform:'translateY(4px)'},174,12)
   reveal('.ring svg',{opacity:.28,transform:'rotate(-12deg) scale(.83)'},235,45)
   reveal('.legend',{opacity:.35,transform:'translateY(3px)'},190,45)
   reveal('.plot',{opacity:.31,transform:'scaleY(.14)'},235,81)
 }
}
$('#usage').onclick=()=>panelState(!!closing||$('#meter').hidden)
const filters=$('.selects')
filters.hidden=true
const drawer=btn($('.search'),'ListFilter','筛选来源和日期',()=>{})
drawer.id='filterButton'
drawer.setAttribute('aria-expanded','false')
drawer.onclick=e=>{
 e.preventDefault()
 filters.hidden=!filters.hidden
 drawer.setAttribute('aria-expanded',String(!filters.hidden))
 if(!filters.hidden)run(filters,[{opacity:0,transform:'translateY(-4px)'},{opacity:1,transform:'none'}],190)
}
for(const field of [$('#scope'),$('#vendor')])field.addEventListener('change',()=>drawer.classList.toggle('active',$('#scope').value!=='all'||!!$('#vendor').value))
let travel=0,tail=0,committed=false
$('main').addEventListener('wheel',e=>{
 if(e.target.closest('#meter,#models,pre,table,.code-frame')||shield||!data||e.ctrlKey||Math.abs(e.deltaX)<Math.abs(e.deltaY)*1.7)return
 if(!e.deltaX)return
 const t=performance.now()
 if(t-tail>220){travel=0;committed=false}
 tail=t
 if(committed)return
 const mul=e.deltaMode===1?14:1
 travel+=e.deltaX*mul
 if(Math.abs(travel)<Math.min(170,$('main').clientWidth*.34))return
 const options=all('header .tabs button').filter(b=>!b.hidden)
 const next=options[options.findIndex(b=>b.classList.contains('on'))+Math.sign(travel)]
 if(next){committed=true;next.click()}
},{passive:true})
const toggleSidebar=$('#collapse').onclick
$('#collapse').onclick=()=>{
 const a=point(),main=$('main'),x=main.getBoundingClientRect().left
 toggleSidebar();restore(a)
 const diff=x-main.getBoundingClientRect().left
 run(main,[{transform:'translateX('+Math.sign(diff)*12+'px)'},{transform:'translateX(0)'}],275)
 if(!body.classList.contains('noside'))run($('aside'),[{opacity:.15,transform:'translateX(-18px)'},{opacity:1,transform:'none'}],255)
}
function expand(d){
 const open=!d.open
 const old=d.getBoundingClientRect().bottom
 d.open=open
 const delta=old-d.getBoundingClientRect().bottom
 if(open)run(d,[{opacity:.48,transform:'translateY(-4px)'},{opacity:1,transform:'none'}],225)
 const edge=$('#scroll').getBoundingClientRect().bottom
 let sibling=d.nextElementSibling
 for(let i=0;sibling&&i<4;i++,sibling=sibling.nextElementSibling){
   if(sibling.getBoundingClientRect().top>edge)break
   run(sibling,[{opacity:1,transform:'translateY('+Math.max(-32,Math.min(32,delta))+'px)'},{opacity:1,transform:'none'}],185)
 }
 updateBottom()
}
document.addEventListener('click',e=>{
 const target=e.target.closest('button,summary')
 if(!target||!active)return
 if(target.tagName==='SUMMARY'){
  e.preventDefault()
  let d=target.parentElement
  expand(d);return
 }
 const box=target.closest('.tabs,#models')
 if(box){
   const area=box.closest('#meter')?'#meter .tabs':box.id?'#'+box.id:'header .tabs'
   const stamp=(sequences.get(area)||0)+1;sequences.set(area,stamp)
   const before=box.querySelector('.sliding-pill')?.getBoundingClientRect()||segment(box)?.rect
   requestAnimationFrame(()=>{
     if(stamp!==sequences.get(area))return
     const finalBox=$(area)
     if(!finalBox)return
     slide(before,finalBox)
     if(area!=='#meter .tabs'&&!routing)enterPage(true)
   })
 }
 if(target.classList.contains('row')){
   const prior=$('.row.on')
   if(prior&&prior!==target){
     const a=prior.getBoundingClientRect(),b=target.getBoundingClientRect()
     const cy=b.y+b.height/2,oy=a.y+a.height/2,limit=$('#threads').getBoundingClientRect()
     if(cy>=limit.top+12&&cy<=limit.bottom-12)call('rail',[(oy>=limit.top+12&&oy<=limit.bottom-12&&Math.abs(oy-cy)<360)?oy:cy,cy,target.dataset.tool].join(','))
     run(target.querySelector('.avatar'),[{transform:'scale(.94)'},{transform:'scale(1.065)',offset:.42},{transform:'scale(1)'}],250)
   }
 }
 if(target.classList.contains('more')&&target.closest('.bubble')){
    const b=target.closest('.bubble')
    requestAnimationFrame(()=>{if(b.isConnected)run(b.querySelector('.prose'),[{opacity:.54,transform:'translateY(-5px)'},{opacity:1,transform:'none'}],220)})
 }
},true)
document.addEventListener('keydown',e=>{
 if((e.metaKey||e.ctrlKey)&&['+','=','-','0'].includes(e.key)){
  e.preventDefault()
  const value=parseFloat(getComputedStyle(body).getPropertyValue('--reading-size'))||15.5
  call('font',String(e.key==='0'?15.5:value+(e.key==='-'?-1:1)))
 }
})
})()
