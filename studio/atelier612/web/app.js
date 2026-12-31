// A single document observer releases detached portraits, including
// cards removed as a group when switching layouts or closing a reader.
const hudPortraitCleanup=new Map()
const hudPortraitObserver=new MutationObserver(records=>{
 if(!records.some(r=>r.removedNodes.length))return
 for(const [node,dispose] of hudPortraitCleanup)if(!node.isConnected)dispose()
})
function hudBoardOrbit(node,index,name,identified,state,avatarKey){
 const badge=document.createElement('b'),canvas=document.createElement('canvas')
 const pixels=node.closest('#nodeLayer')?108:192
 canvas.width=canvas.height=pixels;canvas.setAttribute('aria-hidden','true')
 node.append(canvas,badge)
 // Side panels run in about:blank. Prefer the host's packed artwork; only
 // request a missing image from the authenticated local HUD origin.
 badge.setAttribute('aria-hidden','true')
 badge.style.borderRadius='50%'
 badge.style.overflow='hidden'
 const core=document.createElement('span')
 core.style.cssText='display:block;width:68%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 35% 29%,#fff9,transparent 38%),var(--tone,currentColor);box-shadow:inset 0 0 0 1px #fff4'
 badge.append(core)
 const boot=window.__HUD_BOOT__||window.__HUDCHAT_SHIM__||{}
 const mark=identified?['gemini','antigravity','claude','dsh-flash','dot-coordinator','chatgpt'][index]:
   /grok/i.test(name)?'grok':/cursor/i.test(name)?'cursor':/alma/i.test(name)?'alma':'hud-main'
 const key=/^[a-z0-9_-]+\.png$/i.test(avatarKey||'')?avatarKey:mark+'.png'
 const embedded=window.__HUD_AVATARS__||{}
 const assets=[window.boardMarks?.[key.slice(0,-4)],embedded[key],window.boardMarks?.[mark],embedded[mark+'.png']].filter(Boolean)
 const auth=state.token||boot.token
 if(auth)try{
   const u=new URL(state.baseOrigin||boot.apiBase||location.origin)
   if(u.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(u.hostname)){
     for(const file of new Set([key,mark+'.png'])){
       const url=new URL('/avatars/'+file,u.origin)
       url.searchParams.set('token',auth)
       assets.push(url.href)
     }
   }
 }catch{}
 const image=new Image()
 image.alt='';image.draggable=false;image.referrerPolicy='no-referrer'
 image.onload=()=>{if(image.naturalWidth&&badge.parentNode===node)badge.replaceChildren(image)}
 const load=()=>{const src=assets.shift();if(src)image.src=src}
 image.onerror=load
 load()
 const g=canvas.getContext('2d'),tau=2*Math.PI,{cos,sin,pow,abs,max,min}=Math
 g.setTransform(pixels/80,0,0,pixels/80,pixels/2,pixels/2)
 g.lineCap=g.lineJoin='round'
 const clamp=t=>min(1,max(0,t)),smooth=t=>clamp(t)**2*(3-2*clamp(t))
 const xy=(a,r)=>[r*cos(a),r*sin(a)]
 let color='',light='',tint='',shine='',mode='',from=.1,target=1,power=0,clock=0,started=0,last=0,raf=0,ratio=0,oldRatio=0,ratioAt=0,seen=true,popped=0
 const card=node.closest('.odMember,.miniFace'),board=node.closest('.orbitDesk,#pane-flow'),mq=matchMedia('(prefers-reduced-motion:reduce)')
 const allowed=()=>state.motion!=='off'&&!document.hidden&&document.body.dataset.power==='ac'&&!mq.matches
 let enhanced=true
 const active=()=>enhanced&&allowed()&&board.dataset.paused!=='1'&&seen
 const line=(a,w=1,c=color)=>{g.globalAlpha=clamp(a);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
 const arc=(r,start,span,a,w=1,c=color)=>{if(span<=0)return;g.beginPath();g.arc(0,0,r,start,start+span);line(a,w,c)}
 const dot=(x,y,r,a,c=color)=>{g.globalAlpha=clamp(a);g.fillStyle=c;g.beginPath();g.arc(x,y,max(.01,r),0,tau);g.fill()}
 function star(x,y,r,a){
  g.beginPath()
  for(let j=0;j<8;j++){let [u,v]=xy(j*tau/8,j%2?r*.29:r);g.lineTo(x+u,y+v)}
  g.closePath();g.fillStyle=light;g.globalAlpha=clamp(a);g.fill()
 }
 function curve(fn,a,width,c=color,end=1){
  g.beginPath()
  for(let j=0;j<=92;j++)g.lineTo(...fn(j*tau/92*end))
  line(a,width,c)
 }
 function comet(t,r,len,a,w){
  for(let k=0;k<24;k++){let j=k/24;arc(r,t-len*(1-j),len/24+.005,a*j*j,w*(.24+.76*j))}
  dot(...xy(t,r),w*.65,a,light)
 }
 // Neon: four-point light crosses a pair of inclined orbits.
 function neon(t,q,u){
  for(let i=0;i<2;i++){
   g.save();g.rotate((i?.59:-.59)+.12*sin(t))
   const f=a=>[cos(a)*34,sin(a)*(24+u)]
   curve(f,q*.68,1.2,color,u)
   const [x,y]=f((i?-1:1)*t+i*2+u*.8)
   dot(x,y,5,q*.15);star(x,y,(i?3:5)+sin(t*3),q)
   g.restore()
  }
  arc(26,0,tau,.2*q)
 }
 // Carbon: an aperture of three opposed, rotating facets.
 function carbon(t,q,u){
  for(let i=0;i<3;i++){
   g.save();g.rotate(i*tau/3-t*.48)
   const k=3*sin(2*t+i*.7)
   g.beginPath();g.moveTo(21,-12);g.quadraticCurveTo(36+k,-3,24,17);g.quadraticCurveTo(39+k,0,24,-17);g.closePath()
   g.fillStyle=color;g.globalAlpha=q*.55;g.fill();line(.95*q,1.15,light)
   arc(33,-.85,1.42*u,.66*q,1.6)
   dot(...xy(.63,33),1.6,q,light);g.restore()
  }
 }
 // Claude: two continuous silk contours share a travelling fold.
 function silk(t,q,u){
  for(let j=0;j<4;j++){
   const f=a=>xy(a,28+u*(3.1*sin(a*4-t*1.6+j*.58)+2.8*cos(a*2+t*.7+j*.24)))
   curve(f,q*[.95,.49,.34,.82][j],j===0?1.9:1.05,j===3?light:color)
  }
 }
 // DeepSeek: a crest moves up through three ripples and dissipates.
 function tide(t,q,u){
  for(let j=0;j<3;j++){
   const v=((t/tau)*1.08+j/3)%1,r=22+v*14
   curve(a=>xy(a,r+u*1.4*sin(3*a-t+j)),q*sin(v*Math.PI)*(1-v*.6),1.9-v*.9)
  }
  comet(-t+2.1,27,2.35,q,2.4)
 }
 // Dot: satellites gather in groups and then spread out.
 function beads(t,q,u){
  for(let j=0;j<22;j++){
   const a=j*tau/22,beat=.5+.5*cos(a*3-t*2),k=smooth((u-j/40)*2.2)
   dot(...xy(a+t*.25,27+4*beat),(.85+1.6*beat)*k,q*(.4+.6*beat),j%7===0?light:color)
  }
  arc(23,0,tau*u,q*.44,1)
 }
 // Codex: counter-rotating paired sweeps against a calibrated rim.
 function compass(t,q,u){
  for(let j=0;j<32;j++){
   const a=j*tau/32
   g.beginPath();g.moveTo(...xy(a,j%4?31:29));g.lineTo(...xy(a,33));line(q*(j%4?.32:.9),1.3)
  }
  comet(t,26,3.8*u,q,3.3);comet(-t*.72+3,30,2.5*u,q*.94,2.5)
  arc(23,t+1.1,1.05*u,q*.82,1.25,light)
 }
 const sequences=[neon,carbon,silk,tide,beads,compass]
 function render(now){
  raf=0
  if(!node.isConnected||!seen||document.hidden)return
  const animate=active(),paused=board.dataset.paused==='1'
  // The resting orbit travels at 6.5% of the active speed.
  const frameInterval=mode==='run'||now-started<1150||now-ratioAt<900?32:mode==='hold'?65:120
  if(animate&&last&&now-last<frameInterval){raf=requestAnimationFrame(render);return}
  const dt=last?min(Math.max(65,frameInterval+16),now-last):0;last=now
  if(animate)clock+=dt*(mode==='run'?1:mode==='hold'?.24:.065)
  const q=allowed()?smooth((now-started)/[890,970,1120,1040,980,950][index]):1
  power=from+(target-from)*q
  const t=clock*tau/[3250,4600,3740,3350,4650,2950][index]+index*1.41
  const k=allowed()?smooth((now-ratioAt)/780):1
  const filled=oldRatio+(ratio-oldRatio)*k
  g.clearRect(-40,-40,80,80)
  dot(0,0,39,.6*power,shine)
  arc(21.3,0,tau,.21,1.3)
  arc(21.3,-Math.PI/2,tau*filled,.92,1.7,mode==='issue'?'#df965f':color)
  g.save()
  const d=1-power
  const scales=[1-.26*d,1+.12*d,1-.19*d,1-.14*d,1-.12*d,1-.16*d]
  g.scale(scales[index],scales[index])
  g.rotate([.7,-.55,.18,-.36,.25,-.9][index]*d)
  sequences[index](t,mode==='issue'?0:power,power)
  g.restore()
  if(mode==='issue'){for(let j=0;j<3;j++)arc(25,j*tau/3,1.72,.87,2,'#e89b60')}
  if(popped&&animate){
   const r=clamp((now-popped)/880)
   arc(22+14*smooth(r),-1.57,tau*sin(r*Math.PI),.75*sin(r*Math.PI),1.6,light)
  }
  if(animate)raf=requestAnimationFrame(render)
 }
 function refresh(){
  if(!node.isConnected)return
  cancelAnimationFrame(raf)
  enhanced=!document.body.matches('.still,.studio-still')&&hudPrefRead('studio-v2-live')!=='off'
  const css=getComputedStyle(card)
  color=css.getPropertyValue('--tone').trim()||'#c9a77c'
  light=document.body.matches('[data-olio],.dark,[data-theme=dark]')?'#fff3df':color
  shine=g.createRadialGradient(0,0,16,0,0,39)
  shine.addColorStop(0,color+'00');shine.addColorStop(.53,color+'65');shine.addColorStop(1,color+'00')
  last=0;render(performance.now())
 }
 function set(state,value){
  if(state===mode&&ratio===value)return
  const now=performance.now()
  if(value!==ratio){oldRatio=ratio;ratio=value;ratioAt=now;if(ratio>oldRatio&&mode)popped=now}
  if(mode!==state){from=power;mode=state;target=state==='run'?1:state==='hold'?.46:state==='issue'?0:.16;started=now}
  refresh()
 }
 const observer=new IntersectionObserver(([e])=>{seen=e.isIntersecting;refresh()})
 observer.observe(node)
 const changes=new MutationObserver(refresh)
 changes.observe(document.body,{attributes:true,attributeFilter:['data-power','data-olio','data-theme','class']})
 changes.observe(board,{attributes:true,attributeFilter:['data-paused']})
 if(!hudPortraitCleanup.size)hudPortraitObserver.observe(document.body,{childList:true,subtree:true})
 hudPortraitCleanup.set(node,destroy)
 function destroy(){cancelAnimationFrame(raf);observer.disconnect();changes.disconnect();hudPortraitCleanup.delete(node);if(!hudPortraitCleanup.size)hudPortraitObserver.disconnect();document.removeEventListener('visibilitychange',refresh);mq.removeEventListener('change',refresh)}
 document.addEventListener('visibilitychange',refresh);mq.addEventListener('change',refresh)
 return {set,destroy}
}
const hudBoardVoices=[
 [/neon|gemini(?!.*carbon)/i,'#70d8eb','#096789','星','2 6','rotate(3deg) translateY(-19px) scale(.83)'],
 [/carbon/i,'#cda6ff','#7141a3','棱','10 4 3 5','perspective(450px) rotateX(-64deg) scale(.9)'],
 [/claude|sonnet|opus/i,'#ffb397','#99422c','绢','27 7','translateX(20px) skewX(-7deg) scaleX(.82)'],
 [/deepseek|flash/i,'#9fc1ff','#315bb3','波','5 4 5 12','scale(1.055) translateY(-3px)'],
 [/豆特|\bdot\b/i,'#f3cb81','#88530c','环','3 3 12 5','scale(.58) rotate(-4deg)'],
 [/codex|gpt|astra/i,'#82dfc4','#146c56','束','17 3 4 5','translateX(-22px) scaleX(.62)']]
// Size from the reading column, never the screen or the number of providers.
function hudFitBoard(board,grid){
 let count=0,scheduled=false,prior='',mounted=false
 const pane=board.closest('#pane-workboard')
 const fit=()=>{
   scheduled=false
   if(!board.isConnected){if(mounted){observer.disconnect();guard.disconnect()}return}
   mounted=true
   const width=board.clientWidth
   if(!width||!count)return
   const lens=board.querySelector(':scope > .ovShell:not([hidden])')
   const height=(pane?.clientHeight||innerHeight)-118-(lens?.offsetHeight||0)
   const floor=count>4?178:count>2?208:247
   const max=Math.max(1,Math.min(6,count,Math.floor((width+9)/(floor+9))))
   let cols=Math.min(max,Math.max(1,Math.ceil(width/395)))
   // Prefer balanced lines. Use the additional column when it saves a row.
   const want=Math.max(1,Math.floor((height+10)/191))
   if(count<=3||Math.ceil(count/cols)>want)cols=max
   if(count>cols)cols=Math.ceil(count/Math.ceil(count/cols))
   cols=Math.min(max,cols)
   const rows=Math.ceil(count/cols),cell=(width-(cols-1)*10)/cols
   const budget=height/rows
   const density=count<=2&&budget>=226&&cell>=278?'roomy':
      (budget<144&&count>2)||cell<207?'tight':
      budget<196||cell<266||count>=6?'compact':'normal'
   const lines=budget>=158?2:1
   const dense=density==='tight'&&cell>=260
   const signature=[cols,density,cell<250,cell<310,lines,dense].join(':')
   if(signature===prior)return
   prior=signature
   board.style.setProperty('--fit-columns',String(cols))
   board.dataset.fit=density
   board.style.setProperty('--fit-lines',density==='tight'?String(lines):'2')
   board.toggleAttribute('data-dense-row',dense)
   board.toggleAttribute('data-smallcard',cell<250)
   board.toggleAttribute('data-no-wave',cell<310)
 }
 const request=()=>{if(!scheduled){scheduled=true;requestAnimationFrame(fit)}}
 const observer=new ResizeObserver(request)
 observer.observe(board)
 if(pane)observer.observe(pane)
 // An observer on a persistent page must release a board removed on navigation.
 const guard=new MutationObserver(()=>{if(!board.isConnected){observer.disconnect();guard.disconnect()}})
 guard.observe(pane||board.parentNode||board,{childList:true})
 grid.addEventListener('click',event=>{
  const task=event.target.closest('.odTask')
  if(!task||!task.hasAttribute('data-foldable')||getSelection()?.toString())return
  task.setAttribute('aria-expanded',String(task.getAttribute('aria-expanded')!=='true'))
 })
 grid.addEventListener('keydown',event=>{
   if((event.key==='Enter'||event.key===' ')&&event.target.matches('.odTask[data-foldable]')){
     event.preventDefault();event.target.click()
   }
 })
 return n=>{if(count!==n){count=n;request()}}
}

function createHUDWorkboard(root, state, graphMode=false){
const preferences=state
// Workbench progress is derived from observable receipts, never elapsed time.
function odClocks(board,cards,add){
 let timer,opened
 const host=board
 host.addEventListener('click',e=>{if(opened&&!opened.btn.contains(e.target)&&!opened.list.contains(e.target))opened.close()},true)
 board.closest('dialog')?.addEventListener('cancel',e=>{if(opened&&board.isConnected){e.preventDefault();opened.close()}},{signal:(()=>{const a=new AbortController();new MutationObserver((_,obs)=>{if(!board.isConnected){a.abort();obs.disconnect()}}).observe(board.closest('dialog'),{childList:true,subtree:true});return a.signal})()})
 host.addEventListener('keydown',e=>{if(e.key==='Escape'&&opened){e.preventDefault();e.stopImmediatePropagation();opened.close()}},true)
 const fmt=v=>v==null?'—':v<1000?'<1 秒':(v>=36e5?Math.floor(v/36e5)+':':'')+[Math.floor(v/60000)%60,Math.floor(v/1000)%60].map(x=>String(x).padStart(2,'0')).join(':')
 // Keep live telemetry outside the board's layout signature. Only the open
 // member requests new readings; closed cards still follow ordinary deltas.
 const count=n=>{
   if(!Number.isFinite(n)||n<0)return '—'
   if(n<1000)return String(Math.round(n))
   let scale=n>=1e9?3:n>=1e6?2:1
   if(scale<3&&n/1000**scale>=999.95)scale++
   return String(+(n/1000**scale).toFixed(1))+['','K','M','B'][scale]
 }
 const validCount=n=>Number.isSafeInteger(n)&&n>=0
 const exact=n=>validCount(n)?n.toLocaleString('en-US')+' tokens':''
 const fresh=(at,now,ms)=>Number.isFinite(at)&&at<=now&&now-at<ms
 const measured=(v,now)=>v?.live===true&&v.basis==='实时实测'&&fresh(v.sampledAt,now,6500)&&Number.isFinite(v.value)&&v.value>=0
 let loop,request,latestPaint
 function stopRead(){
   clearTimeout(loop);request?.abort();request=null
 }
 async function readOpen(){
   const c=opened
   if(!c||!board.isConnected||c.list.hidden)return
   const id=c.session
   if(!id||!c.active||c.btn.closest('[hidden]')||document.hidden||document.body.matches('.locked,.protected')||window.hudHistoryPaused){
     c.fast=null;c.baseline=null
   }else{
     const auth=state.token||window.__HUDCHAT_SHIM__?.token
     const origin=state.baseOrigin||window.__HUD_BOOT__?.apiBase||''
     if(!auth)return
     const guard=request=new AbortController()
     try{
       const res=await fetch(origin+'/api/workboard-meter',{method:'POST',cache:'no-store',redirect:'error',
         headers:{'Content-Type':'application/json',Authorization:'Bearer '+auth},body:JSON.stringify({id}),
         signal:AbortSignal.any([guard.signal,AbortSignal.timeout(3000)])})
       if(!res.ok)throw Error('meter')
       const payload=await res.json()
       if(guard.signal.aborted||opened!==c||c.session!==id||!c.active||!board.isConnected)return
       if(payload.id!==id||payload.sample&&payload.sample.id!==id)throw Error('scope')
       c.fast={...payload,at:Date.now()}
       latestPaint?.()
     }catch{if(!guard.signal.aborted)c.fast=null}
     finally{if(request===guard)request=null}
   }
   if(opened===c&&board.isConnected&&!c.list.hidden)loop=setTimeout(readOpen,document.hidden?3000:1000)
 }
 function reading(c,op,now){
   const f=c.active&&fresh(c.fast?.at,now,2400)?c.fast:null
   const match=u=>u?.threadId&&'alma:'+u.threadId===c.session
   const local=state.boardMeter
   const host=[local,f?.usage].filter(match).sort((a,b)=>b.at-a.at)[0]
   const usable=host&&fresh(host.at,now,host.basis==='工作台实测'?6500:2500)
   const streaming=usable&&host.state==='streaming'
   let n=op?.sessionTokens,approx=false
   if(validCount(f?.sample?.total))n=f.sample.total
   if((usable||!validCount(n))&&validCount(host?.total)){
     n=host.total;approx=!!(host.estimated||host.partial)
   }
   const graph=[op?.speed,f?.sample?.speed].filter(x=>measured(x,now)).sort((a,b)=>b.sampledAt-a.sampledAt)[0]
   let v=null,est=false
   if(c.active&&!(usable&&!streaming)){
     if(streaming&&Number.isFinite(host.rate)&&host.rate>=0){v=host.rate;est=host.estimated&&!host.measured}
     else if(graph)v=graph.value
     else if(streaming&&Number.isFinite(host.estimate)&&host.estimate>=0){v=host.estimate;est=true}
   }
   if(!validCount(n))n=null
   const speed=v==null?'—':(est?'≈':'')+v.toFixed(1)
   return {n,approx,speed,v}
 }

 const rate=(n,d)=>n!=null&&d>0?+(1000*n/d).toFixed(1):'—'
 return function sync(rows,s={}){
  clearInterval(timer)
  function paint(){
   if(s.graphMode&&(document.body.dataset.view!=='flow'||document.body.dataset.flowLayout==='vertical'))return false
   if(document.hidden&&board.isConnected)return true
   if(opened&&!opened.btn.isConnected)opened.close();if(!board.isConnected&&timer){clearInterval(timer);timer=null;return false}
   let running=false
   const now=s.now??Date.now()
   rows.forEach((p,i)=>{
    const c=cards.get(p.id);if(!c)return
    if(!c.clock){
     const ring=c.box.querySelector('.odRing')
     const box=add(c.box,'div','otRows'),btn=add(ring,'button','otBtn'),watch=add(btn,'span','otWatch'),use=document.createElement('span')
     btn.type='button';box.hidden=true;btn.setAttribute('aria-expanded','false')
     box.id='timer-'+Math.random().toString(36).slice(2);btn.setAttribute('aria-controls',box.id)
     c.list.before(box);c.clock={btn,watch,use,list:box}
     let pinned=false,leave
     function close(){if(opened===c.clock){stopRead();c.clock.fast=null;c.clock.baseline=null}clearTimeout(leave);pinned=false;box.hidden=true;btn.setAttribute('aria-expanded','false');btn.setAttribute('aria-pressed','false');if(opened===c.clock)opened=null}
     function show(){clearTimeout(leave);if(opened===c.clock)return
       opened?.close();opened=c.clock;box.hidden=false;btn.setAttribute('aria-expanded','true');latestPaint?.();readOpen()
     }
     c.clock.close=close
     const hideSoon=()=>{clearTimeout(leave);if(!pinned)leave=setTimeout(close,180)}
     btn.onpointerenter=e=>{if(e.pointerType!=='touch'&&!opened?.btn.matches('[aria-pressed=true]'))show()}
     btn.onpointerleave=hideSoon;box.onpointerenter=()=>clearTimeout(leave);box.onpointerleave=hideSoon
     btn.onfocus=()=>{if(btn.matches(':focus-visible'))show()};btn.onblur=()=>{if(!pinned)close()}
     btn.onclick=()=>{if(pinned)return close();show();pinned=true;btn.setAttribute('aria-pressed','true')}
     watch.innerHTML='<svg viewBox="0 0 54 54"><circle cx="27" cy="27" r="24" opacity=".26"/><g transform="rotate(-90 27 27)"></g><path d="M27 27L27 11" stroke-width="5"/><circle cx="27" cy="27" r="3" fill="currentColor"/><path d="M12 34A17 17 0 1 1 42 34" stroke-width="2.5" opacity=".62"/></svg>'
     use.className='otUse'
     use.innerHTML='<svg viewBox="0 0 54 16"><path/><g/></svg>'
    }
    const {btn,watch,use,list}=c.clock
    if(s.graphMode){
     if(!c.reading){
      const meter=add(c.box,'div','mapReading')
      c.reading={time:add(meter,'time',''),speed:add(meter,'span',''),amount:add(meter,'em','num')}
     }
     const {time,speed,amount}=c.reading
     const text=p.active&&s.ops[i].at>0&&s.ops[i].at<=now?fmt(now-s.ops[i].at):p.elapsed
     if(time.textContent!==text)time.textContent=text
     if(speed.textContent!==p.speed)speed.textContent=p.speed
     if(amount.dataset.original!==p.usage){
      amount.dataset.original=p.usage;amount.dataset.originalTitle=p.fullUsage
      amount.textContent=p.usage;amount.title=p.fullUsage
     }
    }
    const coord=p.sourceIndex===-1||i>=s.size||p.id&&p.id===s.coord
    const ops=Object.entries(s.graphMode?{node:s.ops[i]}:s.ops||{}).filter(([,o])=>o&&!o.private&&!o.privateNote&&o.visibility!=='private'&&!o.withdrawn&&!o.outdated&&(o.i===(p.sourceIndex??i)||coord&&o.i===-1)).sort((a,b)=>a[1].at-b[1].at)
    const data=ops.map(([id,o])=>{
     const post=s.posts?.find(x=>x.op===id),start=o.at>0?+o.at:null
     const end=+o.ended||+post?.at||0
     const live=!!(s.active&&start&&start<=now&&!end&&!post&&['sent','submitted','waiting','running','waiting-check'].includes(o.state))
     running||=live
     const d=start&&(live||end>=start)?(live?now:end)-start:null
     const n=Number.isSafeInteger(o.tokens)&&o.tokens>=0?o.tokens:null
     const name=o.name||({'-1':'拆分问题','-2':'整理议题',0:'独立首稿',1:'交叉复核',2:'定向回应',3:'汇总'})[o.stage]||'步骤 '+o.stage
     return {name,live,d,n,stage:o.stage}
    })
    const current=data.filter(x=>x.live).at(-1)||data.filter(x=>x.d!=null).at(-1)||data.at(-1)
    const sum=k=>data.some(x=>x[k]!=null)?data.reduce((a,x)=>a+(x[k]??0),0):null
    const total=sum('d'),tokens=sum('n'),partial=data.some(x=>x.n==null)&&tokens!=null
    const label=(s.allBoard&&!p.active?'已观察等待 ':current?.live?'进行中 ':current?'最近 ':'本步 ')+fmt(current?.d)+'　累计 '+fmt(total)+(total!=null&&data.some(x=>x.d==null)?'*':'')
    const op=ops.at(-1)?.[1],clock=c.clock
    if(clock.session!==(op?.sessionId||(p.room&&p.round?p.id:null))){clock.fast=null;clock.baseline=null}
    clock.session=op?.sessionId||(p.room&&p.round?p.id:null)
    clock.active=!!(p.active&&s.active&&s.now==null)
    if(!clock.active){clock.fast=null;clock.baseline=null}
    const live=reading(clock,op,now),reported=live.n
    const usage=live.speed+' tok/s　'+count(tokens??reported)+(partial?'*':'')+' tokens'
    const tip=p.name+' · '+label+' · '+(tokens==null&&reported==null&&live.v==null?'本步用量未上报':usage)+' · 点开查看每一步'
    if(btn.getAttribute("aria-label")!==tip){
     btn.setAttribute('aria-label',tip)
     const dur=current?.d

     const NS='http://www.w3.org/2000/svg'
     const g=watch.querySelector('g');g.replaceChildren()
     let acc=0
     for(const [j,x] of data.entries())if(x.d&&total){
      const seg=document.createElementNS(NS,'circle')
      for(const [k,v] of Object.entries({cx:27,cy:27,r:24,pathLength:100,'stroke-dasharray':Math.max(.1,x.d/total*100-2)+' 100','stroke-dashoffset':-acc,opacity:.35+.65*(j+1)/data.length}))seg.setAttribute(k,v)
      g.append(seg);acc+=x.d/total*100
     }
     watch.querySelector('path').setAttribute('transform','rotate('+(dur==null?45:(dur%60000*.006))+' 27 27)')
     watch.querySelector('path').style.opacity=dur==null ? .42 : 1
     let speed=live.v??'—'
     use.querySelector('path').setAttribute('d',speed==='—'?'M5 8h16':Array.from({length:9},(_,j)=>{let h=1+Math.min(5,Math.log2(1+speed)*.62)*Math.sin(j*Math.PI/8)**2;return 'M'+(5+j*2.3)+' '+(8-h)+'v'+(2*h)}).join(''))
     const dots=use.querySelector('g');dots.replaceChildren()
     for(let j=0;j<8;j++){
      const dot=document.createElementNS(NS,'circle');dot.setAttribute('cx',31+j%4*4.5);dot.setAttribute('cy',6+4*Math.floor(j/4));dot.setAttribute('r',1.55)
      dot.setAttribute('opacity',(tokens??reported)>0&&j<Math.ceil(Math.log2(1+(tokens??reported)/100))?1:.19);dots.append(dot)
     }
    }
    const lines=data.map(x=>[x.name+(x.live?(x.name==='等待观察'?' · 等待中':' · 进行中'):''),fmt(x.d),
      x.live?'':x.n!=null&&x.d>0?'均 '+rate(x.n,x.d)+' tok/s':'',x.n==null?'':count(x.n)+' tokens',x.n])
    if(!s.allBoard&&(i<s.size||s.size==null))for(const step of p.steps)if(!data.some(x=>x.stage===step.key))lines.push([step.name,step.done?'未记录':'待开始','',''])
    if(tokens!=null&&reported!=null)lines.push(['会话累计','','',count(reported)+' tokens',reported])
    if(clock.active&&reported!=null&&opened===clock){
      if(clock.baseline==null||reported<clock.baseline)clock.baseline=reported
      const growth=reported-clock.baseline
      lines.push(['展开后新增','','',growth?'+'+count(growth)+' tokens':'0 tokens',growth])
    }
    if(s.allBoard||p.active)lines.push(['实时输出',live.speed==='—'?(clock.active?(clock.session?'等待采样':'等待回执'):'已暂停'):'',live.speed+' tok/s',''])
    const sig=JSON.stringify([lines,total,tokens,reported,live.approx])
    if(clock.sig===sig)return
    clock.sig=sig
    const cap=clock.cap??=add(list,'div','otCap')
    if(!cap.firstChild){cap.append(use);add(cap,'strong','');add(cap,'span','');add(cap,'b','')}
    const write=(el,t)=>{if(el.textContent!==t)el.textContent=t}
    write(cap.children[1],fmt(total)+(total!=null&&data.some(x=>x.d==null)?'*':''))
    write(cap.children[2],tokens==null&&reported!=null?'会话累计':s.allBoard?(p.active?'观察用时':'已观察等待'):'本轮累计')
    write(cap.children[3],tokens==null?(reported!=null?(live.approx?'≈':'')+count(reported)+' tokens':'用量未上报'):count(tokens)+(partial?'*':'')+' tokens')
    cap.children[3].title=exact(tokens??reported)
    const bar=clock.bar??=add(list,'div','otBar')
    const parts=data.filter(x=>x.d)
    while(bar.children.length>parts.length)bar.lastChild.remove()
    parts.forEach((x,j)=>{const part=bar.children[j]||add(bar,'i','');part.style.flex=x.d+' 0 0';part.style.opacity=.35+.65*(j+1)/parts.length;part.title=x.name+' '+fmt(x.d)})
    const cells=clock.cells??=[]
    while(cells.length>lines.length)cells.pop().remove()
    lines.forEach((line,j)=>{
      let row=cells[j]
      if(!row){row=cells[j]=add(list,'div','otRow');for(let k=0;k<4;k++)add(row,'span','')}
      const output=line[0]==='实时输出'
      for(let k=0;k<4;k++){
        const el=row.children[k];write(el,line[k]);el.hidden=!line[k]
        el.style.whiteSpace=k===0?'normal':'nowrap'
        if(k===2){el.style.fontWeight=output?'600':'';el.style.color=output?'var(--tone)':''}
      }
      row.children[3].title=exact(line[4]);row.classList.toggle('otLive',output)
    })
    const note=clock.note??=add(list,'small','')
    if(list.lastChild!==note)list.append(note)
    write(note,[live.approx||live.speed.startsWith('≈')?'≈ 估算':'',partial?'* 仅计已报项':'',lines.some(x=>x[2].startsWith('均 '))?'均速含等待时间':''].filter(Boolean).join(' · '))
    note.hidden=!note.textContent

   })
   return running
  }
  latestPaint=paint
  board.repaintUsage=()=>{if(opened&&board.isConnected&&!document.hidden)paint()}
  if(paint()&&s.now==null)timer=setInterval(()=>{if(!paint())clearInterval(timer)},1000)
 }
}
// Expand the live board. No independent fetch, timer, storage or dispatch.
function odLenses(board,header,grid,toggle,add){
 const modes=['vertical','canvas','orbit']
 const labels=['精读流','全景画布','星轨']
 const trigger=add(header,'button','ovKey','视图')
 trigger.type='button'
 header.insertBefore(trigger,toggle)
 const shell=add(board,'section','ovShell')
 grid.before(shell)
 shell.hidden=true
 shell.id='panel-'+Math.random().toString(36).slice(2)
 trigger.setAttribute('aria-controls',shell.id)
 trigger.setAttribute('aria-expanded','false')
 const top=add(shell,'div','ovTop')
 const bar=add(top,'div','ovTabs')
 bar.setAttribute('role','group')
 bar.setAttribute('aria-label','工作板内的思维流')
 const close=add(top,'button','ovClose','收回')
 const stage=add(shell,'div','ovStage liveFlowWindow')
 const tabs=labels.map((label,i)=>{
  const button=add(bar,'button','ovMode',label)
  button.type='button'
  button.onclick=()=>select(i)
  return button
 })
 let frame,scope='live',mode=innerWidth<540?0:1,origin
 function fit(){
  if(!frame||!stage.clientWidth)return
  const width=stage.clientWidth
  const scale=Math.min(1,width/680)
  const height=Math.max(300,Math.min(innerHeight*.57,width*.65,560))
  stage.style.height=height+'px'
  frame.style.width=width/scale+'px'
  frame.style.height=height/scale+'px'
  frame.style.transform='scale('+scale+')'
 }
 const resize=new ResizeObserver(fit)
 function select(i){
  mode=i
  tabs.forEach((button,index)=>button.setAttribute('aria-pressed',String(i===index)))
  frame?.contentWindow?.postMessage({type:'board-layout',layout:modes[i]},origin)
 }
 function load(){
  frame?.remove()
  frame=document.createElement('iframe')
  frame.title='工作板内的思维流'
  frame.referrerPolicy='no-referrer'
  const boot=window.__HUD_BOOT__||window.__HUDCHAT_SHIM__
  if(boot.sampleFlow){
   origin='*'
   frame.srcdoc=boot.sampleFlow
  }else{
   const url=new URL('/',state.baseOrigin||boot.apiBase||boot.consoleUrl||location.href)
   url.searchParams.set('token',state.token)
   url.searchParams.set('tab','flow')
   url.searchParams.set('boardView',modes[mode])
   url.searchParams.set('boardScope',scope)
   origin=url.origin
   frame.src=url.href
  }
  frame.onload=()=>select(mode)
  stage.replaceChildren(frame)
  fit()
 }
 function setOpen(on){
  shell.hidden=!on
  trigger.setAttribute('aria-expanded',String(on))
  if(on){
   load()
   resize.observe(stage)
   if(state.motion!=='off'&&document.body.dataset.power==='ac'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)
    shell.animate([{opacity:0,transform:'translateY(-6px)'},{opacity:1,transform:'none'}],{duration:240,easing:'ease-out'})
  }else{
   resize.disconnect()
   frame?.remove()
   frame=null
   trigger.focus({preventScroll:true})
  }
 }
 trigger.onclick=()=>setOpen(shell.hidden)
 close.onclick=()=>setOpen(false)
 bar.onkeydown=e=>{
  const i=['ArrowLeft','ArrowRight','Home','End'].indexOf(e.key)
  if(i<0)return
  e.preventDefault()
  select([(mode+2)%3,(mode+1)%3,0,2][i])
  tabs[mode].focus()
 }
 board.addEventListener('keydown',e=>{
  if(!shell.hidden&&e.key==='Escape'&&!e.isComposing&&!e.defaultPrevented){
   e.preventDefault();e.stopPropagation();setOpen(false)
  }
 })
 return function sync(id,people,data){
  const requested=data.scope||people.find(p=>p.room)?.room
  const next=/^task:[a-f0-9]{18}$/.test(requested)?requested:'live'
  if(next===scope)return
  scope=next
  if(frame)load()
 }
}

function workbench(rootNode){
 const add=(p,tag,cls,text)=>{const e=document.createElement(tag);e.className=cls;if(text!=null)e.textContent=text;p.append(e);return e}
 const board=graphMode?rootNode:add(rootNode,'section','orbitDesk')
 const controls=graphMode?document.createDocumentFragment():board
 const header=add(controls,'div','odHeader')
 board.setAttribute('aria-label','成员工作板')
 const title=add(header,'strong','','协作进度'),meter=add(header,'span','odTotal')
 meter.setAttribute('role','status')
 const toggle=add(header,'button','odToggle','收起')
 toggle.type='button';toggle.setAttribute('aria-expanded','true')
 const grid=graphMode?board:add(board,'div','odGrid'),archive=add(controls,'details','odArchive')
 const summary=add(archive,'summary','','已收步骤'),past=add(archive,'div','odPast')
 toggle.onclick=()=>{grid.hidden=!grid.hidden;toggle.textContent=grid.hidden?'展开':'收起';toggle.setAttribute('aria-expanded',String(!grid.hidden))}
 const voices=hudBoardVoices
 // All members share a time curve. Each has a small, distinct direction.
 const drift=[
  ['translate3d(0,13px,0) scale(.985)','translate3d(0,-15px,0) scale(.98)'],
  ['perspective(740px) rotateX(-10deg) translateY(11px)','perspective(740px) rotateX(11deg) translateY(-10px)'],
  ['translate3d(11px,7px,0)','translate3d(-11px,-6px,0)'],
  ['translateY(6px) scale(1.018)','translateY(-6px) scale(1.022)'],
  ['translateY(11px) scale(.969)','translateY(-9px) scale(.965)'],
  ['translate3d(-13px,4px,0)','translate3d(13px,-5px,0)']
 ]
 const ease='cubic-bezier(.22,.78,.22,1)'
 const settle='cubic-bezier(.38,0,.18,1)'
 function present(node,idx,delay){
  if(!enabled()||!node.animate)return
  const box=node.classList.contains('odMember')
  node.animate([{opacity:0,transform:board.clientWidth<590?'translateY(7px) scale(.99)':drift[idx][0]},{opacity:1,transform:'none'}],{duration:box?780:670,delay,fill:'backwards',easing:ease})
 }
 function leave(node,idx){
  if(!enabled()||!node.animate){node.remove();return}
  const slot=node.offsetTop, colLeft=node.offsetLeft
  const width=node.offsetWidth
  node.style.cssText+=';position:absolute;pointer-events:none;left:'+colLeft+'px;margin:0;top:'+slot+'px;width:'+width+'px;z-index:1'
  node.setAttribute('aria-hidden','true')
  const effect=node.animate([
   {opacity:1,transform:'none',offset:0},
   {opacity:1,transform:'none',offset:.18},
   {opacity:.55,transform:drift[idx][1],offset:.67},
   {opacity:0,transform:drift[idx][1]+' translateY(-5px)',offset:1}
  ],{duration:585+idx*14,easing:'cubic-bezier(.35,0,.45,1)',fill:'forwards'})
  effect.onfinish=effect.oncancel=()=>node.remove()
 }
 function acknowledge(c,idx,slot){
  if(!enabled()||!c.box.animate||!slot)return
  const line=c.amount.children[slot.pos]
  if(!line)return
  // Carry the step's accent to its own segment as the text clears.
  const note=add(c.box,'span','odTrace')
  const origin=slot.node.offsetTop+c.list.offsetTop+slot.node.offsetHeight/2
  const dest=line.getBoundingClientRect(),area=c.box.getBoundingClientRect()
  const x=dest.left-area.left+dest.width*.5,y=dest.top-area.top+2
  const bends=[-12,9,-5,15,-8,5]
  note.style.cssText='top:'+origin+'px;left:42px'
  const fx=note.animate([{opacity:0,transform:'scale(.6)'},{opacity:.85,transform:'scale(1)',offset:.24},{opacity:.83,transform:'translate('+(x*.5-24)+'px,'+((y-origin)*.54+bends[idx])+'px) scale(.83)',offset:.54},{opacity:0,transform:'translate('+(x-42)+'px,'+(y-origin)+'px) scale(.4)'}],{duration:750,easing:settle})
  fx.onfinish=fx.oncancel=()=>note.remove()
  line.animate([{opacity:.35},{opacity:1}],{duration:650,delay:240,easing:ease,fill:'backwards'})
 }
 const cards=new Map();let lastRound='',lastArchive='',previousFrame=''
 const enabled=()=>!graphMode&&!document.body.matches('.still,.studio-still')&&hudPrefRead('studio-v2-live')!=='off'&&state.motion!=='off'&&!document.hidden&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&document.body.dataset.power==='ac'&&!grid.hidden
 const syncClocks=odClocks(board,cards,add);const refreshViews=graphMode?null:odLenses(board,header,grid,toggle,add)
 const fitCards=graphMode||board.closest('.flowDetailBoard')?null:hudFitBoard(board,grid)
 function update(round,participants,source){
  fitCards?.(participants.length)
  const frame=JSON.stringify([round,participants,source?.posts?.map(p=>[p.i,p.stage,p.source,p.at])])
  if(previousFrame===frame){
   syncClocks(participants,source)
   return refreshViews?.(round,participants,source)
  }
  previousFrame=frame
  if(lastRound!==round){for(const m of cards.values()){m.clock?.close();m.orbit.destroy()}grid.replaceChildren();cards.clear();lastRound=round;lastArchive='';archive.open=false}
  const logs=[],keys=new Set();let total=0,count=0
  participants.forEach((p,i)=>{
   const key=p.id;keys.add(key)
   const index=voices.findIndex(v=>v[0].test(p.name+' '+p.id))
   const idx=index<0?(i+2)%voices.length:index
   const [,night,day,sign,dash,exit]=voices[idx]
   const done=p.steps.filter(x=>x.done),next=p.steps.find(x=>!x.done)
   total+=p.steps.length;count+=done.length
   for(const step of done)logs.push([p.name,step.name,step.detail])
   let c=cards.get(key)
   if(!c){
    const box=add(grid,'article','odMember'),top=add(box,'div','odTop'),ring=add(top,'span','odRing')
    box.style.cssText='--night:'+night+';--day:'+day+';--pace:'+(1.6+idx*.23)+'s;--lane:'+idx
    const orbit=hudBoardOrbit(ring,idx,p.name,index>=0,preferences,p.avatarKey)
    const info=add(top,'div','odInfo'),name=add(info,'strong','',p.name),state=add(info,'span','odState')
    name.title=p.name
    const amount=add(info,'div','odSteps'),wave=add(top,'div','odWave')
    const glyph=(name,path)=>{
      const e=add(wave,'span','odGlyph '+name)
      e.innerHTML='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>'
    }
    glyph('odHold','M9 7V17M15 7V17')
    glyph('odCheck','M5 12L10 17L19 7')
    glyph('odAlert','M12 5v9m0 4v1')
    wave.setAttribute('aria-hidden','true')
    for(let j=0;j<13;j++){
      let mark=add(wave,'span','odBar')
      mark.style.cssText='--h:'+(4+17*Math.sin(.48*j+idx)**2*Math.sin(Math.PI*j/13))+'px;--delay:'+(-j*.093-idx*.15)+'s'
    }
    for(let j=0;j<p.steps.length;j++)add(amount,'i','')
    present(box,idx,Math.min(320,i*58))
    const list=add(box,'div','odList')
    c={box,list,amount,wave,state,orbit,faceKey:[idx,p.name,p.avatarKey].join("|"),tasks:new Map()};cards.set(key,c)
   }
   const faceKey=[idx,p.name,p.avatarKey].join('|')
   if(c.faceKey!==faceKey){
     const ring=c.box.querySelector('.odRing')
     c.orbit.destroy()
     for(const child of ring.querySelectorAll(':scope > b,:scope > canvas'))child.remove()
     c.orbit=hudBoardOrbit(ring,idx,p.name,index>=0,preferences,p.avatarKey)
     c.box.style.setProperty('--night',night);c.box.style.setProperty('--day',day)
     c.faceKey=faceKey
   }
   if(grid.children[i]!==c.box)grid.insertBefore(c.box,grid.children[i]||null)
   c.box.querySelector('.odInfo strong').textContent=p.name;const priorY=new Map([...c.tasks].map(([id,n])=>[id,n.offsetTop]))
   const priorHeight=c.list.getBoundingClientRect().height
   const shape=p.steps.map(x=>x.key+'/'+Number(!!x.done)).join(',')
   const morph=c.shape!==undefined&&shape!==c.shape&&enabled()
   c.shape=shape
   c.box.dataset.active=p.active&&next?'1':'0'
   c.box.dataset.voice=String(idx)
   c.box.dataset.error=/失败|停止|中断|未收到|出错/.test(p.state)?'1':'0'
   c.box.dataset.hold=!p.finished&&!p.active&&next?'1':'0'
   c.box.dataset.done=graphMode?String(Number(p.finished)):next?'0':'1'
   while(c.amount.children.length<p.steps.length)add(c.amount,'i','')
   while(c.amount.children.length>p.steps.length)c.amount.lastChild.remove()
   Array.from(c.amount.children).forEach((n,j)=>n.dataset.step=p.steps[j].done?'1':p.steps[j]===next?'2':'0')
   c.amount.setAttribute('role','progressbar')
   c.amount.setAttribute('aria-valuenow',done.length)
   c.amount.setAttribute('aria-valuemax',p.steps.length)
   c.amount.setAttribute('aria-label',p.name+' 已收步骤')
   c.box.title=p.name+' · '+(next?p.state:'已收齐，待核验')+' · '+done.length+'/'+p.steps.length
   const pct=100*done.length/p.steps.length
   c.orbit.set(c.box.dataset.error==='1'?'issue':!next||p.finished?'done':p.active?'run':'hold',p.finished?1:pct/100)

   c.state.textContent=next?(p.state||'等待中'):'已收齐 · 待核验'
   const pending=new Set(p.steps.filter(x=>!x.done).map(x=>x.key))
   for(const [id,el] of c.tasks)if(!pending.has(id)){
    c.tasks.delete(id)
    if(p.steps.some(x=>x.key===id&&x.done)){el.classList.add('odOut');acknowledge(c,idx,{node:el,pos:p.steps.findIndex(x=>x.key===id)});leave(el,idx)}
    else el.remove()
   }
   for(const step of p.steps)if(!step.done){
    let el=c.tasks.get(step.key)
    if(!el){el=add(c.list,'div','odTask');add(el,'strong','');add(el,'span','');c.tasks.set(step.key,el)
     present(el,idx,Math.min(480,145+i*45+p.steps.indexOf(step)*96))}
    el.dataset.current=step===next?'1':'0'
    const number=String(p.steps.indexOf(step)+1).padStart(2,'0')
    el.firstChild.textContent=number
    if(fitCards){
     const fold=String(step.detail||'').length>6
     if(el.title!==step.name+' · '+step.detail)el.removeAttribute('aria-expanded')
     el.toggleAttribute('data-foldable',fold)
     if(fold){
       el.tabIndex=0;el.setAttribute('role','button')
       if(!el.hasAttribute('aria-expanded'))el.setAttribute('aria-expanded','false')
     }else for(const key of ['tabindex','role','aria-expanded'])el.removeAttribute(key)
    }
    el.title=step.name+' · '+step.detail
    el.lastChild.textContent=step.detail
    el.setAttribute('aria-label',number+' '+step.name+' '+step.detail)
   }
   if(!source?.graphMode&&p.steps.length>1){
    if(!c.history){
      c.history=add(c.box,'details','boardStepDetail')
      add(c.history,'summary','','步骤记录')
      add(c.history,'div','boardStepRows')
    }
    const holder=c.history.lastElementChild
    const links=new Map([...holder.children].map(el=>[el.dataset.step,el]))
    for(const step of p.steps){
      const id=String(step.key)
      const post=source.posts?.findLast(v=>v.i===(p.sourceIndex??(i<source.size?i:-1))&&v.stage===(step.stage??step.key))
      const canOpen=!!(post&&source.open||source.locate)
      let el=links.get(id);links.delete(id)
      if(el&&el.tagName!==(canOpen?'BUTTON':'DIV')){el.remove();el=null}
      if(!el){el=add(holder,canOpen?'button':'div','');el.dataset.step=id}
      el.textContent=(step.done?'✓ ':'')+step.name+' · '+step.detail
      if(canOpen){el.type='button';el.onclick=()=>post&&source.open?source.open(post,el):source.locate(i)}
    }
    for(const el of links.values())el.remove()
   }else if(c.history){c.history.remove();c.history=null}
   if(morph){
    for(const fx of c.list.getAnimations())fx.cancel()
    const finalHeight=c.list.offsetHeight
    for(const [id,n] of c.tasks)if(priorY.has(id)){
     const dy=priorY.get(id)-n.offsetTop
     if(dy)n.animate([{transform:'translateY('+dy+'px)'},{transform:'translateY(0)'}],{duration:680,delay:315,easing:settle,fill:'backwards'})
    }
    if(priorHeight!==finalHeight)c.list.animate([{height:priorHeight+'px'},{height:finalHeight+'px'}],{duration:680,delay:315,easing:settle,fill:'backwards'})
   }
  })
  for(const [k,c] of cards)if(!keys.has(k)){c.clock?.close();c.box.classList.add('odLeaving');c.box.inert=true;c.orbit.destroy();leave(c.box,+c.box.dataset.voice,'#e2d8ba');cards.delete(k)}
  syncClocks(participants,source)
  refreshViews?.(round,participants,source)
  title.textContent='工作板 · '+participants.length+' 位'
  const label=count+' / '+total
  if(meter.textContent!==label)meter.textContent=label
  archive.hidden=!count
  if(lastArchive!==JSON.stringify(logs)){
   lastArchive=JSON.stringify(logs);summary.textContent='已收步骤 · '+count
   past.replaceChildren();for(const [name,step,detail] of logs)add(past,'div','',name+'　✓ '+step+' · '+detail)
  }
 }
 return {board,update,cards}
}
return workbench(root)
}

function projectLiveBoard(d,remoteRows,sinceBoard,offlineBoard,now){
    const graph=d.graph||{},map=new Map(),privateIds=new Set()
    const allowed=x=>x&&!x.withdrawn&&!x.outdated&&!x.privateNote&&!x.archived&&!x.hidden&&!x.private&&!x.isIncognito&&!x.incognito&&x.visibility!=='private'
    const names=new Map()
    for(const s of [...(d.sessions||[]),...(d.almaThreads||[])]){
      if(!allowed(s)){privateIds.add(s.id);privateIds.add('alma:'+s.id);continue}
      names.set(s.id,s.title)
    }
    function add(id,name,label,active,group,title,metric){
      if(!id||privateIds.has(id)||map.has(id))return
      const first=sinceBoard.get(id)||now
      sinceBoard.set(id,first)
      const stateText=offlineBoard?'连接待核':label
      map.set(id,{id,room:metric?.room,round:metric?.round,name:name||'型号待核',state:stateText,active:active&&!offlineBoard,group,metric,avatarKey:metric?.avatarKey,
       steps:metric?.steps?.length?metric.steps:[{key:0,name:group?'群聊':'单聊',detail:(group?'群聊 · ':'单聊 · ')+String(title||'当前任务').slice(0,80),done:false}]})
    }
    for(const r of remoteRows)if(allowed(r))add(r.id,r.name,r.state,r.active,true,r.title,{...r.metric,steps:r.steps,operations:r.operations,room:r.room,round:r.round})
    for(const n of graph.nodes||[]){
       if(!allowed(n)||!['running','waiting','waitingForApproval','blocked','starting','working'].includes(n.status))continue
       const id=n.sessionId||n.id
       const group=!!(n.parentIds?.length||n.leadNo||id.startsWith('subagent:')||d.tasks?.some(t=>t.hasBoard&&t.sources?.includes(id)))
       add(id,n.modelName||n.shortModel||n.host,n.statusLabel||n.status,['running','working','starting'].includes(n.status),group,names.get(id)||n.actionTitle,{sessionTokens:n.tokens?.total,speed:n.speed,sessionId:id,avatarKey:n.avatarKey})
    }
    for(const a of d.almaThreads||[])if(allowed(a)&&a.isGenerating&&!map.has(a.id))add('alma:'+a.id,a.model,'生成中',true,false,a.title)
    for(const a of d.agents||[])if(allowed(a)&&a.id&&!map.has(a.id)&&!['done','failed','completed','stopped','idle'].includes(a.state||a.status))add('subagent:'+a.id,a.model||a.name,'协作中',true,true,a.title,{at:a.startedAt})
    for(const id of sinceBoard.keys())if(!map.has(id))sinceBoard.delete(id)
    const activityBySession=new Map()
    for(const event of d.activity||[]){
      if(!allowed(event)||!event.id||!event.title)continue
      const id=event.session||('alma:'+event.threadId)
      if(!map.has(id)||map.get(id).room)continue
      if(!activityBySession.has(id))activityBySession.set(id,new Map())
      activityBySession.get(id).set(event.id,event)
    }
    for(const [id,events] of activityBySession){
      const row=map.get(id)
      const history=[...events.values()].sort((a,b)=>a.at-b.at).slice(-12)
      row.steps.unshift(...history.map(e=>({key:'event-'+e.id,name:'活动记录',detail:e.title,done:true})))
    }
    const rows=[...map.values()],ops={}
    rows.forEach((x,i)=>{
      const op=x.metric||{},at=Number(op.at)||sinceBoard.get(x.id);
      ops[i]={i,at,state:x.active?'running':'waiting-check',ended:op.ended,tokens:op.tokens,stage:0,name:!x.active?'等待观察':op.at?'本步':'本次观察',sessionTokens:op.sessionTokens,speed:op.speed,sessionId:op.sessionId||(!x.room&&x.id.startsWith('alma:')?x.id:null)}
      if(op.operations?.length){
        delete ops[i]
        for(const [j,operation] of op.operations.entries())ops['member-'+i+'-'+j]={...operation,i}
      }
      delete x.metric
    })
    return {rows,ops,privateIds,allowed,names}
}

function hudPrefRead(key){try{return localStorage.getItem(key)}catch{return null}}
/* ==========================================================================
 * Alma × HUD 三合一工作台 · 统一前端引擎 v3.0
 * - 38px 紧凑自适应顶栏（窄侧栏零截断，无重复 HUD 图标标题）
 * - 原版 HUD 会话瘦身内置 + Alma 实时去重共享上下文 + 静默实时群聊更新
 * - 非模板动态协同思维流（真实 1→N / N→1 波次拓扑 + 自动额度选模 + 实时派单）
 * - 完成态鲜明玉青色着色的纵向用量时间树（竖脊流光特效 + 状态快捷筛选）
 * - 用量统计大屏：5 KPI 微折线 + 左侧模型独立可选卡片 + 右侧图表与联动会话/群聊卡片
 * ========================================================================== */
(() => {
  'use strict';

  const BOOT = window.__HUD_BOOT__ || { mode: 'panel', token: '', apiBase: '', consoleUrl: '', mini: false, edge: false, tab: '' };
  const boardURL=new URLSearchParams(location.search)
  const embedded=window!==window.parent&&(BOOT.embedded||boardURL.has('boardView'))
  if(embedded)document.body.classList.add('boardFlowOnly')
  function requestUUID(){
    if(typeof crypto.randomUUID==='function')return crypto.randomUUID()
    const bytes=crypto.getRandomValues(new Uint8Array(16))
    bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128
    return Array.from(bytes,(v,i)=>([4,6,8,10].includes(i)?'-':'')+v.toString(16).padStart(2,'0')).join('')
  }
  const AVATARS = window.__HUD_AVATARS__ || {};
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const NODE_W = 286;
  const NODE_H_FALLBACK = 144;

  const HOST_COLORS = {
    alma: ['#776047', '#dabd96'],
    antigravity: ['#305dc8', '#93b2ff'],
    codex: ['#087967', '#69dabe'],
    deepseek: ['#2259ce', '#90b6ff'],
    claude: ['#ab5140', '#f39c80'],
    gemini: ['#3057bf', '#98b5ff'],
    cursor: ['#af512f', '#ffa67d'],
    grok: ['#435371', '#c2cfed'],
  };

  // focusedId is for display and can be the newest session. Only the host
  // supplies currentThreadId. A task never inherits an unrelated active chat.
  let localGoal='',planBusy=false
  const planner=b=>transport.api('/api/natural-plan',{method:'POST',body:JSON.stringify(b)})
  window.hudLocalRelay=planner;
  async function updatePlans(){
    if(planBusy||document.hidden||document.body.matches('.locked,.protected,.covered,.shielded')||!state.data||!state.token)return
    const c=goalContext()
    if(!c.threadId&&!c.scope.startsWith('task:local-'))return
    planBusy=true
    try{
      const r=await planner({...c,op:'list'})
      if(r.enabled&&!document.hidden&&!document.body.matches('.locked,.protected,.covered,.shielded')&&Array.isArray(r.entries))window.HUDGoals?.importPlans?.(c,r.entries)
    }catch(e){console.warn('目标同步暂不可用')}
    finally{planBusy=false}
  }
  setInterval(()=>{if(state.view==='goals'||document.querySelector('#hud-workbook .wb-summary')?.getClientRects().length)updatePlans()},1200)
  window.addEventListener('message',e=>{
    if(e.source!==document.getElementById('hudchatFrame')?.contentWindow||e.origin!==state.baseOrigin||!/^task:local-[0-9a-f]{32}$/.test(e.data?.goalRoom||''))return
    localGoal=e.data.goalRoom;goalSignature=''
    if(e.data.openGoals){pushPosition();setView('goals')}
    mountGoals();updatePlans()
  })
  function helperButton(field){
    if(field.dataset.assisted||field.disabled||field.readOnly)return
    field.dataset.assisted='1'
    const btn=document.createElement('button')
    btn.type='button';btn.className='ls-btn';btn.textContent='AI 填写'
    btn.title='使用本机模型生成草稿，已有内容保留'
    field.after(btn)
    btn.onclick=async e=>{
      e.preventDefault()
      const context=goalContext(),before=field.value
      const snap=window.HUDGoals?.snapshot(context)
      const seed=before.trim()||document.querySelector('#dmPrompt')?.value?.trim()||snap?.title||state.data?.tasks?.find(t=>t.id===context.scope)?.title
      if(!seed){btn.textContent='先写一句要求再点这里';return}
      btn.disabled=true;btn.textContent='整理中…'
      try{
        const r=await planner({op:'fill',field:field.getAttribute('aria-label')||field.placeholder||field.parentNode.textContent.slice(0,30),seed})
        if(!field.isConnected||before!==field.value||JSON.stringify(goalContext())!==JSON.stringify(context))return
        if(!r.value){btn.textContent=r.error||'请检查本地模型';return}
        if(r.value.trim()===before.trim()){btn.textContent='模型建议保留原文';return}
        if(before&& !confirm('采用这份 AI 草稿？取消可保留原文。\n\n'+r.value))return
        field.value=r.value.slice(0,field.maxLength>0?field.maxLength:3000);field.dispatchEvent(new Event('input',{bubbles:true}))
      }catch{btn.textContent='模型未就绪，重试'}
      finally{btn.disabled=false;if(btn.textContent==='整理中…')btn.textContent='AI 填写'}
    }
  }
  var studio, navigatorHUD;
  const views = ['hudchat','flow','workboard','tree','stats','goals'];
  const state = {
    view: BOOT.tab === "quota" ? "stats" : views.includes(BOOT.tab) ? BOOT.tab : (BOOT.edge ? 'stats' : 'hudchat'),
    palette: safeGet('hud_v3_palette', 'linen'),
    theme: safeGet('hud_v3_theme', 'auto'),
    motion: safeGet('hud_v3_motion', 'auto'),
    powerAC: false,
    flowLayout: ['canvas','vertical','orbit'].includes(safeGet('hud-layout',''))?safeGet('hud-layout','canvas'):'canvas', foldDone:false, manualCanvas:false, cameraHistory:[],
    userPinnedLayout: false,
    scope: 'live',
    statusFilter: 'all',
    filterModelKey: null,
    selectedId: null,
    expandedVflowIds: new Set(),
    expandedTreeIds: new Set(),
    treeMode: 'all', // all | exchange | done | running
    treeSearch: '',
    scale: 0.85,
    tx: 24,
    ty: 24,
    isPanning: false,
    panStartX: 0, panStartY: 0, panTx: 0, panTy: 0,
    replaying: false,
    replayStep: 0,
    replayTimer: null,
    statsRange: '30d',
    statsAgent: 'all',
    quotaDetailId: null,
    statsExcludeCache: false,
    statsRhythmMode: 'day',
    statsData: null,
    statsLoading: false,
    data: null,
    activeGraph: null,
    routing: null,
    desktopStatus: null,
    consoleUrl: BOOT.consoleUrl || '',
    baseOrigin: '',
    token: BOOT.token || '',
    hudchatLoaded: false,
    refreshing: false,
    settingsOpen: false,
    dispatchDrafts: new Map(),
    dispatchRequests: new Map(),
    dispatchGoalRuns: new Map(),
    dispatchActive: null,
    dispatchOpener: null,
    dispatchSettingsRequest: null,
  };

  const sysDarkMQ = window.matchMedia?.('(prefers-color-scheme: dark)');
  const reducedMQ = window.matchMedia?.('(prefers-reduced-motion: reduce)');

  function safeGet(k, d) { try { return localStorage.getItem(k) || d; } catch { return d; } }
  function safeSet(k, v) { if(embedded)return;try { localStorage.setItem(k, v); } catch {} }
  function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function fmtNum(n) {
    if (n === null || n === undefined || !Number.isFinite(Number(n))) return '—';
    return Number(n).toLocaleString('zh-CN');
  }
  function fmtCompact(n) {
    if (n === null || n === undefined || !Number.isFinite(Number(n))) return '—';
    const x = Number(n);
    if (x >= 1e9) return (x / 1e9).toFixed(1).replace(/\.0$/, '') + 'B';
    if (x >= 1e6) return (x / 1e6).toFixed(x >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M';
    if (x >= 1e3) return (x / 1e3).toFixed(x >= 1e5 ? 0 : 1).replace(/\.0$/, '') + 'k';
    return String(Math.round(x));
  }
  function fmtMoney(n) {
    if (!Number.isFinite(Number(n))) return '$0';
    const x = Number(n);
    if (x >= 1000) return `$${Math.round(x).toLocaleString('en-US')}+`;
    if (x >= 10) return `$${x.toFixed(0)}`;
    return `$${x.toFixed(2)}`;
  }
  function isDark() {
    if(document.body?.hasAttribute('data-olio'))return true;
    if (state.theme === 'dark') return true;
    if (state.theme === 'light') return false;
    return Boolean(sysDarkMQ?.matches);
  }
  function effectivePower() {
    if (reducedMQ?.matches || state.motion === 'off') return 'battery';
    return state.powerAC === true ? 'ac' : 'battery';
  }
  // Stable identity comes from the assigned number, never the row position.
  function identity(n) {
    const full=String(n.modelName||'').trim();
    const raw=/^(alma|unknown|n\/a)$/i.test(full)?'':full;
    const name=raw||'型号待核实';
    const no=Number.isInteger(n.leadNo)&&n.leadNo>0&&!/(?:^|\s)#\d+\b/.test(name)?' #'+String(n.leadNo).padStart(2,'0'):'';
    return {name,no,label:name+no};
  }
  const roleOf=n=>/^Lead 子线程 #\d+$/.test(n.roleTag)?'子线程':n.roleTag;
  const briefIdentity=n=>n.shortModel && !n.leadNo && !/^(alma|unknown|n\/a)$/i.test(n.shortModel) ? n.shortModel : identity(n).label;
  function nodeColor(n) { return isDark() ? (n.darkColor || n.lightColor) : (n.lightColor || n.darkColor); }
  function hostColor(host) {
    const pair = HOST_COLORS[host] || HOST_COLORS.alma;
    return isDark() ? pair[1] : pair[0];
  }
  document.addEventListener('error',event=>{
    const img=event.target;
    if(!(img instanceof HTMLImageElement)||img.dataset.fallback)return;
    img.dataset.fallback='yes';
    img.src='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="16" fill="#d8e9e5"/><circle cx="16" cy="12" r="5" fill="#376e67"/><path d="M6 27a10 10 0 0 1 20 0" fill="#376e67"/></svg>');
  },true);
  function avatarSrc(key) {
    if (AVATARS[key]) return AVATARS[key];
    if (state.baseOrigin || BOOT.mode === 'http') {
      const origin = state.baseOrigin || '';
      return `${origin}/avatars/${encodeURIComponent(key || 'hud-main.png')}?token=${encodeURIComponent(state.token)}`;
    }
    return AVATARS['hud-main.png'] || '';
  }
  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    return el;
  }
  function isDoneStatus(st) {
    return ['done', 'completed', 'verified', 'approved_result'].includes(String(st || ''));
  }
  function isRunningStatus(st) {
    return ['running', 'working', 'started'].includes(String(st || ''));
  }

  function parseConsoleInfo(urlStr) {
    if (!urlStr) return;
    try {
      const u = new URL(urlStr);
      state.baseOrigin = u.origin;
      const t = u.searchParams.get('token');
      if (t) state.token = t;
      state.consoleUrl = urlStr;
    } catch {}
  }
  if (BOOT.mode === 'http') {
    state.baseOrigin = location.origin;
    state.consoleUrl = location.href;
  } else if (state.consoleUrl) {
    parseConsoleInfo(state.consoleUrl);
  }

  document.body.addEventListener('olio-appearance',()=>{document.body.dataset.theme=isDark()?'dark':'light'})
  window.addEventListener('atelier-choose',e=>{
    const value=e.detail;
    if(window!==top||BOOT.mini||BOOT.edge)return;
    if(['linen','mist','tide','silver','dusk'].includes(value)){
      state.palette=value;safeSet('hud_v3_palette',value);
      transport.send({type:'updatePref',patch:{palette:value}});
    }
    setTimeout(applyPrefs,0);
  });
  document.addEventListener('click',e=>{
    if(e.target.closest?.('.agReplay'))window.dispatchEvent(new Event('atelier-help'));
  });
  function applyPrefs() {
    studio?.refresh();
    document.body.dataset.palette = state.palette;
    document.body.dataset.theme = isDark() ? 'dark' : 'light';
    document.body.dataset.power = effectivePower();timePower();
    document.getElementById('canvasWorld')?.classList.toggle('static',!state.powerAC||effectivePower()!=='ac');
    document.body.dataset.view = state.view;
    document.body.dataset.flowLayout = state.flowLayout;
    mountGoals();

    const frame = document.getElementById('hudchatFrame');
    frame?.contentWindow?.postMessage({
      type: 'hud-prefs',onAC:state.powerAC,
      palette: state.palette,
      theme: state.theme,
      motion: state.motion,
    }, '*');

    if (state.view === 'flow') {
      if (state.flowLayout !== 'vertical') renderCanvasEdges();
      else requestAnimationFrame(renderVerticalEdges);
    }
  }

  /* ---------------- Transport ---------------- */
  const transport = {
    isPanel: Boolean(window.alma && typeof window.alma.postMessage === 'function' && BOOT.mode !== 'http'),
    send(msg) {
      if (this.isPanel) { window.alma.postMessage(msg); return; }
      this.httpAction(msg);
    },
    async api(path, opts = {}, readDispatchRejection = false) {
      const sep = path.includes('?') ? '&' : '?';
      const url = `${state.baseOrigin}${path}${sep}token=${encodeURIComponent(state.token)}`;
      const res = await fetch(url, {
        ...opts,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${state.token}`, ...(opts.headers || {}) },
      });
      if (!res.ok) {
        if (readDispatchRejection && [400, 409, 410, 422].includes(res.status)) {
          const rejection = await res.json();
          if (rejection?.ok === false) return rejection;
        }
        throw new Error(`HTTP ${res.status}`);
      }
      return res.json();
    },
    async httpAction(msg) {
      try {
        if(msg.type==='tree-history'){
          try{onMessage({type:msg.type,data:await this.api('/api/tree-history'+(msg.cursor?'?cursor='+encodeURIComponent(JSON.stringify(msg.cursor)):''))})}
          catch{onMessage({type:msg.type,error:true})}
          return;
        }
        if (msg.type === 'ready') {
          // The first SSE event is already a full live snapshot. Only fall
          // back to HTTP when the stream is delayed or unavailable.
          if(state.scope==='live'&&state.token&&typeof EventSource==='function'){
            try {
              this.connectSSE()
              if(this.sse){
                if(!this.initialRead)this.initialRead=setTimeout(()=>this.readInitial(),1200)
                return
              }
            } catch { /* allow snapshot-only environments */ }
          }
          await this.readInitial()
          this.connectSSE();
        } else if (msg.type === 'refresh') {
          const data = await this.api('/api/refresh', { method: 'POST' });
          onMessage({ type: 'state', data, consoleUrl: state.consoleUrl });
          state.refreshing = false;
          renderTopbar();
        } else if (msg.type === 'setScope') {
          const data = await this.api(`/api/state?scope=${encodeURIComponent(msg.scope)}&graphOnly=1`);
          onMessage({ type: 'scopeData', scope: msg.scope, graph: data.graph,revision:data.revision });
        } else if (msg.type === 'getStats') {
          const data = await this.api(`/api/stats?range=${encodeURIComponent(msg.range)}&agent=${encodeURIComponent(msg.agent || 'all')}&excludeCache=${msg.excludeCache ? '1' : '0'}`);
          onMessage({ type: 'statsData', stats: data });
        } else if (msg.type === 'getDesktopStatus') {
          const st = await this.api('/api/desktop-status');
          onMessage({ type: 'desktopStatus', status: st });
        } else if (msg.type === 'getRouting') {
          const r = await this.api(`/api/routing?taskType=${encodeURIComponent(msg.taskType || 'general')}&requestId=${encodeURIComponent(msg.requestId)}${msg.allowPay === true ? '&allowPay=1' : ''}`);
          onMessage({ type: 'routingData', requestId: msg.requestId, routing: r });
        } else if (msg.type === 'dispatchTask') {
          const res = await this.api('/api/dispatch', { method: 'POST', body: JSON.stringify(msg) }, true);
          onMessage({ type: 'dispatchResult', requestId: msg.requestId, dryRun: msg.dryRun, result: res });
        } else if (msg.type === 'updatePref') {
          await this.api('/api/config', { method: 'POST', body: JSON.stringify(msg.patch || {}) }).catch(() => {});
        } else if (msg.type === 'openWide') {
          window.open(state.consoleUrl || location.href, '_blank');
        }
      } catch (err) {
        if (msg.type === 'getRouting' || msg.type === 'dispatchTask') {
          onMessage({ type: msg.type === 'getRouting' ? 'routingData' : 'dispatchResult', requestId: msg.requestId, dryRun: msg.dryRun, transportError: true });
          return;
        }
        state.refreshing = false;
        state.statsLoading = false;
        renderTopbar();
        if (msg.type === 'getStats') renderStats();
      }
    },
    async readInitial(){
      clearTimeout(this.initialRead)
      this.initialRead=null
      if(state.data||this.readingInitial)return
      this.readingInitial=true
      try{
        const data=await this.api('/api/state?scope='+encodeURIComponent(state.scope))
        if(!state.data)onMessage({type:'state',data,consoleUrl:state.consoleUrl})
      }catch{
        if(!state.data){offlineBoard=true;renderTopbar()}
      }finally{this.readingInitial=false}
    },
    connectSSE() {
      if (this.sse || !state.token) return;
      const es = new EventSource(`${state.baseOrigin}/api/stream?compact=1&token=${encodeURIComponent(state.token)}`);
      this.sse = es;
      let lists=null;
      es.addEventListener('reader-jump',e=>onMessage({type:'reader-jump',jump:JSON.parse(e.data)}));
      es.addEventListener('state', (ev) => {
        try {
          lists=null
          onMessage({type:'state',data:JSON.parse(ev.data)})
          if(state.data){clearTimeout(this.initialRead);this.initialRead=null}
        }catch{}
      });
      es.addEventListener('hud-usage',ev=>{try{acceptMeter(JSON.parse(ev.data))}catch{}});
      es.addEventListener('delta', (ev) => {
        try {
          const delta=JSON.parse(ev.data)
          if(delta.reuseLists){
            if(!lists){this.sse.close();this.sse=null;this.connectSSE();return}
            Object.assign(delta,lists)
          }else if(Array.isArray(delta.exchanges)&&Array.isArray(delta.tasks)){
            lists={exchanges:delta.exchanges,tasks:delta.tasks}
          }
          onMessage({type:'delta',delta})
        } catch {}
      });
      es.onerror = () => {if(!state.data)this.readInitial();offlineBoard=true;syncBoard();
        window.HUDWorkbook?.syncRuns?.([], true);
        updateWorkbookActivity();
        meterSeq=-1;acceptMeter(null);
        if (state.data?.connection) {
          state.data.connection.state = 'offline';
          renderTopbar();
        }
      };
    },
  };

  // focusedId is for display and can be the newest session. Only the host
  // supplies currentThreadId. A task never inherits an unrelated active chat.
  // No transcript scanning. The only inputs here are a scoped assistant summary
  // or the structured plan that the chair already supplied to this exact room.
  let relayMeter=null;
  function reportMeter(rows,at){
    const row=rows?.find?.(x=>x.id==='codex');
    relayMeter={used:row?.usedPercent,time:Number(at)||Date.now()};
    document.querySelector('.hg-takeover')?.refreshMeter?.();
  }
  window.hudRelayMeter=()=>relayMeter;
  window.hudRelay=body=>transport.api('/api/codex-relay',{method:'POST',body:JSON.stringify(body),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(body.op==='send'?950000:24000)});
  window.hudRelayLocal=async scope=>{
    if(!/^codex:[a-f0-9-]{36}$/.test(scope))return;
    const x=await transport.api('/api/packet?path='+encodeURIComponent('~/AI-Collab/目标工作簿/relay-'+scope.replace(':','-')+'.json'));
    if(x.ok)return JSON.parse(x.content);
  };
  async function readGoalPlan(scope, threadId) {
    const id = scope === 'live' ? 'alma:' + threadId : scope;
    if (!/^(?:task:[a-f0-9]{18}|codex:[a-f0-9-]{36}|alma:[\w-]{1,96})$/.test(id)) return null;
    if (transport.isPanel && !state.token) return null;
    const opts = () => ({cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6500)});
    const packet = async name => {
      try {
        const r = await transport.api('/api/packet?path='+encodeURIComponent('~/AI-Collab/'+name),opts());
        if (!r?.ok || typeof r.content!=='string' || r.content.length>32000) throw Error('invalid');
        return JSON.parse(r.content);
      } catch (e) { if (e.message==='HTTP 404') return null; throw e; }
    };
    const file=id.replace(':','-')+'.json';
    const [doc,draft]=await Promise.all([packet('目标工作簿/'+file),
      id.startsWith('alma:')?packet('目标工作簿/draft-'+file).catch(()=>null):null]);
    if(draft?.schema===1 && draft.scope===id && Number.isSafeInteger(draft.at) &&
       draft.revision===draft.at && draft.at>(doc?.at||0) && draft.at<=Date.now()+5000){
      return {source:'本机暂拟',revision:draft.at,plan:draft.plan};
    }

    if(doc){
      if(doc.schema!==1||doc.scope!==id||!Number.isSafeInteger(doc.revision)||doc.revision<1) throw Error('mismatched');
      return {source:'AI 会话整理',revision:doc.revision,plan:doc.plan};
    }
    if(!id.startsWith('task:')) return null;
    const meta=await packet('群聊/'+id.slice(5)+'/.任务.json');
    if(!meta || meta.task!==scope) return null;
    if(meta.host_source==='alma'){
      const reply=await transport.api('/api/roundtable',{...opts(),method:'POST',body:JSON.stringify({op:'read',room:scope})});
      const t=reply?.current;
      if(!t || t.stale || t.withdrawn || t.room && t.room!==scope || !t.plan?.goal) return null;
      const {goal,bounds,check,units}=t.plan;
      return {source:'AI 会谈分工',revision:Number(t.at)||1,plan:{goal,bounds:bounds||'',check,
        rule:'围绕同一目标独立交稿，对照证据复核分歧。未经确认不替本人决定。',basis:'来自当前会谈的主持分工，角色是计划，执行另核。',
        units:units.map(x=>({key:x.key,scope:x.scope,deliver:[x.question,x.deliver].filter(Boolean).join(' · ')}))}};
    }
    return null;
  }

  const wireInputs=()=>document.querySelectorAll('#pane-goals textarea,#pane-goals input:not([type]),#pane-legion textarea,#dispatchBackdrop textarea,#dmTitle').forEach(helperButton)
  const inputObserver=new MutationObserver(wireInputs)
  function observeInputs(){
    for(const host of document.querySelectorAll('#pane-goals,#pane-legion,#dispatchBackdrop')){
      inputObserver.observe(host,{childList:true,subtree:true})
    }
    wireInputs()
  }

  let desk,liveHost,remoteRows=[],lastFetch=0,fetching=false,serialBoard=0,offlineBoard=false;
  let singleReceipts=[],boardProblem="",pastGroups=[],boardBefore=new Map();const boardEnded=new Map();
  const sinceBoard=new Map();
  let lastBoardRequest=0,boardProbe=false,boardCounts=null
  function liveShortcut(){
    if(embedded)return
    const bar=document.querySelector('.topbar')
    if(!bar||!bar.isConnected||document.hidden)return
    let b=document.getElementById('liveBoardKey')
    if(!b){
      b=document.createElement('button');b.id='liveBoardKey';b.type='button';b.setAttribute('aria-controls','pane-workboard')
      b.innerHTML='<svg width="15" height="15" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.6" aria-hidden="true"><path d="M2 9h2l2-5 3 10 3-12 2 7h2"/></svg><strong>工作板</strong><span></span>'
      b.onclick=()=>{if(state.view==='workboard'){lastFetch=0;syncBoard();return}pushPosition();setView('workboard');document.querySelector('.boardLead strong')?.focus({preventScroll:true})}
      bar.insertBefore(b,bar.querySelector('.topbar-right'))
    }
    const caption=bar.querySelector('.oCaption')
    if(caption&&caption.nextElementSibling!==b)caption.after(b)
    const active=state.view==='workboard',stale=!state.data||offlineBoard
    const seen=new Map()
    for(const n of state.data?.graph?.nodes||[])if(!n.private&&!n.hidden&&!n.isIncognito&&!n.archived&&n.visibility!=='private'&&['running','waiting','waitingForApproval','blocked','starting','working'].includes(n.status))seen.set(n.sessionId||n.id,['running','working','starting'].includes(n.status))
    for(const n of state.data?.almaThreads||[])if(n.isGenerating&&!n.isIncognito&&!n.hidden&&!n.private)seen.set('alma:'+n.id,true)
    for(const r of remoteRows)seen.set(r.id,r.active)
    const running=[...seen.values()].filter(Boolean).length
    const [busy,wait]=active&&boardCounts?boardCounts:[running,seen.size-running]
    const short=stale?'…':busy+(wait?' · '+wait+' 待核':'')+(boardProblem?' · 部分':'')
    const title=stale?'工作板 · 正在核对连接':'工作板 · '+busy+' 项工作中，'+wait+' 项当前等待或待核'+(boardProblem?'，'+boardProblem:'')
    if(b.title!==title){b.title=title;b.setAttribute('aria-label',title);b.querySelector('span').textContent=short}
    b.setAttribute('aria-pressed',String(active));b.dataset.warn=String(!!wait&&!stale)
    if(!active&&state.data&&!boardProbe&&state.token&&Date.now()-lastBoardRequest>6500){
      lastBoardRequest=Date.now();boardProbe=true
      readBoard().then(x=>{
        if(state.view==='workboard'||document.hidden)return
        remoteRows=x.rows||[];boardProblem='';liveShortcut()
      }).catch(()=>{if(state.view!=='workboard'){remoteRows=[];boardProblem='群聊状态待核'}}).finally(()=>boardProbe=false)
    }
  }
  setInterval(()=>{if(!document.hidden&&state.view!=='workboard')liveShortcut()},7500)
  document.addEventListener('visibilitychange',liveShortcut)

  const panelBoardReads=new Map()
  let boardReadId=0,thisBoardRead=null
  function readBoard(){
    if(!transport.isPanel){
      if(!thisBoardRead){
        thisBoardRead=transport.api('/api/workboard',{cache:'no-store',signal:AbortSignal.timeout(6500)})
          .finally(()=>{thisBoardRead=null})
      }
      return thisBoardRead
    }
    const id=++boardReadId
    return new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>{panelBoardReads.delete(id);reject(Error('工作板连接超时'))},6500)
      panelBoardReads.set(id,result=>{clearTimeout(timeout);resolve(result)})
      transport.send({type:'workboard-read',id})
    })
  }
  function syncBoard(){
    const root=document.getElementById('pane-workboard')
    liveShortcut()
    if(document.body.matches('.locked,.protected')){boardEnded.clear();pastGroups=[];singleReceipts=[];remoteRows=[];boardCounts=null;sinceBoard.clear();boardBefore.clear()}
    if(!root||state.view!=='workboard'||document.hidden||document.body.matches('.locked,.protected')){
      if(liveHost){liveHost.remove();liveHost=null;desk=null;remoteRows=[];serialBoard++;fetching=false;lastFetch=0}
      return
    }
    if(!liveHost){
      liveHost=document.createElement('div');liveHost.className='allWork';root.replaceChildren(liveHost)
      liveHost.innerHTML='<div class="boardLead"><strong tabindex="-1">实时工作板</strong><span role="status"></span><button class="boardWait" hidden>定位等待项</button></div><div class="boardBlank"></div>'
      desk=createHUDWorkboard(liveHost,state);const last=document.createElement("section");last.className="lastWork";liveHost.append(last)
    }
    const d=state.data||{},now=Date.now(),graph=d.graph||{}
    const {rows,ops,privateIds,allowed,names}=projectLiveBoard(d,remoteRows,sinceBoard,offlineBoard,now)
    const visibleIds=new Set(rows.map(r=>r.id))
    const count=rows.filter(x=>x.active).length
    boardCounts=[count,rows.length-count];liveShortcut()
    const summary=liveHost.querySelector('.boardLead span')
    summary.textContent=offlineBoard?'连接中断 · 保留上次记录':count+' 项工作中　'+(rows.length-count)+' 项当前等待或待核'
    const empty=liveHost.querySelector('.boardBlank')
    empty.hidden=!!rows.length
    empty.textContent=offlineBoard?'暂时无法刷新，正在重新连接。':!d.graph?'正在读取工作状态…':'未看到正在运行的任务。回稿与验收请回原会话核对。'
    desk.board.hidden=!rows.length&&!graph.nodes?.length
    desk.update('all-live',rows,{scope:state.scope,allBoard:true,ops,size:rows.length,active:!offlineBoard,posts:[],locate:i=>jump(rows[i])})
    desk.board.querySelector('.odTotal').textContent=rows.length+' 项'
    function jump(r){
      if(typeof window.hudSampleJump==='function')return window.hudSampleJump(r)
      if(!r.room&&!r.id)return
      pushPosition();autoOpened=true;setView('hudchat')
      const frame=document.getElementById('hudchatFrame')
      const select=()=>{if(state.view==='hudchat')frame.contentWindow?.postMessage({type:'hud-locate',boardRound:r.round,taskId:r.room,sessionId:r.room?undefined:r.id},state.baseOrigin)}
      if(state.hudchatLoaded)select();else frame.addEventListener('load',select,{once:true})
    }
    if(boardProblem){summary.textContent+=' · '+boardProblem;if(!rows.length)empty.textContent='正在等待可核实的状态。'}
    rows.forEach((x,i)=>{
      const c=desk.cards.get(x.id)?.box;if(!c)return
      let b=c.querySelector('.wbJump')
      if(!b){b=document.createElement('button');b.type='button';b.className='wbJump';c.append(b)}
      b.textContent=x.room?'返回原群':x.active?'打开会话':'查看待办'
      b.setAttribute('aria-label',b.textContent+' · '+x.name+' · '+x.steps[0].detail)
      b.onclick=()=>jump(x)
    })
    const waitKey=liveHost.querySelector('.boardWait')
    waitKey.hidden=offlineBoard||rows.every(x=>x.active)
    waitKey.onclick=()=>{const buttons=[...liveHost.querySelectorAll('.odMember:not(.odLeaving)[data-hold="1"] .wbJump')];const b=buttons[Number(waitKey.dataset.index||0)%buttons.length];if(!b)return;waitKey.dataset.index=String((Number(waitKey.dataset.index||0)+1)%buttons.length);if(desk.board.querySelector('.odGrid').hidden)desk.board.querySelector('.odToggle').click();b.scrollIntoView({block:'center'});b.focus({preventScroll:true})}
    const recent=liveHost.querySelector('.lastWork')
    for(const y of graph.nodes||[]){
      const id=y.sessionId||y.id,at=Number(y.completedAtMs)
      if(!id||!allowed(y)||privateIds.has(id)||visibleIds.has(id)||offlineBoard||!Number.isFinite(at)||at<=0||now-at>1800000||at>now+3000)continue
      const end={done:'活动结束',completed:'已完成',failed:'失败',stopped:'已停止',cancelled:'已取消',error:'异常'}[y.status]
      if(!end)continue
      boardEnded.set(id,{id,at,name:y.modelName||y.host,label:end+' · '+(names.get(id)||y.actionTitle||'查看记录').slice(0,55),issue:!['done','completed'].includes(y.status)})
    }
    for(const [id,item] of boardEnded)if(now-item.at>1800000||visibleIds.has(id)||privateIds.has(id))boardEnded.delete(id)
    const actual=singleReceipts.filter(x=>!privateIds.has(x.id)&&allowed(x))
    const last=[...pastGroups,...actual,...[...boardEnded.values()].filter(x=>!actual.some(a=>a.id===x.id&&Math.abs(a.at-x.at)<15000))].filter(x=>now-x.at<1800000&&x.at<=now+3000).sort((a,b)=>b.at-a.at)
    const fingerprint=JSON.stringify(last.map(x=>[x.id,x.room,x.round,x.label,x.at,now-x.at<300000]))
    if(recent.dataset.state!==fingerprint){
      const expanded=recent.querySelector('details')?.open
      recent.dataset.state=fingerprint;recent.replaceChildren();recent.hidden=!last.length
      const more=document.createElement('details'),cap=document.createElement('summary');more.append(cap);more.open=!!expanded
      let extra=0,shown=0
      for(const r of last){
        const quick=now-r.at<300000&&shown<8
        if(quick&&!shown++){const title=document.createElement('strong');title.textContent='刚刚结束 · 近 5 分钟';recent.append(title)}
        const key=document.createElement('button');key.type='button'
        const when=new Date(r.at).toLocaleTimeString('zh-CN',{hour12:false})
        const display=d.tasks?.find(t=>t.id===r.room&&allowed(t))?.title||r.name;key.textContent=when+'　'+display+(r.round?' · '+r.round.slice(-6):'')+'　'+r.label+(r.room?'　返回原群':'　打开会话')
        if(r.issue)key.classList.add('wbAttention')
        key.onclick=()=>jump(r)
        if(!quick)extra++
        ;(quick?recent:more).append(key)
      }
      if(last.length){const hint=document.createElement('small');hint.textContent='这里只列近期记录。更早的回稿和未完成项请回原群核对。';recent.append(hint)}
      if(extra){cap.textContent='更多结束记录 · 近 30 分钟（'+extra+'）';recent.append(more)}
    }
    if(last.length&&!rows.length&&!boardProblem&&!offlineBoard)empty.textContent='当前没有进行中的工作。下方是近期回执，不代表全部通过验收。'
    if(!fetching&&now-lastFetch>=3000&&state.token){
      const seq=serialBoard
      lastFetch=now;fetching=true
      readBoard().then(result=>{
        if(seq!==serialBoard||document.hidden||document.body.matches('.locked,.protected'))return
        boardProblem='';if(state.data?.connection?.state!=='offline')offlineBoard=false;remoteRows=result.rows||[];pastGroups=(result.recent||[]).filter(allowed);singleReceipts=(result.single||[]).filter(allowed);
        if(state.data&&Array.isArray(result.threads)){
          const catalog=new Map((state.data.almaThreads||[]).map(t=>[t.id,{...t,isGenerating:false}]))
          for(const t of result.threads)catalog.set(t.id,{...catalog.get(t.id),...t})
          state.data.almaThreads=[...catalog.values()]
        }
        syncBoard()
      }).catch(e=>{if(seq===serialBoard){boardProblem=e.message==='HTTP 404'?'群聊服务尚未更新，重启后再试':'群聊连接中断 · 状态待核';offlineBoard=true;syncBoard()}}).finally(()=>{if(seq===serialBoard)fetching=false})
    }
  }
  setInterval(()=>{if(state.view==='workboard')syncBoard()},3100)
  document.addEventListener('visibilitychange',syncBoard)

  function goalContext() {
    if(localGoal&&state.view==='goals')return {scope:localGoal,threadId:''}
    const scope = state.scope;
    const data = state.data;
    const thread = data?.currentThreadId;
    const sid=state.selectedSession;
    if(sid?.startsWith('alma:')){
      const id=sid.slice(5);
      const t=data?.almaThreads?.find(x=>x.id===id)||data?.sessions?.find(x=>x.id===sid);
      const valid=t && !t.isPrivate&&!t.private&&!t.privateNote&&!t.isIncognito&&!t.incognito&&!t.archived&&!t.noStore&&!t.hidden&&!t.withdrawn&&!t.outdated&&t.visibility!=='private';
      return {scope:'live',threadId:valid?id:''};
    }
    if(/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(sid||'') &&
        data?.sessions?.some(x=>x.id===sid&&x.source==='codex'&&!x.archived&&!x.isIncognito)){
      return {scope:'codex:'+sid,threadId:''};
    }
    const task = data?.tasks?.find(t => t.id === scope);
    const bound = (!state.selectedSession || state.selectedSession === 'alma:' + thread)
      && (data?.currentScope ? data.currentScope === scope : scope === 'live' || task?.sources?.includes('alma:' + thread));
    return { scope, threadId: bound && typeof thread === 'string' ? thread : '' };
  }
  window.hudGoalContext = goalContext;

  let goalSubscription = '', goalSignature = '';
  function updateWorkbookActivity() {
    const host = document.getElementById('pane-goals');
    if (!host || state.view !== 'goals') return;
    const data = state.data || {};
    const {scope} = goalContext();
    const offline = offlineBoard || data.connection?.state === 'offline';
    const {rows,allowed,privateIds}=projectLiveBoard(data,remoteRows,new Map(),offline,Date.now());
    const current=goalContext();
    const chats=new Map((data.almaThreads||[]).filter(a=>allowed(a)&&!a.isPrivate&&!a.noStore).map(a=>[a.id,a]));
    const currentId=scope.startsWith('codex:')?scope.slice(6):scope==='live'&&current.threadId?'alma:'+current.threadId:'';
    for(const row of rows){
      if(chats.has(row.id))row.id='alma:'+row.id;
      const chat=row.id.startsWith('alma:')?chats.get(row.id.slice(5)):null;
      if(chat?.title)row.goalTitle=chat.title;
    }
    const selectedChat=chats.get(current.threadId);
    if(selectedChat && scope==='live'&&!rows.some(r=>r.id===currentId)&&!privateIds.has(currentId)){
      rows.unshift({id:currentId,name:selectedChat.model||'Alma',active:false,state:'当前聊天',steps:[{detail:selectedChat.title||'当前聊天'}]});
    }
    if(scope.startsWith('codex:')&&!rows.some(r=>r.id===currentId)){
      const selected=data.sessions?.find(x=>x.id===currentId&&allowed(x)&&!x.isPrivate&&!x.noStore);
      if(selected)rows.unshift({id:currentId,name:selected.model||'Codex',active:false,state:'当前聊天',steps:[{detail:selected.title||'当前聊天'}]});
    }
    const seenGoals=new Set();
    const task = data.tasks?.find(t => t.id === scope);
    const forbidden=new Set();
    const goalLabels=new Map();
    for(const v of [...data.sessions||[],...data.almaThreads||[],...data.agents||[],...data.graph?.nodes||[],...remoteRows||[]]){
      const keys=[v.id,v.sessionId].filter(Boolean);
      if(v.private||v.privateNote||v.isPrivate||v.noStore||v.withdrawn||v.outdated||v.archived||v.hidden||v.incognito||v.isIncognito||v.visibility==='private'){
        for(const k of keys)for(const alias of [k,'alma:'+k,'codex:'+k,'subagent:'+k])forbidden.add(alias);
      }else if(v.title&&v.id)goalLabels.set(v.id,v.title);
    }
    const relevant = rows.filter(row => {
      if(forbidden.has(row.id)||forbidden.has(row.id.replace(/^(?:alma|codex|subagent):/,'')))return false;
      const label=goalLabels.get(row.id)||goalLabels.get(row.id.replace(/^(?:alma|codex|subagent):/,''));
      if(label)row.goalTitle=label;
      if([...data.sessions||[],...data.agents||[],...data.graph?.nodes||[]].some(n=>(n.id===row.id||n.sessionId===row.id||'subagent:'+n.id===row.id)&&(!allowed(n)||n.isPrivate||n.noStore)))return false;
      if(seenGoals.has(row.id)||privateIds.has(row.id)||row.id.startsWith('alma:')&&data.almaThreads?.some(t=>'alma:'+t.id===row.id&&(t.isPrivate||t.noStore)))return false;
      seenGoals.add(row.id);
      if (scope.startsWith('task:')) return row.room === scope || task?.sources?.includes(row.id);
      if (scope.startsWith('codex:')) return row.id === scope.slice(6);
      if (state.selectedSession) return row.id === state.selectedSession;
      return scope === 'live';
    });
    const global = scope === 'live' && !state.selectedSession;
    relevant.sort((a,b)=>Number(b.id===currentId)-Number(a.id===currentId));
    window.HUDWorkbook?.showActivity?.(host, relevant, global, offline, readGoalPlan, current);
  }
  function mountGoals() {
    if(embedded)return
    const host = document.getElementById('pane-goals');
    const { scope, threadId } = goalContext();
    const task = state.data?.tasks?.find(t => t.id === scope);
    const source=task || (threadId?state.data?.almaThreads?.find(t=>t.id===threadId):
      state.data?.sessions?.find(t=>scope==='codex:'+t.id));
    const taskTitle=source && !source.archived && !source.isIncognito && !source.incognito &&
      !source.private && !source.privateNote && !source.isPrivate && !source.noStore && !source.hidden &&
      !source.withdrawn && !source.outdated && source.visibility!=='private' ? source.title||'' : '';
    const events = threadId ? (state.data?.activity || []).filter(e => e.threadId === threadId) : [];
    const context = { scope, threadId, taskTitle, readPlan:readGoalPlan, events, theme:state.theme, palette:state.palette, avatarSrc };
    const signature = JSON.stringify([scope, threadId, taskTitle, events, state.theme, state.palette]);
    if (goalSignature === signature) { updateWorkbookActivity(); if(state.view==='goals') window.HUDGoals?.syncAI?.(); return; }
    goalSignature = signature;
    window.HUDWorkbook?.mount(document.getElementById('hud-workbook'), context);
    if (!window.HUDGoals?.mount) { host.textContent = '目标组件暂不可用，请刷新工作台。'; return; }
    window.HUDGoals.mount(host, context);
    updateWorkbookActivity();void updatePlans();
    if(scope.startsWith('codex:'))goalSubscription='';
    const subscription = JSON.stringify([scope, threadId]);
    if (transport.isPanel && threadId===state.data?.currentThreadId && goalSubscription !== subscription) {
      goalSubscription = subscription;
      transport.send({ type:'goal-subscription', scope, threadId });
    }
  }

  function syncHostScope() {
    const { currentScope, currentThreadId } = state.data;
    if (state.scopeChosen || !currentThreadId || !currentScope ||
        !(currentScope === 'live' || /^task:[0-9a-f]{18}$/.test(currentScope)) || state.scope === currentScope) return;
    pauseReplay();
    state.scope = currentScope;
    state.activeGraph = currentScope === 'live' ? state.data.graph : null;
    state.scopeRev = 0;
    state._didFitCanvas = false;
    if (currentScope !== 'live') transport.send({ type:'setScope', scope:currentScope });
  }
  let autoOpened=false;
  function openCurrentGroup(){
    const frame=document.getElementById('hudchatFrame');
    const taskId=state.data?.currentScope || state.data?.activeTaskId;
    if (taskId === 'live') return;
    const thread = state.data?.currentThreadId;
    if(!thread || !state.data?.tasks?.some(t=>t.id===taskId && t.sources?.includes('alma:'+thread)))return;
    if(autoOpened || !state.hudchatLoaded || !taskId || state.view!=='hudchat' || !frame)return;
    autoOpened=true;
    frame.contentWindow?.postMessage({type:'hud-open-group',taskId,automatic:true,hostSource:'alma:'+thread},'*');
  }
  let scopeTimer=0, statsTimer=0, lastStats=0;
  function refreshScope(){
    if(scopeTimer || state.scope==='live')return;
    scopeTimer=setTimeout(()=>{
      scopeTimer=0;
      if(state.scope!=='live')transport.send({type:'setScope',scope:state.scope});
    },95);
  }
  function scheduleStats(){
    if(statsTimer)return;
    statsTimer=setTimeout(()=>{
      statsTimer=0;
      if(state.view==='stats' && !state.statsLoading)requestStats();
    },Math.max(40,2200-(Date.now()-lastStats)));
  }
  let deferredHUDPaint=false
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&deferredHUDPaint){
      deferredHUDPaint=false
      renderAll()
    }
  })
  function paintActive(){
    if(state.view==='tree'){
      renderTree(true);
    }else if(state.view==='flow'){
      if(state.isPanning){state.deferredPan=true;return}
      renderFlow();
    }else if(state.view==='stats' && document.activeElement?.tagName!=='SELECT')renderStats();
  }

  let navigationEpoch = 0;
  const returns = [];
  function rememberPosition(focus = document.activeElement) {
    const pane = document.getElementById('pane-' + state.view);
    const reading = pane.querySelector('#treeScroll,#vflowScroll');
    const anchor = reading && reading.scrollTop > 0 && [...reading.querySelectorAll('[data-tid],.vnode[data-id]')]
      .find(el=>(el.querySelector(':scope > .tt-detail')||el.querySelector(':scope > .tt-line')||el).getBoundingClientRect().bottom>reading.getBoundingClientRect().top);
    const anchorId = anchor && (anchor.dataset.tid || anchor.dataset.id);
    const offset = anchor && anchor.getBoundingClientRect().top - reading.getBoundingClientRect().top;
    const scroll = [pane, ...pane.querySelectorAll('[id]')].filter(el =>
      el.scrollTop || el.scrollLeft || /Scroll$/.test(el.id)).map(el => [el.id, el.scrollTop, el.scrollLeft]);
    const attribute = [...(focus?.attributes || [])].find(a => a.name.startsWith('data-'));
    const selection = typeof focus?.selectionStart === 'number' ? [focus.selectionStart, focus.selectionEnd] : null;
    const keys = ['view','scope','scopeRev','activeGraph','statusFilter','filterModelKey','selectedId',
      'treeMode','treeSearch','flowLayout','userPinnedLayout','scale','tx','ty','_didFitCanvas','manualCanvas','foldDone','cameraHistory','canvasScope',
      'statsRange','statsAgent','statsRhythmMode','statsExcludeCache','quotaDetailId','selectedSession','scopeChosen'];
    const saved = Object.fromEntries(keys.map(k => [k, state[k]]));
    const folds=[treeFold,searchFold,limits].map(m=>new Map(m));
    saved.expandedVflowIds = new Set(state.expandedVflowIds);
    saved.expandedTreeIds = new Set(state.expandedTreeIds);
    const inspector = !document.getElementById('inspector').hidden;
    function restoreFocus() {
      const target = focus?.isConnected && focus !== document.body ? focus :
        (focus?.id && document.getElementById(focus.id)) ||
        (attribute && [...pane.querySelectorAll('[' + attribute.name + ']')].find(el => el.getAttribute(attribute.name) === attribute.value)) ||
        document.querySelector('#mainSeg .is-active');
      target?.focus({ preventScroll:true });
      if (selection) target?.setSelectionRange?.(...selection);
    }
    function restoreScroll() {
      for (const [id,top,left] of scroll) {
        const el = document.getElementById(id);
        if (el) { el.scrollTop = top; el.scrollLeft = left; }
      }
      if (anchorId) {
        const match = [...reading.querySelectorAll('[data-tid],.vnode[data-id]')]
          .find(el=>(el.dataset.tid || el.dataset.id) === anchorId);
        if (match) reading.scrollTop += match.getBoundingClientRect().top - reading.getBoundingClientRect().top - offset;
      }
    }
    return { saved, inspector, restoreFocus, restoreScroll, folds };
  }
  function pushPosition(position = rememberPosition()) {
    returns.push(position);
    if (returns.length > 12) returns.shift();
    document.getElementById('navBack').hidden = false;
  }
  function returnToPosition(position) {
    const { saved, inspector, restoreFocus, restoreScroll } = position;
    const changed = state.scope !== saved.scope;
    pauseReplay();
    [treeFold,searchFold,limits].forEach((m,i)=>{m.clear();for(const [k,v] of position.folds[i])m.set(k,v)});
    Object.assign(state, saved);
    if (state.scope === 'live') state.activeGraph = state.data?.graph;
    document.body.dataset.flowLayout = state.flowLayout;
    document.getElementById('navBack').hidden = !returns.length;
    setView(saved.view, true);
    document.getElementById('inspector').hidden = true;
    if (inspector && saved.selectedId) renderInspector(saved.selectedId);
    applyCanvasTransform();
    restoreScroll();
    restoreFocus();
    if (changed) transport.send({type:'setScope',scope:state.scope});
  }
  let lastMerged
  function mergeExchanges(delta) {
    if(delta.reuseLists&&!delta.newExchanges?.length&&!delta.exchangeChanges?.length&&lastMerged===delta.exchanges)return false
    lastMerged=delta.exchanges
    const byId = new Map((state.data.exchanges || []).map(e=>[e.id,e]));
    let dirty = false;
    for (const batch of [delta.exchanges,delta.newExchanges,delta.exchangeChanges]) {
      for (const mail of batch || []) {
        if (byId.get(mail.id)===mail || JSON.stringify(byId.get(mail.id)) === JSON.stringify(mail)) continue;
        byId.set(mail.id,mail);
        archive.rows.set(mail.id,mail);
        dirty = true;
      }
    }
    if (dirty) {
      const ordered = [...byId.values()].sort((a,b)=>b.sentAtMs-a.sentAtMs);
      const pin = new Set((delta.exchangeChanges || []).map(e=>e.id));
      state.data.exchanges = ordered.filter((e,i)=>i<240 || pin.has(e.id));
    }
    return dirty;
  }
  // This channel never selects a thread. Only the host's active chat supplies readings.
  function drawTrend(svg,points,key){
    if(!svg)return;
    const list=points||[],nums=(key==='rate'?list.flatMap(p=>[p.rate,p.estimate]):list.map(p=>p[key])).filter(Number.isFinite);
    const end=list.at(-1)?.at||0,start=Math.min(end-3000,list[0]?.at||end);
    const floor=key==='rate'?0:Math.min(...nums),span=Math.max(1,Math.max(...nums)-floor);
    const pathFor=(field)=>{
    let line='',last=null;
    for(const p of list){
      if(!Number.isFinite(p[field])){last=null;continue}
      const x=2+236*(p.at-start)/(end-start),y=30-27*(p[field]-floor)/span;
      line+=(last==null||p.at-last>3000?'M':'L')+x.toFixed(2)+' '+y.toFixed(2);
      last=p.at;
    }
    return line;
    };
    svg.querySelector('path').setAttribute('d',pathFor(key));
    const est=svg.querySelector('.estimated-rate');
    if(est)est.setAttribute('d',pathFor('estimate'));
  }
  function renderTrends(m,stale){
    const points=m?.history||[];
    const rows=m?.models||[];
    const seconds=Math.max(0,Math.round(((points.at(-1)?.at||0)-(points[0]?.at||0))/1000));
    for(const el of document.querySelectorAll('[data-trend-panel]')){
      if(el.closest('[hidden]'))continue;
      el.querySelector('.meter-range').textContent=seconds?'近 '+seconds+' 秒':'等待采样';
      drawTrend(el.querySelector('.speed-line'),points,'rate');
      drawTrend(el.querySelector('.total-line'),points,'total');
      const settled=el.querySelector('.meter-settled');
      const history=m?.breakdown||[], marker=JSON.stringify(history);
      if(settled.dataset.version!==marker){
        settled.dataset.version=marker;settled.replaceChildren();settled.hidden=!history.length;
        if(history.length){
          const title=document.createElement('b');title.textContent='本聊天已记账 · 按模型';settled.append(title);
          for(const item of history){
            const line=document.createElement('div');const cost=Number.isFinite(item.cost)?'≈$'+item.cost.toFixed(5):'待核价';
            line.textContent=item.model+'　'+fmtNum(item.total)+' tok · '+cost;settled.append(line)
          }
        }
      }
      const box=el.querySelector('.meter-models');
      const signature=JSON.stringify(rows.map(x=>x.key));
      if(box.dataset.keys!==signature){
        box.dataset.keys=signature;
        box.replaceChildren();
        for(const row of rows){
          const item=document.createElement('div');item.className='meter-row';
          item.innerHTML='<span></span><svg viewBox="0 0 240 34" preserveAspectRatio="none" aria-hidden="true"><path/></svg><b></b>';
          item.firstChild.textContent=(row.own?'主控 · ':'分工 · ')+row.label;
          box.append(item);
        }
      }
      el.querySelector('.meter-models-empty').hidden=rows.length>0;
      rows.forEach((row,i)=>{
        const item=box.children[i];
        const speed=!stale&&Number.isFinite(row.rate)?((row.speedEstimated??row.estimated)?'≈':'')+row.rate.toFixed(1):'—';
        item.lastChild.textContent=(row.estimated?'≈':'')+fmtCompact(row.total)+' tok · '+speed+' tok/s';
        drawTrend(item.querySelector('svg'),row.history,'rate');
      });
    }
  }
  function trendMarkup(){
    return `<div data-trend-panel>
      <div class="meter-context" data-meter="gauge"></div>
      <div class="meter-plots">
        <div><span>累计用量 · tok</span><svg class="total-line" viewBox="0 0 240 34" preserveAspectRatio="none" aria-label="会话用量趋势"><path/></svg></div>
        <div><span>输出速度 · tok/s</span><svg class="speed-line" viewBox="0 0 240 34" preserveAspectRatio="none" aria-label="会话速度趋势，虚线为估算"><path/><path class="estimated-rate" stroke-dasharray="3 4"/></svg></div>
      </div>
      <details class="meter-fold"><summary>按模型查看 <span class="meter-range"></span></summary>
        <div class="meter-models num"></div>
        <div class="meter-models-empty">暂无可核对的模型分工</div>
        <p>主控显示当前会话。直属分工按工作台的模型分组，不计入主控。分模型小图仅画各自实测速率。</p><div class="meter-settled"></div>
      </details>
    </div>`;
  }

  let meter=null, meterSeq=-1, staleTimer, gaugeExpiry;
  let pendingPaint=0,liveNodes=[];
  function scheduleMeter(){
    if(!pendingPaint)pendingPaint=requestAnimationFrame(()=>{pendingPaint=0;paintMeter()});
  }
  function acceptMeter(value, snapshot=false){
    if(!value){
      meter=null;state.boardMeter=null;desk?.board?.repaintUsage?.();clearTimeout(staleTimer);scheduleMeter();return;
    }
    if(!Number.isSafeInteger(value.seq)||!value.threadId||value.seq<meterSeq||((!snapshot||!meter)&&value.seq===meterSeq))return;
    meter=value;meterSeq=value.seq;state.boardMeter=value;desk?.board?.repaintUsage?.();
    clearTimeout(gaugeExpiry);
    if(value.windowUsage)gaugeExpiry=setTimeout(scheduleMeter,Math.max(1,value.windowUsage.measuredAt+60010-Date.now()));
    clearTimeout(staleTimer);
    if(value.state==='streaming'||value.models?.some(x=>x.rate!=null))
      staleTimer=setTimeout(()=>scheduleMeter(),value.basis==='工作台实测'?6700:2600);
    scheduleMeter();
  }
  // One indicator follows the meter into its detail view. Only telemetry
  // changes its shape. A stopped stream does not imply success or failure.
  function createMeterOrbit() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    canvas.className = 'meter-orbit';
    canvas.setAttribute('aria-hidden','true');
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => {};
    const count = 240, tau = Math.PI * 2;
    // Resample by travelled distance so the leading dot doesn't stall at a tip.
    function trace(lobes, depth) {
      const samples = [], distance = [0], result = [];
      for (let i=0; i<=960; i++) {
        const t = tau*i/960, r = 25-depth*(1-Math.cos(lobes*t));
        const x = 32+r*Math.sin(t), y = 32-r*Math.cos(t);
        if (i) distance.push(distance[i-1]+Math.hypot(x-samples[i-1][0], y-samples[i-1][1]));
        samples.push([x,y]);
      }
      const length = distance[960];
      for (let i=0,j=1; i<count; i++) {
        const d = length*i/count;
        while (distance[j]<d) j++;
        const f = (d-distance[j-1])/(distance[j]-distance[j-1]);
        for (let k=0;k<2;k++) result.push(samples[j-1][k]*(1-f)+samples[j][k]*f);
      }
      return {points:result,length};
    }
    const shapes = {waiting:trace(3,6),streaming:trace(5,8),settling:trace(1,0)};
    const speed = {waiting:44,streaming:96,settling:26};
    let phase=0, start=0, last=0, frame=0, visible=false, mode='', ink='';
    let current, from;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const allowed = () => !document.hidden && document.body.dataset.power==='ac' &&
      document.body.classList.contains('st2') && !reduced.matches;
    function draw(now) {
      frame=0;
      if (!mode || !visible || document.hidden || !canvas.isConnected) return;
      const animate=allowed(), target=shapes[mode];
      if (animate && last && now-last<32) {frame=requestAnimationFrame(draw); return}
      const t = animate && from ? Math.min(1,Math.max(0,(now-start)/520)) : 1;
      current = t===1 ? target.points : target.points.map((v,i)=>v+(from[i]-v)*(1-t)**3);
      if (t===1) from=null;
      if (animate && last) phase=(phase+Math.min(64,now-last)*speed[mode]/1000/target.length)%1;
      last=animate?now:0;
      ctx.clearRect(0,0,64,64);
      ctx.strokeStyle=ctx.fillStyle=ink;
      ctx.lineJoin=ctx.lineCap='round';
      const head=Math.floor(phase*count);
      function segment(n) {
        ctx.beginPath();
        for(let i=n;i>=0;i--){
          const k=((head-i+count)%count)*2;
          ctx.lineTo(current[k],current[k+1]);
        }
        ctx.stroke();
      }
      ctx.globalAlpha=animate ? .36 : .86;ctx.lineWidth=3.6;segment(count);
      ctx.globalAlpha=1;ctx.lineWidth=5;segment(35);
      ctx.beginPath();ctx.arc(current[head*2],current[head*2+1],4,0,tau);ctx.fill();
      if (animate) frame=requestAnimationFrame(draw);
    }
    function refresh() {
      cancelAnimationFrame(frame);frame=last=0;
      if (!mode || !visible || document.hidden) return;
      ink=getComputedStyle(canvas).color;
      draw(performance.now());
    }
    new IntersectionObserver(entries=>{
      visible=entries[entries.length-1].isIntersecting;
      refresh();
    }).observe(canvas);
    new MutationObserver(refresh).observe(document.body,{attributes:true,attributeFilter:['class','data-power','data-theme','data-palette']});
    document.addEventListener('visibilitychange',refresh);
    reduced.addEventListener('change',refresh);
    return (host,next)=>{
      if (!next) {
        if (mode) {mode='';canvas.remove();current=from=null;phase=0;refresh()}
        return;
      }
      const moved=canvas.parentNode!==host;
      if (moved) host.prepend(canvas);
      if (next===mode && !moved) return;
      if (next!==mode) {from=current;start=performance.now();mode=next;canvas.dataset.phase=mode}
      refresh();
    };
  }
  const meterOrbit=createMeterOrbit();
  function paintMeter(){
    const pill=document.getElementById('topRatePill');
    if(!pill)return;
    const m=meter, stale=m && Date.now()-m.at>(m.basis==='工作台实测'?6500:2500);
    const moving=m?.state==='streaming'&&!stale;
    const stateText=!m?'未连接当前聊天':stale&&m.state==='streaming'?'等待采样':moving?'正在输出':
      m.state==='settling'?'待回执':m.state==='waiting'?'等待输出':'空闲';
    const pending=m?.pending||0, total=m?.total??(pending?pending:null);
    const value=total==null?'—':total.toLocaleString('en-US');
    const amount=(m?.estimated||m?.partial?'≈':'')+value;
    const rate=moving&&Number.isFinite(m.rate)?(m.estimated&&!m.measured?'≈':'')+m.rate.toFixed(1):'—';
    const cost=!m?'—':m.included?'套餐内':m.cost==null?'待核价':'≈$'+m.cost.toFixed(5);
    const average=Number.isFinite(m?.windowRate);
    const speedLabel=average?'通道均 '+m.windowRate.toFixed(1):moving&&Number.isFinite(m.estimate)?'≈'+m.estimate.toFixed(1):rate;
    const caption=m?.total==null && pending?'本轮':'会话';
    pill.dataset.live=moving?'yes':'no';
    const summarySpeed=speedLabel==='—'?stateText:speedLabel+' tok/s';
    const compact=m?caption+' '+amount+' tok · '+summarySpeed:'会话 · 暂无信号';
    const full=compact+' · '+cost;
    const visible=m && (m.included || m.cost!=null) ?full:compact;
    const monitor=document.getElementById('liveMonitor');
    const detail=monitor&&!monitor.hidden;
    const phase=moving?'streaming':m?.state==='waiting'?'waiting':m?.state==='settling'?'settling':'';
    meterOrbit(detail?monitor.querySelector('.meter-head'):pill,phase);
    let label=pill.querySelector('.meter-label');
    if(!label){
      label=document.createElement('span');label.className='meter-label';
      for(const node of [...pill.childNodes])if(node.nodeType===3)node.remove();
      pill.append(label);
    }
    pill.setAttribute('aria-label',stateText+' · '+full+'，查看工作台用量');
    if(label.textContent!==visible)label.textContent=visible;
    if(pill.scrollWidth>pill.clientWidth+1)label.textContent=compact;
    if(pill.scrollWidth>pill.clientWidth+1&&m)label.textContent=(m.estimated||m.partial?'≈':'')+fmtCompact(total)+' tok · '+summarySpeed;
    pill.title=full+'。点击查看工作台用量';
    const note=!m?'请选择普通聊天。隐身与隔离聊天不显示。':m.fromGraph?'尚无聊天回执，当前为工作台快照。':
      '累计按当前聊天已回报用量和本轮增量显示。≈ 为暂估，结算后以回执为准。'+
      (average?'通道均为近期窗口均速，不计入会话速度曲线。':'速度实线为会话实测，虚线为宿主估算。')+
      '费用按本机价格估算，以账户账单为准。';
    const g=m?.windowUsage;
    const gauge=g && Date.now()>=g.measuredAt && Date.now()-g.measuredAt<60000
      ? '上下文快照 '+fmtNum(g.occupied)+' / '+fmtNum(g.capacity)+' tok · '+Math.round(g.occupied/g.capacity*100)+'%'
      : '上下文占用暂无有效快照';
    const values={gauge:gauge+'　账户额度另计',state:stateText,total:amount,rate:speedLabel,cost,note,
      caption:m?.total==null&&pending?'本轮输出':'会话用量',
      base:fmtNum(m?.confirmed),pending:m?.pending?(m.estimated?'≈':'')+fmtNum(pending):'—'};
    for(const el of document.querySelectorAll('[data-meter]')){
      const next=values[el.dataset.meter];
      if(el.textContent!==next)el.textContent=next;
    }
    // Inspector and reading view must not substitute a stale platform average for the focused chat.
    const liveId=m?'alma:'+m.threadId:'';
    if(state.view==='flow'){
      for(const el of document.querySelectorAll('#nodeLayer .branch em[data-original]')){
        const here=el.closest(".branch").dataset.id===liveId && total!=null;
        const text=here?(m.estimated||m.partial?'≈':'')+fmtCompact(total)+' tok':el.dataset.original;
        if(el.textContent!==text)el.textContent=text;
        el.title=here?full:el.dataset.originalTitle;
      }
    }
    for(const el of liveNodes){
      const here=el.dataset.liveNode===liveId;
      const next=here?(el.classList.contains('node-tok')?amount+' tok':el.classList.contains('node-spd')?
        summarySpeed:full):el.dataset.fallbackText;
      if(next!=null && next!==el.textContent)el.textContent=next;
    }
    const badge=document.querySelector('.stats-live-badge');
    if(badge)badge.textContent=m?full:'当前聊天未连接';
    if(document.getElementById('liveMonitor')?.hidden===false||state.view==='stats')renderTrends(m,stale);
  }

  function onMessage(msg) {
    if(msg?.type==='show-meter'){
      acceptMeter(msg.value,true);
      if(document.getElementById('liveMonitor').hidden)toggleMeter();
      document.querySelector('#liveMonitor .meter-fold').open=true;
      return;
    }
    if(msg?.type==='hud-usage'){acceptMeter(msg.value);return}
    if (!msg || typeof msg !== 'object') return;
    if(msg.type==='tree-history'){acceptHistory(msg);return}
    if(msg.type==='workboard-result'&&transport.isPanel){
      const complete=panelBoardReads.get(msg.id)
      if(complete){panelBoardReads.delete(msg.id);complete(msg.data)}
      return
    }
    if(msg.type==='goal-message' && transport.isPanel) {
      const { scope, threadId } = goalContext();
      if (threadId && threadId === msg.threadId && scope === msg.scope)
        window.HUDGoals?.ingest?.({ scope, threadId, messageId:msg.messageId, text:msg.text });
      return;
    }
    if(msg.type==='legion-result'){legionPending.get(msg.id)?.(msg);return}
    if(embedded&&msg.type==='reader-jump')return
    if(msg.type==='reader-jump'){
      if(state.view!=='hudchat') pushPosition(rememberPosition());
      autoOpened=true;setView('hudchat');
      const epoch=navigationEpoch;
      const f=document.getElementById('hudchatFrame'), jump=msg.jump;
      const locate=()=>epoch===navigationEpoch && f.contentWindow?.postMessage(jump.id.startsWith('task:')?{type:'hud-open-group',taskId:jump.id,at:jump.at}:{type:'hud-reply',...jump},state.baseOrigin);
      if(state.hudchatLoaded)locate();else f.addEventListener('load',locate,{once:true});return;
    }
    if (msg.consoleUrl) {
      parseConsoleInfo(msg.consoleUrl);
      ensureHudChatIframe();
    }
    if (msg.type === 'prefs' && msg.prefs) {
      if (msg.prefs.palette) state.palette = msg.prefs.palette;
      if (msg.prefs.theme) state.theme = msg.prefs.theme;
      if (msg.prefs.motion && safeGet('hud_v3_motion','auto')!=='off') state.motion = msg.prefs.motion;
      applyPrefs();paintActive();
    }
    if (msg.type === 'state' && msg.data) {
      if (msg.data.revision && msg.data.revision < state.data?.revision) return;
      window.HUDWorkbook?.syncRuns?.(msg.data.dispatchGoalRuns, msg.data.connection?.state === 'offline');
      receiveDispatchGoalRuns(msg.data.dispatchGoalRuns);
      if(typeof msg.data.onAC==='boolean')state.powerAC=msg.data.onAC;
      if(!state.lookLoaded && msg.data.config){
        state.lookLoaded=true;
        if(msg.data.config.allowLegacyLook){
          const legacy={};
          for(const [k,values] of Object.entries({palette:['linen','mist','tide','silver','dusk'],theme:['auto','light','dark'],motion:['auto','on','off']})){
            const value=safeGet('hud_v3_'+k,'');
            if(values.includes(value))legacy[k]=value;
          }
          if(Object.keys(legacy).length){
            Object.assign(msg.data.config,legacy);
            transport.send({type:'updatePref',patch:legacy});
          }
        }
        for(const key of ['palette','theme','motion'])if(msg.data.config[key]){
          state[key]=msg.data.config[key];safeSet('hud_v3_'+key,state[key]);
        }
        applyPrefs();
      }
      lastMerged=null;state.data = msg.data;offlineBoard=false;syncBoard();reportMeter(msg.data.quotas,msg.data.updatedAt);
      if(Object.hasOwn(msg.data,"liveUsage"))acceptMeter(msg.data.liveUsage,true);
      syncHostScope();
      openCurrentGroup();
      state.routing = msg.data.routing || state.routing;
      if (state.scope === 'live'||state.scope===msg.data.graph?.scope) state.activeGraph = msg.data.graph;
      else if(embedded)refreshScope();
      state.refreshing = false;
      renderAll();
    } else if (msg.type === 'delta' && msg.delta) {
      if (!state.data) { transport.send({ type: 'ready' }); return; }
      if(msg.delta.revision && msg.delta.revision<=state.data.revision)return;
      if(typeof msg.delta.onAC==='boolean'){state.data.onAC=msg.delta.onAC;if(state.powerAC!==msg.delta.onAC){state.powerAC=msg.delta.onAC;applyPrefs()}}
      if (msg.delta.dispatchGoalRuns || msg.delta.connection?.state === 'offline')
        window.HUDWorkbook?.syncRuns?.(msg.delta.dispatchGoalRuns, msg.delta.connection?.state === 'offline');
      receiveDispatchGoalRuns(msg.delta.dispatchGoalRuns);
      state.data.quotas = msg.delta.quotas || state.data.quotas;
      state.data.connection = msg.delta.connection || state.data.connection;
      const mailChanged = mergeExchanges(msg.delta);
      state.data.liveTelemetry = msg.delta.liveTelemetry || state.data.liveTelemetry;
      if (msg.delta.tasks) state.data.tasks = msg.delta.tasks;
      if (msg.delta.routing) state.routing = msg.delta.routing;
      if (state.scope === 'live' && msg.delta.liveGraph) state.activeGraph = msg.delta.liveGraph;

      for (const key of ['currentThreadId','currentScope','activity','activeTaskId','focusedId','agents','modelCards']) {
        if (key in msg.delta) state.data[key] = msg.delta[key];
      }
      if(msg.delta.revision)state.data.revision=msg.delta.revision;
      offlineBoard=false;if(msg.delta.liveGraph)state.data.graph=msg.delta.liveGraph;syncBoard();
      syncHostScope();
      mountGoals();
      if(state.scope!=='live' && msg.delta.liveGraph && state.activeGraph?.scope===state.scope){
        const active=msg.delta.liveGraph.nodes.find(n=>n.id==='alma:'+msg.delta.focusedId);
        if(active && state.activeGraph.nodes.some(n=>n.id===active.id)){
          state.activeGraph.nodes=state.activeGraph.nodes.map(n=>n.id!==active.id?n:{
            ...n,status:active.status,statusLabel:active.statusLabel,actionTitle:active.actionTitle,
            tokens:active.tokens??n.tokens,speed:active.speed,tsMs:active.tsMs,time:active.time,modelName:active.modelName,shortModel:active.shortModel,
            avatarKey:active.avatarKey});
        }
      }
      if(state.scope!=='live' && (msg.delta.chatUpdated || msg.delta.changedTaskIds?.includes(state.scope)
          || msg.delta.agents?.length || state.activeGraph?.nodes?.some(n=>n.id.startsWith('subagent:')))){
        refreshScope();
      }

      openCurrentGroup();
      // Forward real-time group-chat changes to embedded HUDChat iframe silently
      const frame = document.getElementById('hudchatFrame');
      if (msg.delta.chatUpdated || msg.delta.addedNodeIds?.length || msg.delta.changedNodeIds?.length) {
        frame?.contentWindow?.postMessage({
          type: 'hud-signal',
          changedTaskIds: msg.delta.changedTaskIds || [],
        }, '*');
      }

      if(document.hidden){deferredHUDPaint=true;return}
      renderTopbar();
      if(state.view!=='tree'&&state.view!=='flow'&&state.view!=='stats'){
        if(state.settingsOpen)renderSettingsPopover()
        return
      }
      const sig=JSON.stringify([state.view,state.scope,state.view==='tree'?msg.delta.activity:msg.delta.activity?.[0]?.id,msg.delta.liveGraph?.nodes?.map(n=>[n.id,n.status,n.statusLabel,n.modelName,n.actionTitle,n.tokens?.total,n.speed?.value,n.speed?.live,n.tsMs,n.summary,n.leadNo]),msg.delta.liveGraph?.edges,msg.delta.exchanges?.map(e=>[e.id,e.state,e.stateLabel,e.replyTo,e.repliedBy,e.answered,e.replyVerified,e.eventReason,e.nativeReason,e.events,e.fullText]),msg.delta.tasks?.map(t=>[t.id,t.totalTokens,t.title,t.sources])]);
      if((state.view==='tree' && msg.delta.changedNodeIds?.length) || sig!==state.lastPaint || (mailChanged && state.view==='tree') || state.view==='stats'){state.lastPaint=sig;paintActive();}
      if(state.view==='stats')scheduleStats();
      if (state.settingsOpen) renderSettingsPopover();
    } else if (msg.type === 'scopeData') {
      if (msg.scope === state.scope && (!msg.revision || msg.revision>=(state.scopeRev||0))) {
        state.scopeRev=msg.revision||0;
        state.activeGraph = msg.graph;
        paintActive();
      }
    } else if (msg.type === 'statsData' && msg.stats) {
      state.statsData = msg.stats;
      state.statsLoading = false;
      if (state.view === 'stats') renderStats();
    } else if (msg.type === 'routingData') {
      receiveDispatchRouting(msg);
    } else if (msg.type === 'dispatchResult') {
      receiveDispatchResult(msg);
    } else if (msg.type === 'desktopStatus') {
      state.desktopStatus = msg.status;
      if (state.settingsOpen) renderSettingsPopover();
    } else if (msg.type === 'switchTab' && msg.tab) {
      if(msg.tab==='flow'&&msg.memberId){studio?.jumpMember(msg.memberId);return}
      setView(msg.tab === 'quota' ? 'stats' : msg.tab);
    }
  }

  /* ---------------- 静态骨架（38px 超紧凑自适应顶栏） ---------------- */
  const root = document.getElementById('app');
  root.innerHTML = `
    <div class="app-shell">
      <header class="topbar" role="banner">
        <div class="topbar-left">
          <span class="conn-dot" id="connDot" title="同步状态"></span>
          <button type="button" class="top-rate-pill num" id="topRatePill" aria-expanded="false" aria-controls="liveMonitor">会话 · 等待连接</button>
        </div>

        <nav class="segmented" id="mainSeg" aria-label="主视图切换">
          <div class="seg-thumb" id="segThumb"></div>
          <button type="button" class="seg-btn" data-view="hudchat"><span class="seg-full">HUD 会话</span><span class="seg-short">会话</span></button>
          <button type="button" class="seg-btn" data-view="flow"><span class="seg-full">思维流</span><span class="seg-short">思维流</span></button>
          <button type="button" class="seg-btn" data-view="workboard"><span class="seg-full">工作板</span><span class="seg-short">工作板</span></button>
          <button type="button" class="seg-btn" data-view="tree"><span class="seg-full">时间树</span><span class="seg-short">时间树</span></button>
          <button type="button" class="seg-btn" data-view="stats"><span class="seg-full">用量统计</span><span class="seg-short">用量</span></button>

          <button type="button" class="seg-btn" data-view="goals"><span class="seg-full">目标</span><span class="seg-short">目标</span></button>
        </nav>

        <div class="topbar-right">
          <button type="button" class="icon-btn" id="refreshBtn" title="立即同步">
            <svg viewBox="0 0 16 16" width="13.5" height="13.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M13.2 8a5.2 5.2 0 1 1-1.5-3.7"/><path d="M13.2 2.8v2.7h-2.7"/></svg>
          </button>
          <button type="button" class="icon-btn" id="settingsBtn" title="外观、自动选模与桌面通道">
            <svg viewBox="0 0 16 16" width="13.5" height="13.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><line x1="2.5" y1="4.5" x2="13.5" y2="4.5"/><circle cx="6" cy="4.5" r="1.5" fill="var(--paper)"/><line x1="2.5" y1="8" x2="13.5" y2="8"/><circle cx="10.5" cy="8" r="1.5" fill="var(--paper)"/><line x1="2.5" y1="11.5" x2="13.5" y2="11.5"/><circle cx="7" cy="11.5" r="1.5" fill="var(--paper)"/></svg>
          </button>
          <button type="button" class="icon-btn" id="openWideBtn" title="在独立大窗打开">
            <svg viewBox="0 0 16 16" width="12.5" height="12.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M9.5 2.5h4v4M13.5 2.5l-6 6M13 9.2v3.3a1 1 0 0 1-1 1H3.5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h3.3"/></svg>
          </button>
        </div>
      </header>

      <section id="liveMonitor" hidden aria-label="当前聊天用量监控">
        <div class="meter-head"><b>当前聊天</b><span data-meter="state"></span>
          <span class="meter-unit">最近 30 秒</span>
          <button type="button" id="meterHide" aria-label="收起监控">收起</button>
        </div>
        <div class="meter-values num">
          <div><span data-meter="caption">会话用量</span> · tok<strong data-meter="total"></strong></div>
          <div>速度 · tok/s<strong data-meter="rate"></strong></div>
          <div>预估费用<strong data-meter="cost"></strong></div>
        </div>
        ${trendMarkup()}
        <div class="meter-split num">已回报 <b data-meter="base"></b> tok</div>
        <div data-meter="note"></div>
      </section>
      <div id="hud-workbook"></div>
      <aside class="floating-popover" id="settingsPopover" hidden></aside>
      <div class="dispatch-modal-backdrop" id="dispatchBackdrop" hidden></div>

      <button type="button" id="navBack" hidden>返回原处</button>
      <main class="main-views">
        <section class="view-pane" id="pane-hudchat">
          <div class="hudchat-fallback" id="hudchatFallback">
            <div>正在连接原版 <strong>HUD 会话</strong> 内置引擎…</div>
            <div style="font-size:11.5px;color:var(--mute)">已启用去重 Alma 实时共享上下文与静默群聊同步</div>
            <button type="button" class="work-btn" id="hudchatRetryBtn">在独立大窗打开</button>
          </div>
          <iframe class="hudchat-frame" id="hudchatFrame" title="HUD 会话（瘦身植入版）" hidden></iframe>
        </section>

        <section class="view-pane" id="pane-workboard" aria-label="实时工作板"></section>
        <section class="view-pane" id="pane-flow">
          <div class="subbar" id="flowSubbar"></div>
          <div class="now-line" id="nowLine" hidden></div>
          <div class="replay-hud" id="replayHud" hidden>
            <span class="replay-step-text" id="replayStepText">准备回放…</span>
            <div class="replay-track"><div class="replay-fill" id="replayFill"></div></div>
            <span class="num" id="replayTokText" style="font-weight:620;font-size:11px">0 tok</span>
            <button type="button" class="ctrl-btn ctrl-text" id="replayResetBtn">重置</button>
          </div>
          <div class="flow-body">
            <div class="vflow-scroll" id="vflowScroll">
              <div class="vflow-stage" id="vflowStage">
                <svg class="vflow-edge-layer" id="vflowEdgeLayer" xmlns="http://www.w3.org/2000/svg"></svg>
                <div class="vflow-content" id="vflowContent"></div>
              </div>
              <div class="empty-state" id="vflowEmpty" hidden>当前筛选条件下没有匹配节点</div>
            </div>

            <div class="cflow-wrap" id="cflowWrap">
              <div class="canvas-pane">
              <div class="canvas-viewport" id="canvasViewport" tabindex="0" role="group" aria-label="思维流画布，方向键平移，加减缩放，0 重设，F 全图，Esc 返回">
                <div class="canvas-world" id="canvasWorld">
                  <div class="stage-bands" id="stageBands"></div>
                  <svg class="edge-layer" id="edgeLayer" xmlns="http://www.w3.org/2000/svg"></svg>
                  <div class="node-layer" id="nodeLayer"></div>
                </div>
              </div>
              <div class="canvas-toolbar">
                <div class="flow-legend">
                  <span class="lg-item">→ 分派</span><span class="lg-item">⇢ 回传</span>
                </div>
                <button type="button" class="ctrl-btn" id="foldDone">收起结束项</button>
                <div class="canvas-controls">
                  <button type="button" class="ctrl-btn" id="undoView" aria-label="返回上个视口" title="返回上个视口 (Esc)" disabled><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"><path d="M6 2 2 6l4 4M3 6h6a4 4 0 0 1 0 8H6"/></svg></button>
                  <button type="button" class="ctrl-btn" id="zoomOutBtn" aria-label="缩小">−</button>
                  <span class="zoom-readout num" id="zoomReadout">100%</span>
                  <button type="button" class="ctrl-btn" id="zoomInBtn" aria-label="放大">+</button>
                  <span class="ctrl-sep"></span>
                  <button type="button" class="ctrl-btn ctrl-text" id="readableBtn" title="按可读宽度重设 (0)">重设</button>
                  <button type="button" class="ctrl-btn ctrl-text" id="fitViewBtn" title="显示全部分工 (F)">全图</button>
                </div>
              </div>
              </div>
              <aside class="inspector" id="inspector" hidden></aside>
            </div>
          </div>
        </section>

        <section class="view-pane" id="pane-tree">
          <div class="tree-scroll" id="treeScroll">
            <div class="tree-inner" id="treeInner"></div>
          </div>
        </section>

        <section class="view-pane" id="pane-stats">
          <div class="stats-scroll" id="statsScroll">
            <div class="stats-inner" id="statsInner"></div>
          </div>
        </section>
        <section class="view-pane" id="pane-goals" aria-label="任务目标"></section>
        <section class="view-pane" id="pane-legion">
          <header><strong>军团</strong><span id="lgSize">读取中…</span><span id="lgCount"></span><button id="lgRefresh" type="button">刷新</button></header>
          <div id="lgError" role="alert"></div>
          <div class="lg-columns"><section><h2>常备队伍</h2><p>派单后由 Alma 启动指挥会话，按各队指令执行。</p><div id="lgSquads"></div></section>
          <section><h2>成员名册</h2><p>点击职责查看配置与红线。战绩为胜场 / 参战，军衔随战绩晋升。</p><div id="lgRoster"></div></section></div>
        </section>
      </main>
    </div>
  `;

  window.addEventListener('hud-workbook-open', event => {
    const context = goalContext();
    const { itemId, scope, threadId } = event.detail || {};
    if ((scope && scope !== context.scope) || (threadId && threadId !== context.threadId)) return;
    setView('goals');
    if (typeof itemId === 'string' && itemId) window.HUDGoals?.locate?.(context, itemId);
  });
  document.getElementById('navBack').onclick=()=>{ if(returns.length) returnToPosition(returns.pop()); };
  const legionPane=document.getElementById('pane-legion');
  const legionPending=new Map(), sending=new Set();
  let lgBusy=false,lgOps=[],lgLoaded=false;
  const roles={cmd:'指挥',eng:'工程',rev:'评审',sco:'侦察'};
  const lgText=x=>typeof x==='object'?JSON.stringify(x):String(x??'—');
  async function legionCall(action,body){
    if(transport.isPanel)return new Promise((resolve,reject)=>{
      const id=requestUUID();
      const timeout=setTimeout(()=>{legionPending.delete(id);reject(Error('请求超时，请刷新确认状态'))},55000);
      legionPending.set(id,m=>{clearTimeout(timeout);legionPending.delete(id);m.error?reject(Error(m.error)):resolve(m.data)});
      transport.send({type:'legion',id,action,body});
    });
    const r=await fetch(state.baseOrigin+'/api/legion/'+action,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+state.token,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(55000)});
    const result=await r.json();if(!r.ok||result.error)throw Error(result.error||r.statusText);return result;
  }
  const legionRanks=['新兵','下士','中士','少尉','中尉','上尉','少校','上校'];
  function lgUnits(units){
    return units.map(u=>`<details class="lg-unit" data-id="${esc(u.id)}">
      <summary><span class="lg-key">${esc(u.duty?.title||u.callsign)}</span><span>${esc(roles[u.role]||'')} · ${esc(u.role)}</span><b title="获胜 / 参战">${esc(u.stats?.wins??0)}/${esc(u.stats?.ops??0)}</b>
      <span class="lg-job">${esc(u.duty?.detail||u.notes?.[0]||'职责待补充')}</span>
      <small>${esc(u.callsign)} · 军衔 ${esc(legionRanks[u.rank]||u.rankName||'待核')}</small>
      <small>${esc(u.agent)} · ${esc(u.model||'默认模型')} · ${esc(u.effort||'自动')}</small></summary>
      <dl>${(u.notes||[]).map(n=>{const [name,...v]=String(n).split('｜');return '<dt>'+esc(v.length?name:'备注')+'</dt><dd>'+esc(v.length?v.join('｜'):name)+'</dd>'}).join('')}</dl>
    </details>`).join('');
  }
  function lgSquads(squads,units){
    const keys={budget:'预算（美元）',timeLimit:'时限（分钟）',worktrees:'独立工作树',noPushMain:'禁止推送主分支',confirmBrief:'任务书确认',askOnlyForPermissions:'仅询问权限',maxRework:'最多返工',overBudget:'超预算',base:'执行环境',reports:'报告',onFail:'失败处理'};
    return squads.map(s=>`<article class="lg-squad" data-id="${esc(s.id)}">
     <h3>${esc(s.name)}</h3><div class="lg-meta">${esc(s.formation)} · ${esc(s.cwd)}</div>
     <div class="lg-control">预算 $${esc(s.orders.budget)} · ${esc(s.orders.timeLimit)} 分钟 · 返工 ${esc(s.orders.maxRework)} 次 · ${s.orders.worktrees?'独立工树':'共用目录'}${s.orders.overBudget==='pause'?' · 超支暂停':''}</div>
     <div class="lg-members">${s.slots.map(m=>{const u=units.find(x=>x.id===m.unitId)||m.unit;return '<button type="button" data-unit="'+esc(m.unitId)+'">'+esc(u?.duty?.title||u?.callsign||m.unitId)+' · '+esc(u?.callsign||u?.role)+'</button>'}).join('')}</div>
     <details><summary>常备指令与验收目标</summary><dl>${Object.entries({...s.orders,signoff:s.signoff}).map(([key,v])=>'<dt>'+esc(key==='signoff'?'人工签收':keys[key]||key)+'</dt><dd>'+esc(typeof v==='boolean'?(v?'是':'否'):({halt:'全队停下',continue:'其他成员继续',here:'本机',rounds:'按轮次',pause:'暂停并询问'})[v]||lgText(v))+'</dd>').join('')}</dl>
     <div class="lg-goal">${s.objectives?.length?s.objectives.map(x=>esc(lgText(x))).join('<br>'):'未配置自动验收目标'}</div></details>
     <form data-name="${esc(s.name)}"><textarea required rows="2" aria-label="${esc(s.name)}任务" placeholder="交给这支队伍的任务…"></textarea><button type="submit">一键派单</button></form>
     <output aria-live="polite"></output><div class="lg-op"></div></article>`).join('');
  }
  function paintOps(){
    legionPane.querySelector('#lgCount').textContent=lgOps.length+' 项进行中';
    for(const card of legionPane.querySelectorAll('.lg-squad')){
      const row=lgOps.find(r=>(r.op||r).squadId===card.dataset.id||r.squad?.id===card.dataset.id);
      const op=row?.op||row,form=card.querySelector('form'),btn=form.querySelector('button');
      btn.disabled=!!card.dataset.unavailable||!!op||sending.has(form.dataset.name);
      btn.textContent=card.dataset.unavailable?'暂不可派单':sending.has(form.dataset.name)?'提交中…':op?'进行中':'一键派单';
      card.querySelector('.lg-op').textContent=op?[op.id,op.state,op.task,...Object.entries(row.progress||{}).map(([n,v])=>n+' '+Math.round(v*100)+'%')].filter(Boolean).join(' · '):'';
    }
  }
  // Never detach a live textarea. Replacing it also cancels IME composition
  // and destroys the undo stack, even if the value is restored immediately.
  function syncSquads(squads,units){
    const list=legionPane.querySelector('#lgSquads');
    const existing=new Map([...list.children].map(card=>[card.dataset.id,card]));
    const template=document.createElement('template');
    template.innerHTML=lgSquads(squads,units);
    const next=[...template.content.children];
    const ids=new Set(next.map(card=>card.dataset.id));
    if(ids.size!==next.length || ids.has(''))throw Error('队伍标识无效');
    for(const incoming of next){
      const current=existing.get(incoming.dataset.id);
      if(!current){list.append(incoming);continue}
      existing.delete(incoming.dataset.id);
      const form=current.querySelector('form'), name=incoming.querySelector('form').dataset.name;
      delete current.dataset.unavailable;
      form.dataset.name=name;
      form.querySelector('textarea').setAttribute('aria-label',name+'任务');
      for(const selector of ['h3','.lg-meta','.lg-control','.lg-members','details dl','.lg-goal']){
        const old=current.querySelector(selector),fresh=incoming.querySelector(selector);
        if(!old||!fresh)continue;
        if(old.innerHTML!==fresh.innerHTML)old.replaceChildren(...fresh.childNodes);
      }
    }
    for(const card of existing.values()){
      const input=card.querySelector('textarea');
      if(!input.value && input!==document.activeElement){card.remove();continue}
      card.dataset.unavailable='true';
      card.querySelector('output').textContent='队伍已变更，草稿保留在本页。请核对后再操作。';
    }
  }
  async function loadLegion(full=true){
    if(lgBusy)return;lgBusy=true;
    const status=legionPane.querySelector('#lgError'),button=legionPane.querySelector('#lgRefresh');
    button.disabled=true;
    try{
      const [active,roster,squads]=await Promise.all([legionCall('active'),full&&legionCall('roster'),full&&legionCall('squads')]);
      if(full){
        const open=[...legionPane.querySelectorAll('.lg-unit[open]')].map(x=>x.dataset.id);
        legionPane.querySelector('#lgRoster').innerHTML=lgUnits(roster.units);
        syncSquads(squads.squads,roster.units);
        legionPane.querySelector('#lgSize').textContent=squads.squads.length+' 支队伍 · '+roster.units.length+' 名成员';
        for(const u of legionPane.querySelectorAll('.lg-unit'))u.open=open.includes(u.dataset.id);
        lgLoaded=true;
      }
      lgOps=active.ops;paintOps();status.textContent='';
    }catch(e){status.textContent='军团读取失败 · '+e.message+'，请刷新重试。'}
    finally{button.disabled=false;lgBusy=false}
  }
  legionPane.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.id==='lgRefresh')loadLegion();
    if(b.dataset.unit){const u=[...legionPane.querySelectorAll('.lg-unit')].find(u=>u.dataset.id===b.dataset.unit);if(u){u.open=true;u.scrollIntoView({block:'center'})}}
  });
  legionPane.addEventListener('submit',async e=>{
    e.preventDefault();const f=e.target,squad=f.dataset.name,task=f.querySelector('textarea').value.trim();
    if(f.closest('.lg-squad')?.dataset.unavailable)return;
    const current=()=>f.isConnected&&f.dataset.name===squad?f.parentElement:null;
    const note=s=>{const out=current()?.querySelector('output');if(out)out.textContent=s};
    if(!task){note('请填写任务内容');return}
    if(sending.has(squad))return;
    sending.add(squad);paintOps();note('正在提交…');
    try{
      const d=await legionCall('deploy',{squad,task});note('已创建行动 '+d.op.id);
      const field=current()?.querySelector('textarea');if(field?.value.trim()===task)field.value='';
      lgOps.push({op:d.op});
    }catch(err){note('派单未确认 · '+err.message+'。请先刷新核对，避免重复提交。')}
    finally{sending.delete(squad);paintOps();loadLegion(false)}
  });
  setInterval(()=>{if(state.view==='legion'&&!document.hidden&&lgLoaded)loadLegion(false)},6500);

  function updateSegThumb() {
    const seg = document.getElementById('mainSeg');
    const active = seg?.querySelector(`.seg-btn[data-view="${state.view}"]`);
    const thumb = document.getElementById('segThumb');
    if (!active || !thumb || active.offsetWidth === 0) return;
    if (active.offsetLeft < seg.scrollLeft || active.offsetLeft + active.offsetWidth > seg.scrollLeft + seg.clientWidth)
      seg.scrollLeft = active.offsetLeft - (seg.clientWidth - active.offsetWidth) / 2;
    const rect=active.getBoundingClientRect();
    const z=seg.currentCSSZoom||1;
    const x=(rect.left-seg.getBoundingClientRect().left)/z+seg.scrollLeft-seg.clientLeft;
    thumb.style.width=rect.width/z+'px';
    thumb.style.transform='translateX('+(x-thumb.offsetLeft)+'px)';
  }

  if (typeof ResizeObserver !== 'undefined') {
    const watch=new ResizeObserver(updateSegThumb);
    document.querySelectorAll('#mainSeg,#mainSeg .seg-btn').forEach(el=>watch.observe(el));
  }
  function renderTopbar() {
    document.querySelectorAll('#mainSeg .seg-btn').forEach(b=>{
      const active=b.dataset.view===state.view;
      b.classList.toggle('is-active',active);
      if(active)b.setAttribute('aria-current','page');
      else b.removeAttribute('aria-current');
    });
    const dot = document.getElementById('connDot');
    const conn = state.data?.connection;
    const tel = state.data?.liveTelemetry;
    if (dot) {
      dot.className = 'conn-dot' + (conn?.state === 'stale' || conn?.state === 'cached' ? ' is-stale' : conn?.state === 'offline' ? ' is-offline' : '');
      dot.title = `${conn?.label || '同步中'} · 版本 #${conn?.revision ?? 0}${tel?.peakTokPerSec ? ` · 峰值 ${tel.peakTokPerSec} tok/s` : ''}`;
    }
    paintMeter();
    document.getElementById('refreshBtn')?.classList.toggle('is-spinning', state.refreshing);
    updateSegThumb();
  }

  var endPage
  function preparePage(from,to){
    endPage?.()
    const body=document.body
    if(!from||from===to||!body.classList.contains('st2')||body.dataset.power!=='ac'||document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches)return
    const a=document.getElementById('pane-'+from),b=document.getElementById('pane-'+to)
    if(!a||!b||a.offsetWidth===0)return
    const direction=views.indexOf(to)>views.indexOf(from)?1:-1
    a.classList.add('st5-leave');b.classList.add('st5-enter')
    const sheet=a,under=b
    sheet.classList.add('st5-paper')
    const fx=[]
    let ended=false
    const finish=endPage=()=>{
      if(ended)return
      ended=true
      for(const m of fx)m.cancel()
      for(const x of [a,b])x.classList.remove('st5-leave','st5-enter','st5-paper')
      sheet.style.transformOrigin='';endPage=null
    }
    return ()=>{
      if(ended)return
      const opts={duration:335,fill:'both',easing:'cubic-bezier(.2,.69,.23,1)'}
      const cover=[{transform:'translate3d(0,0,0) rotateY(0deg)'},{transform:'translate3d(-102%,0,0) rotateY(-13deg)'}]
      const base=[{transform:'translate3d(7%,0,0)'},{transform:'translate3d(0,0,0)'}]
      if(direction<0){
       cover[1].transform='translate3d(102%,0,0) rotateY(13deg)'
       sheet.style.transformOrigin='0% 50%'
       base[0].transform='translate3d(-7%,0,0)'
      }
      fx.push(sheet.animate(cover,opts))
      if(to!=='hudchat')fx.push(under.animate(base,opts))
      fx[0].finished.then(finish,finish)
    }
  }

  function setView(v, returning = false) {
    if (!views.includes(v)) return;
    if(v===state.view && !returning && v==='hudchat' && state.hudchatLoaded){openCurrentGroup();return;}
    const turn=preparePage(state.view,v);
    if(v!==state.view){filmScope='';resetRoutes();navigatorHUD?.leave(v)}
    if (v !== state.view) { pauseReplay();state.deferredPan=false;stopPan(); }
    navigationEpoch++;
    if(v!=='flow')messageFocus=null;
    state.view = v;syncBoard();timePower();studio?.view(v);
    if(v==='legion' && (!returning || !lgLoaded))loadLegion();
    document.body.dataset.view = v;
    syncChatVisibility();
    renderTopbar();
    mountGoals();
    if (v === 'hudchat') {
      ensureHudChatIframe();openCurrentGroup();
    } else if (v === 'flow') {
      renderFlow();
    } else if (v === 'tree') {
      renderTree();
    } else if (v === 'stats') {
      renderStats();
      if (!state.statsLoading && (!state.statsData || Date.now()-lastStats>2200)) requestStats();
    }
    navigatorHUD?.enter(v,!returning);turn?.();
  }

  function syncChatVisibility() {
    const pane=document.getElementById('pane-hudchat');
    const active=state.view==='hudchat';
    if(pane) pane.inert=!active;
    const frame=document.getElementById('hudchatFrame');
    if(state.hudchatLoaded)frame?.contentWindow?.postMessage({type:'hud-visible',active},'*');
  }
  const frameKey=Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
  function ensureHudChatIframe() {
    if(state.view!=='hudchat')return;
    const frame = document.getElementById('hudchatFrame');
    const fb = document.getElementById('hudchatFallback');
    if (!frame || !state.baseOrigin || !state.token) return;
    if (frame.dataset.token === state.token) return;
    const src = `${state.baseOrigin}/hudchat/index.html?token=${encodeURIComponent(state.token)}&palette=${encodeURIComponent(state.palette)}&theme=${encodeURIComponent(state.theme)}`;
    frame.dataset.token = state.token;
    state.hudchatLoaded = false;
    frame.src = src+'#hudView='+frameKey;
    frame.onload = () => {
      state.hudchatLoaded = true;
      frame.hidden = false;syncChatVisibility();openCurrentGroup();
      if (fb) fb.hidden = true;
      frame.contentWindow?.postMessage({ type: 'hud-prefs',onAC:state.powerAC, palette: state.palette, theme: state.theme, motion: state.motion }, '*');
    };
    setTimeout(() => {
      if (!state.hudchatLoaded && fb) {
        fb.querySelector('div').innerHTML = '当前面板沙盒未允许直接加载本地 iframe，请点击下方在独立大窗打开完整版 <strong>HUD 会话</strong>';
      }
    }, 3500);
  }

  function jumpToHudChat({ sessionId = '', taskId = '', eventId = '' }) {
    pushPosition(rememberPosition());
    autoOpened = true;
    setView('hudchat');
    const epoch = navigationEpoch;
    const frame = document.getElementById('hudchatFrame');
    const locate = () => {
      if (epoch !== navigationEpoch || !state.baseOrigin) return;
      frame.contentWindow?.postMessage({ type: 'hud-locate', sessionId, taskId, eventId }, state.baseOrigin);
    };
    if (state.hudchatLoaded) locate();
    else frame.addEventListener('load', locate, {once:true});
  }

  /* ---------------- 模块 2：动态非模板协同思维流 ---------------- */
  // Focus a message on the original graph where possible. For unindexed rooms,
  // offer a bounded, navigable view of actual messages, with only explicit reply edges.
  let messageFocus=null
  function messageGraph(){
    const m=messageFocus
    if(!m||state.view!=='flow')return null
    const original=state.activeGraph
    if(original?.scope===m.id){
      const hit=original.nodes.find(n=>n.eventId===m.event)||
        original.nodes.find(n=>m.session&&(n.id===m.session||n.sessionId===m.session))
      if(hit){
        m.node=hit.id
        return {...original,nodes:original.nodes.map(n=>n===hit?{...n,eventId:m.event,taskId:m.id}:n)}
      }
    }
    return m.graph
  }
  function messageOpen(m){
    if(!Array.isArray(m.refs)||!m.refs.length||m.refs.length>12||!m.id?.startsWith('task:'))return
    const sel=m.refs.find(r=>r.event===m.event)
    if(!sel)return
    pushPosition()
    const keys=new Map(m.refs.map((r,i)=>[r.event,'message-'+i]))
    const nodes=m.refs.map((r,i)=>{
      const time=new Date(r.time).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})
      const title=String(r.author).slice(0,48)
      return {id:keys.get(r.event),taskId:m.id,eventId:r.event,stage:'s1',order:i+1,
        parentIds:r.reply&&keys.has(r.reply)?[keys.get(r.reply)]:[],time,timeRange:time,tsMs:r.time,
        durationLabel:'原始记录',modelName:title,shortModel:title,modelKey:title,host:'alma',avatarKey:'alma.png',
        lightColor:'#a34e31',darkColor:'#e7a68c',status:'done',statusLabel:'已记录',roleTag:'群消息',
        actionTitle:time+' · '+r.kind,summary:m.title,details:[title+' · '+time],artifact:'群消息',tokens:null,
        speed:{value:null,unit:'tok/s',basis:'无独立计量',live:false},x:0,y:0}
    })
    const edges=nodes.flatMap(n=>n.parentIds.map(from=>({from,to:n.id,kind:'reply'})))
    messageFocus={id:m.id,event:m.event,session:sel.session,node:keys.get(m.event),graph:{
      scope:m.id,title:m.title,nodes,edges,vflowPlan:[],totalTokens:0,runningCount:0,
      stages:[{id:'s1',label:'群消息 · 相邻记录',time:'',shortLabel:'群消息',x:0,w:1050}]}}
    if(validFlowTask(m.id)&&state.scope!==m.id){
      state.scopeChosen=true;state.selectedSession='';state.scopeRev=0;state.activeGraph=null;state.scope=m.id
      transport.send({type:'setScope',scope:m.id})
    }
    state.foldDone=false;state.filterModelKey=null;state.statusFilter='all';state.manualCanvas=false;state._didFitCanvas=false
    setView('flow')
  }
  function focusMessageNode(){
    const m=messageFocus
    if(!m||m.shown===m.node||state.view!=='flow')return
    const id=m.shown=m.node
    state.selectedId=id
    requestAnimationFrame(()=>{
      if(messageFocus!==m||m.node!==id||state.view!=='flow')return
      if(state.flowLayout!=='vertical'){
        focusCanvasStage(null,id)
        for(const el of document.querySelectorAll('.flow-node'))el.classList.toggle('is-selected',el.dataset.id===id)
        renderInspector(id)
      }else{
        const el=[...document.querySelectorAll('.vnode')].find(el=>el.dataset.id===id)
        el?.classList.add('is-selected');el?.scrollIntoView({block:'center'})
      }
    })
  }

  // Session graphs contain both dispatches and returns. Keep all the paths,
  // but only let first arrivals constrain the order in which cards appear.
  function linkedGraph(graph){
    if(!graph?.nodes?.length)return graph
    const ids=new Set(graph.nodes.map(n=>n.id))
    const isLive=graph.scope==='live'
    const edges=(graph.edges||[]).filter(e=>e.from!==e.to&&ids.has(e.from)&&ids.has(e.to))
    const pair=(from,to)=>JSON.stringify([from,to])
    const seen=new Set(edges.map(e=>pair(e.from,e.to)))
    function link(from,to,kind){
      if(!ids.has(from)||!ids.has(to)||from===to||seen.has(pair(from,to)))return
      seen.add(pair(from,to))
      edges.push({id:'bound:'+pair(from,to),from,to,kind})
    }
    for(const n of graph.nodes)link(n.directParent,n.id,'parent')
    if(isLive){
      for(const session of state.data?.sessions||[]){
        if(!session.hidden&&!session.private&&!session.archived&&!session.isIncognito&&session.visibility!=='private')link(session.parentId,session.id,'parent')
      }
      for(const task of state.data?.tasks||[]){
        if(task.private||task.isIncognito||task.hidden||task.archived||task.visibility==='private')continue
        for(const member of task.sessionBreakdown||[]){
          if(!member.private&&!member.hidden&&!member.isIncognito&&member.visibility!=='private')link(member.parentId,member.id,'parent')
        }
      }
      for(const e of state.data?.exchanges||[]){
        if(e.private||e.hidden||e.withdrawn||e.outdated||e.visibility==='private'||!e.sentAtMs)continue
        link(e.from?.sessionId,e.to?.sessionId,e.replyTo?'reply':'exchange')
      }
    }
    for(const n of graph.nodes){
      for(const parent of n.parentIds||[])link(parent,n.id,'parent')
    }
    const parents=new Map(graph.nodes.map(n=>[n.id,new Set()]))
    function dependsOn(id,target){
      const pending=new Set([id])
      for(const key of pending){
        if(key===target)return true
        for(const parent of parents.get(key)||[])pending.add(parent)
      }
      return false
    }
    const primary=edges.filter(e=>e.kind==='parent')
    const transfers=edges.filter(e=>e.kind!=='parent'&&e.kind!=='reply')
    for(const e of [...primary,...transfers]){
      if(ids.has(e.from)&&ids.has(e.to)&&!dependsOn(e.from,e.to))parents.get(e.to).add(e.from)
    }
    // A historical reply can itself be a new event. Session-level feedback
    // to an existing sender must never gate that sender's first appearance.
    const events=new Set(graph.nodes.filter(n=>n.eventId).map(n=>n.id))
    for(const e of edges)if(e.kind==='reply'&&events.has(e.to)&&ids.has(e.from)&&!dependsOn(e.from,e.to))parents.get(e.to).add(e.from)
    return {...graph,edges,nodes:graph.nodes.map(n=>({...n,parentIds:[...parents.get(n.id)]}))}
  }

  function currentGraph() {
    if(messageFocus&&state.view==="flow")return linkedGraph(messageGraph());
    return linkedGraph(state.activeGraph || state.data?.graph) || {
      scope: 'live', title: '全局实时协同思维流', subtitle: '', stages: [], vflowPlan: [], nodes: [], edges: [],
      totalTokens: 0, runningCount: 0, blockedCount: 0, peakSpeed: 0, worldWidth: 960, worldHeight: 540,
    };
  }

  function matchNode(n) {
    if (state.filterModelKey && n.host !== state.filterModelKey && n.modelKey !== state.filterModelKey) return false;
    if (state.statusFilter === 'running') return isRunningStatus(n.status);
    if (state.statusFilter === 'done') return isDoneStatus(n.status);
    if (state.statusFilter === 'attention') return n.status === 'blocked' || n.status === 'waiting';
    return true;
  }

  function usageBoxHtml(n) {
    if (!Number.isFinite(n.tokens?.total)) {
      return `<div class="usage-box"><div class="usage-row"><span>Token 消耗</span><strong>—</strong></div><div class="usage-basis">${esc(n.speed?.basis || '无消耗记录')}</div></div>`;
    }
    const t = n.tokens;
    const parts=[t.input,t.output,t.reasoning,t.cacheRead];
    const known=parts.every(v=>Number.isFinite(v)&&v>=0);
    const denom = known ? Math.max(1, parts.reduce((a,b)=>a+b,0)) : 1;
    return `
      <div class="usage-box">
        <div class="usage-row"><span>Token 明细（含缓存）</span><strong class="num">${fmtNum(t.total)}</strong></div>
        ${known ? `<div class="usage-split-bar">
          <div style="width:${(t.input / denom) * 100}%;background:#3057bf"></div>
          <div style="width:${(t.output / denom) * 100}%;background:#0e7a65"></div>
          <div style="width:${(t.reasoning / denom) * 100}%;background:#b45309"></div>
          <div style="width:${(t.cacheRead / denom) * 100}%;background:var(--mute);opacity:0.4"></div>
        </div>` : ''}
        <div class="usage-grid">
          <span>输入：<b>${fmtNum(t.input)}</b></span>
          <span>输出：<b>${fmtNum(t.output)}</b></span>
          <span>推理：<b>${fmtNum(t.reasoning)}</b></span>
          <span>缓存：<b>${fmtNum(t.cacheRead)}</b></span>
        </div>
        <div class="usage-basis">速率：${n.speed?.value !== null && n.speed?.value !== undefined ? `${n.speed.value} tok/s` : '暂无速率'} · ${esc(n.speed?.basis || '')}</div>
      </div>`;
  }

  // Frozen view of recorded events. Never change the live graph or dispatch.
  function timeLensExample(){
    const base=new Date(2026,11,27,14).getTime(),graph={title:'模拟协作 · 优化阅读侧栏',scope:'live',nodes:[],edges:[]}
    for(const [id,modelName,actionTitle,summary,statusLabel,color,total,parents] of [
    [1,'Codex #01','拆分任务','保留正文阅读位置，检查窄窗操作。','发起','#22695d',320,[]],
    [2,'Gemini Neon','核对需求','核对三项要求：保留选区、可暂停、可返回。','回稿','#4079ad',610,[1]],
    [3,'Claude Sonnet 5.6','调整布局','把播放控制放在底部，正文独立滚动。','回稿','#b8613e',820,[1]],
    [4,'Gemini Carbon','复核两份方案','检查回退路径和窄窗排版。','复核','#82753a',540,[2,3]],
    [5,'Codex #02','合并修改','试试在下方模拟移除 Gemini Neon，再点「还原」。','完成','#22695d',450,[4]]]){
     graph.nodes.push({id:String(id),sessionId:String(id),modelName,actionTitle,summary,statusLabel,lightColor:color,darkColor:color,tokens:{total},tsMs:base+id*30000})
     for(const from of parents)graph.edges.push({from:String(from),to:String(id),kind:'parent'})
    }
    const exchanges=[{id:'demo',from:graph.nodes[0],to:graph.nodes[1],sentAtMs:base+40000,summary:'请核对窄窗阅读体验。',events:[{atMs:base+45000,state:'已接收'}]}]
    return {graph,exchanges}
  }
  function openTimeLens(example=false) {
    const sample=example===true?timeLensExample():null
    const dialogId=sample?'timeLensDemo':'timeLens'
    if(document.getElementById(dialogId)||state.view!=='flow'||state.replaying||movie)return
    const g=sample?.graph||currentGraph(), scope=g.scope||state.scope
    const nodes=new Map(g.nodes.map(n=>[n.id,n])), ids=new Map(), rows=[], links=[]
    const scroll=document.querySelector('#vflowScroll'), top=scroll?.scrollTop
    for(const n of g.nodes){
      ids.set(n.id,n.id)
      if(n.sessionId)ids.set(n.sessionId,n.id)
      rows.push({at:n.tsMs,id:n.id,node:n,title:n.actionTitle,body:[n.summary,...(n.details||[])].filter(Boolean).join('\n'),label:n.statusLabel||n.status})
    }
    for(const e of g.edges||[])if(nodes.has(e.from)&&nodes.has(e.to)&&e.from!==e.to)
      links.push({a:e.from,b:e.to,kind:e.kind})
    const sent=new Map()
    const exchanges=new Map(sample?[]:archive.rows)
    for(const e of sample?.exchanges||state.data?.exchanges||[])exchanges.set(e.id,e)
    if(sample||!messageFocus)for(const e of exchanges.values()){
      const a=ids.get(e.from.sessionId),b=ids.get(e.to.sessionId)
      if(scope!=='live' && e.taskId!==scope && (e.taskId||!a||!b))continue
      if(a&&b&&e.sentAtMs>0){
        const pair=JSON.stringify([a,b,e.replyTo?'reply':'exchange'])
        sent.set(pair,Math.min(sent.get(pair)??Infinity,e.sentAtMs))
      }
      const title=identity(e.from).label+' → '+identity(e.to).label
      rows.push({at:e.sentAtMs,id:a,title,label:'发送',body:e.summary})
      for(const ev of e.events||[])if(ev.atMs&&ev.atMs>=e.sentAtMs)
        rows.push({at:ev.atMs,id:a,title,label:ev.state,body:e.summary})
    }
    const steps=new Map(sample?[]:archive.activity)
    for(const e of sample?[]:state.data?.activity||[])steps.set(e.id,e)
    if(sample||!messageFocus)for(const e of steps.values()){
      const id=ids.get(e.session||'alma:'+e.threadId)
      if(id)rows.push({at:e.at,id,title:identity(nodes.get(id)).label+' · '+e.title,label:e.failed?'受阻':'活动',body:e.model})
    }
    for(const e of links){
      e.at=e.kind==='parent'||(e.kind==='reply'&&nodes.get(e.b).eventId)?0:sent.get(JSON.stringify([e.a,e.b,e.kind]))
    }
    const events=rows.filter(r=>Number.isFinite(r.at)&&r.at>0).sort((a,b)=>a.at-b.at)
    const d=document.createElement('dialog')
    d.id=dialogId;d.setAttribute('aria-label',sample?'时间回溯 · 模拟数据':'时间回溯')
    d.innerHTML=`<style>
    #timeLens{margin:auto;box-sizing:border-box;width:min(850px,96vw);max-width:96vw;height:min(720px,94dvh);max-height:94dvh;padding:0;border:1px solid var(--line);background:var(--bg);color:var(--text);border-radius:20px;box-shadow:0 22px 80px #0003;font:13px/1.55 var(--ui-font);overflow:hidden}
    #timeLens [hidden]{display:none!important}
    #timeLens[open]{display:flex;flex-direction:column}
    #timeLens::backdrop{background:#161c224d}
    #timeLens :is(header,footer,.tlBar){display:flex;align-items:center;gap:8px;flex-wrap:wrap}
    #timeLens :is(header,footer){padding:12px 16px;background:var(--paper)}
    #timeLens strong{font-size:16px}
    #timeLens :is(button,select){font:inherit;color:inherit;background:var(--wash);border:1px solid var(--line);border-radius:18px;padding:4px 10px;cursor:pointer;max-width:100%}
    #timeLens button:hover,#timeLens button[aria-current=true]{background:var(--accent);color:var(--paper)}
    #timeLens button:disabled{opacity:.45;cursor:default}
    #timeLens .tlRight{margin-left:auto}
    #timeLens input{width:100%;accent-color:var(--accent);margin:0}
    #timeLens .tlMain{overflow:auto;overscroll-behavior:contain;flex:1;padding:14px 18px;overflow-wrap:anywhere}
    #timeLens .tlNote{color:var(--second);font-size:12px}
    #timeLens .tlRows button{display:block;text-align:left;width:100%;border:0;border-radius:9px;background:transparent;padding:7px;margin:2px 0}
    #timeLens .tlRows button:hover{background:var(--wash);color:inherit}
    #timeLens .tlRows button[aria-current=true]{background:var(--wash);color:inherit;box-shadow:inset 3px 0 var(--accent)}
    #timeLens .tlRows{border-left:1px solid var(--line);padding-left:8px;margin:8px 0}
    #timeLens .tlBody{white-space:pre-wrap;user-select:text;margin:6px 0 14px}
    #timeLens summary{cursor:pointer;padding:8px 0;font-weight:600}
    #timeLens .tlDot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:7px}
    #timeLens .tlStat{font-variant-numeric:tabular-nums;color:var(--accent)}
    </style>
    <header><strong>时间回溯</strong>${sample?'<span class="tlStat">模拟数据</span>':'<button id="tlDemo">试用示例</button>'}<button class="tlRight" id="tlExit">${sample?'退出示例':'返回现场'}</button></header>
    <div class="tlMain"><div class="tlNote">${esc(g.title)} · 已加载记录${rows.length>events.length?' · '+(rows.length-events.length)+' 条缺时间未排入':''}</div>
    <div id="tlFocus"></div>
    <details open><summary>成员与分支</summary><div class="tlBar"><select aria-label="模拟移除成员"></select><button id="tlReset">还原</button></div>
    <div id="tlImpact" class="tlNote"></div><div class="tlRows" id="tlNodes"></div></details>
    <details id="tlHistory"><summary>按时间查找记录</summary><div class="tlRows" id="tlList"></div></details></div>
    <footer><div id="tlTime"></div><span class="tlRight tlStat" id="tlCount"></span>
    <input type="range" min="0" step="1" aria-label="回溯至事件">
    <button id="tlPrev">上一步</button><button id="tlPlay">播放</button><button id="tlNext">下一步</button><span class="tlNote">按事件步进</span></footer>`
    if(sample){
      const css=d.querySelector('style')
      css.textContent=css.textContent.replaceAll('#timeLens','#timeLensDemo').replaceAll('#tl','#demoTl')
      for(const el of d.querySelectorAll('[id^="tl"]'))el.id='demoTl'+el.id.slice(2)
    }
    const $=s=>d.querySelector(sample?s.replace('#tl','#demoTl'):s),range=$('input'),sel=$('select'),main=$('.tlMain')
    let index=events.length-1,timer=null,selected=null
    range.max=String(Math.max(0,index))
    const name=n=>identity(n).label
    const key=n=>n.sessionId?'session:'+n.sessionId:n.eventId&&n.modelKey&&n.modelKey!=='unknown'?'author:'+JSON.stringify([n.host,n.modelKey,name(n)]):'node:'+n.id
    const members=new Map()
    for(const n of g.nodes)if(!members.has(key(n)))members.set(key(n),name(n)+' · '+(members.size+1))
    sel.add(new Option('模拟移除成员…',''))
    let options=''
    const kind={parent:'分支',reply:'回复／引用',exchange:'互发',supersedes:'替代'}
    const totals=new Map(),seen=new Map()
    let sum=0,missing=0
    for(const [i,r] of events.entries()){
      if(r.node){
        seen.set(r.id,i)
        const t=r.node.tokens?.total,k=r.node.sessionId||r.id
        if(Number.isFinite(t)){sum+=t-(totals.get(k)||0);totals.set(k,t)}else missing++
      }
      r.stat=(totals.size?fmtNum(sum)+' tok':'用量未知')+(missing?' · '+missing+' 项未报':'')
    }
    function pause(){clearInterval(timer);timer=null;$('#tlPlay').textContent='播放'}
    function paint(){
      const cur=events[index]
      if(!cur){
        $('#tlFocus').textContent='暂无带时间的记录，可返回现场切换任务。'
        d.querySelectorAll('footer,details').forEach(x=>x.hidden=true)
        return
      }
      range.value=String(index)
      $('#tlTime').textContent=stamp(cur.at)+' · '+(index+1)+'/'+events.length
      $('#tlCount').textContent=cur.stat
      $('#tlPrev').disabled=index===0;$('#tlNext').disabled=index===events.length-1
      $('#tlPlay').disabled=events.length<2
      const active=g.nodes.filter(n=>seen.get(n.id)<=index)
      const visible=new Set(active.map(n=>n.id)), incoming=new Map(), outgoing=new Map()
      for(const e of links)if(visible.has(e.a)&&visible.has(e.b)&&(e.at<=cur.at||index===events.length-1)){
        if(!incoming.has(e.b))incoming.set(e.b,[])
        if(!outgoing.has(e.a))outgoing.set(e.a,[])
        incoming.get(e.b).push(e);outgoing.get(e.a).push(e.b)
      }
      const keys=new Set(active.map(key)), signature=JSON.stringify([...keys])
      if(options!==signature){
        const old=sel.value
        sel.length=1
        for(const k of keys)sel.add(new Option(members.get(k),k))
        if(keys.has(old))sel.value=old
        options=signature
      }
      const removed=new Set(active.filter(n=>sel.value&&key(n)===sel.value).map(n=>n.id))
      const affected=new Set(removed)
      for(const id of affected)for(const b of outgoing.get(id)||[])affected.add(b)
      $('#tlImpact').textContent=sel.value?'预览移除 '+removed.size+' 个节点，关联下游 '+(affected.size-removed.size)+' 个。仅按图中连线推演，不代表一定失败。':'选择成员查看关联影响，不改变实际派单。'
      const r=selected!==null?events[selected]:cur
      $('#tlFocus').innerHTML=`<div class="tlNote">节点按记录时间出现，状态与用量为节点快照，非逐秒账单。</div>
        <div style="margin-top:12px" class="tlStat">${esc(r.label)} · ${esc(r.node?name(r.node):stamp(r.at))}</div>
        <strong>${esc(r.title)}</strong><div class="tlBody">${esc(r.body)}</div>`
      $('#tlNodes').innerHTML=active.map(n=>{
        const parents=(incoming.get(n.id)||[]).map(e=>members.get(key(nodes.get(e.a)))+' → '+(kind[e.kind]||'关联')+(e.at==null?'（时间未知）':''))
        return `<button data-node="${seen.get(n.id)}" aria-current="${r.id===n.id}"><i class="tlDot" style="background:${esc(nodeColor(n))}"></i>${removed.has(n.id)?'〔移除〕':affected.has(n.id)?'〔受影响〕':''}<b>${esc(members.get(key(n)))}</b> · ${esc(n.statusLabel)} · ${esc(n.actionTitle)}${parents.length?'<br><span class="tlNote">'+esc(parents.join(' / '))+'</span>':''}</button>`
      }).join('')||'此时尚无成员快照'
      if($('#tlHistory').open)$('#tlList').innerHTML=events.map((e,i)=>`<button data-step="${i}" aria-current="${i===index}">${esc(stamp(e.at))} · ${esc(e.label)} · ${esc(e.title)}</button>`).join('')
    }
    function go(i){index=Math.max(0,Math.min(events.length-1,i));selected=null;paint();main.scrollTop=0}
    function seek(i){pause();go(i)}
    range.oninput=()=>seek(Number(range.value))
    $('#tlNext').onclick=()=>seek(index+1);$('#tlPrev').onclick=()=>seek(index-1)
    $('#tlPlay').onclick=()=>{
      if(events.length<2)return
      if(timer)return pause()
      if(index===events.length-1)go(0)
      $('#tlPlay').textContent='暂停'
      timer=setInterval(()=>{go(index+1);if(index===events.length-1)pause()},1100)
    }
    sel.onchange=()=>{pause();paint()}
    $('#tlReset').onclick=()=>{sel.value='';sel.onchange()}
    $('#tlNodes').onclick=e=>{const b=e.target.closest('button');if(b){pause();selected=Number(b.dataset.node);paint();main.scrollTop=0}}
    $('#tlList').onclick=e=>{const b=e.target.closest('button');if(b)seek(Number(b.dataset.step))}
    $('#tlHistory').ontoggle=()=>{if(d.open){pause();paint()}}
    const keydown=e=>{if(d.open&&(sample||!document.getElementById('timeLensDemo'))&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();d.close()}}
    const visibility=()=>{if(document.hidden)pause()}
    if(!sample)$('#tlDemo').onclick=()=>{pause();openTimeLens(true)}
    $('#tlExit').onclick=()=>d.close()
    d.onclose=()=>{
      pause();window.removeEventListener('keydown',keydown,true);document.removeEventListener('visibilitychange',visibility)
      d.remove()
      if(sample)return
      if(state.view==='flow'&&currentGraph().scope===g.scope){
        if(scroll?.isConnected)scroll.scrollTop=top
        ;(document.getElementById('flowFilterKey')||document.getElementById('timeLensBtn'))?.focus({preventScroll:true})
      }
    }
    window.addEventListener('keydown',keydown,true);document.addEventListener('visibilitychange',visibility)
    d.addEventListener('keydown',e=>e.stopPropagation())
    document.body.append(d);paint();d.showModal()
    if(motionOK()&&state.motion!=='off')d.animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:190,easing:'ease-out'})
  }
  function renderFlowSubbar(g) {
    const sub = document.getElementById('flowSubbar');
    if (!sub) return;
    const tasks = flowChoices(g);
    const seenModels = new Map();
    for (const n of g.nodes) if (!seenModels.has(n.host)) seenModels.set(n.host, n);
    const counts = {
      all: g.nodes.length,
      done: g.nodes.filter((n) => isDoneStatus(n.status)).length,
      running: g.nodes.filter((n) => isRunningStatus(n.status)).length,
      attention: g.nodes.filter((n) => n.status === 'blocked' || n.status === 'waiting').length,
    };
    const r = state.routing;
    const routeText = r?.recommended
      ? `自动主力：${r.recommendedName}${r.recommendedRemaining !== null ? ` · 余 ${r.recommendedRemaining}%` : ''}${r.recommendedSpeed ? ` · ${r.recommendedSpeed} tok/s` : ''}`
      : '自动路由就绪';

    const previous = sub.contains(document.activeElement)?document.activeElement:null;
    if(previous?.tagName==='SELECT' && !state.replaying){
      previous.onblur=()=>queueMicrotask(()=>{
        if(state.view==='flow' && previous.isConnected)renderFlowSubbar(currentGraph());
      });
      return;
    }
    const markup=`<div class="map-tools">
       <select id="flowScopeSel" aria-label="选择思维链来源">
         <option value="live">全局任务</option>
         ${tasks.map(t=>`<option value="${esc(t.id)}">${esc(t.title||t.id)}</option>`).join('')}
       </select>
       <div class="layout-switch">
         ${[['vertical','精读流'],['canvas','全景画布'],['orbit','星轨']].map(([k,l])=>`<button type="button" id="layout-${k}" class="ls-btn${state.flowLayout===k?' is-active':''}" data-layout="${k}" aria-pressed="${state.flowLayout===k}">${l}</button>`).join('')}
       </div>
       <button type="button" class="work-btn is-primary" id="openDispatchBtn" title="${esc(routeText)}">+ 派单</button>
       <button type="button" id="replayFlowBtn">${movie?'结束':state.replaying?'暂停':'回放'}</button>
      </div>
      <div class="map-filters">
       <select id="mapStatus" aria-label="按状态筛选">
         ${[['all','全部'],['running','执行中'],['attention','待核'],['done','已结束']].map(([k,l])=>`<option value="${k}">${l} ${counts[k]}</option>`).join('')}
       </select>
       <select id="mapModel" aria-label="按平台筛选">
         <option value="">全部平台</option>
         ${[...seenModels].map(([k,n])=>`<option value="${esc(k)}">${esc(k||n.shortModel)}</option>`).join('')}
       </select>
       <select id="mapStage" aria-label="定位阶段"><option value="">定位阶段</option>
         ${g.stages.map(s=>`<option value="${esc(s.id)}">${esc([s.shortLabel||s.label,s.topologyBadge].filter(Boolean).join(' · '))}</option>`).join('')}
       </select>
       <button type="button" class="ls-btn" style="flex:none" id="timeLensBtn" ${state.replaying||movie?"disabled":""}>时间回溯</button>
       <span class="route-chip"><i></i>${esc(routeText)}</span>
       <span class="map-total num" title="${esc(routeText)}">${fmtCompact(g.totalTokens)} tok${g.peakSpeed>0?`<span> · 峰值 ${g.peakSpeed} tok/s</span>`:''}</span>
      </div>`;
    if(sub.__markup===markup&&messageFocus?.graph===g&&sub.querySelector("#flowScopeSel")?.value==="focused")return;
    if(messageFocus?.graph!==g && sub.__markup===markup && sub.querySelector('#mapStatus')?.value===state.statusFilter && sub.querySelector('#mapModel')?.value===(state.filterModelKey||'') && sub.querySelector('#flowScopeSel')?.value===state.scope)return;
    sub.__markup=markup;
    sub.innerHTML=markup;
    if(messageFocus?.graph===g){
      const sel=sub.querySelector('#flowScopeSel')
      sel.add(new Option('群消息 · '+g.title,'focused'));sel.value='focused'
      sub.querySelector('#openDispatchBtn').hidden=true
      sub.querySelector('.map-total').textContent=g.nodes.length+' 条相邻记录'
    }else sub.querySelector('#flowScopeSel').value=state.scope;
    const status=sub.querySelector('#mapStatus'), model=sub.querySelector('#mapModel');
    status.value=state.statusFilter;model.value=state.filterModelKey||'';
    if(model.selectedIndex<0){model.value='';state.filterModelKey=null}
    status.onchange=()=>{state.statusFilter=status.value;renderFlow()};
    model.onchange=()=>{state.filterModelKey=model.value||null;renderFlow()};
    sub.querySelector('#mapStage').onchange=e=>{
      const sid=e.target.value;e.target.value='';
      if(!sid)return;
      if(state.flowLayout!=='vertical')focusCanvasStage(sid);
      else [...document.querySelectorAll('.vf-stage-block')].find(el=>el.dataset.stageId===sid)?.scrollIntoView({behavior:effectivePower()==='ac'?'smooth':'instant',block:'start'});
    };
    if(previous?.id)sub.querySelector('#'+previous.id)?.focus({preventScroll:true});

    sub.querySelector('#flowScopeSel')?.addEventListener('change', (e) => {
      pauseReplay();
      state.scopeRev=0;
      state.scopeChosen = true;
      state.selectedSession = '';
      if(e.target.value==='focused')return
      messageFocus=null;state.scope = e.target.value;
      mountGoals();
      state.filterModelKey=null;state.statusFilter="all";
      state.activeGraph=null;state._didFitCanvas=false;
      state.selectedId = null;
      document.getElementById('inspector').hidden = true;
      transport.send({ type: 'setScope', scope: state.scope });
    });
    sub.querySelector('#openDispatchBtn')?.addEventListener('click', (e) => {
      openDispatchDraft(dispatchTaskContext(), null, e.currentTarget);
    });
    sub.querySelectorAll('[data-layout]').forEach((b) => b.addEventListener('click', () => {
      switchMap(b.dataset.layout);
      state.userPinnedLayout = true;
      document.body.dataset.flowLayout = state.flowLayout;
      renderFlow();
    }));
    sub.querySelector('#timeLensBtn').onclick=openTimeLens;
    sub.querySelector('#replayFlowBtn')?.addEventListener('click', () => startFlowReplay());
  }

  function renderNow(g){
    const line=document.getElementById('nowLine');
    const running=g.nodes.filter(n=>n.status==='running').sort((a,b)=>Number(b.id==='alma:'+state.data?.focusedId)-Number(a.id==='alma:'+state.data?.focusedId)||b.tsMs-a.tsMs);
    const n=running[0];
    line.hidden=!n || state.replaying;
    if(line.hidden)return;
    const latest=state.data?.activity?.find(e=>'alma:'+e.threadId===n.id);
    const text=latest?.title || n.actionTitle;
    const focused=line.contains(document.activeElement);
    const sig=[n.id,briefIdentity(n),text,running.length,latest?.id].join('|');
    if(line.dataset.signature===sig)return;
    line.dataset.signature=sig;
    line.innerHTML=`<button type="button" class="now-focus" aria-label="定位当前工作节点">
      <img class="${n.monoIcon?'mono-icon':''}" alt="" src="${esc(avatarSrc(n.avatarKey))}">
      <strong>${esc(briefIdentity(n))}</strong><span class="now-title">${esc(brief(text))}</span>
      <span class="now-jump">${running.length>1?running.length+' 路 · ':''}定位 ↓</span></button>`;
    if(focused)line.firstElementChild.focus({preventScroll:true});
    line.firstElementChild.onclick=()=>{
      state.filterModelKey=null;state.statusFilter='all';state.selectedId=n.id;renderFlow();
      if(state.flowLayout==='vertical')document.querySelector('.vnode[data-id="'+CSS.escape(n.id)+'"]')?.scrollIntoView({block:'center',behavior:effectivePower()==='ac'?'smooth':'instant'});
      else focusCanvasStage(n.stage,n.id);
    };
  }

  // Snapshot the actual dependencies. A reply back to an ancestor is a return path.
  let projection=null
  function causalOrder(graph){
    const nodes=[...graph.nodes].sort((a,b)=>a.order-b.order)
    const included=new Set(nodes.map(n=>n.id))
    const deps=new Map(nodes.map(n=>[n.id,new Set((n.parentIds||[]).filter(id=>included.has(id)))]))
    const seq=[],seen=new Set()
    for(;;){
      const n=nodes.find(n=>!seen.has(n.id)&&[...deps.get(n.id)].every(id=>seen.has(id)))
      if(!n)break
      seq.push(n);seen.add(n.id)
    }
    return seq
  }
  function projectedGraph(){
    if(!projection||!state.replaying)return currentGraph()
    const ids=new Set(projection.seq.slice(0,state.replayStep).map(n=>n.id))
    const g=projection.graph,nodes=projection.seq.filter(n=>ids.has(n.id))
    const stages=new Set(nodes.map(n=>n.stage))
    return {...g,nodes,edges:g.edges.filter(e=>ids.has(e.from)&&ids.has(e.to)),stages:g.stages.filter(s=>stages.has(s.id)),totalTokens:nodes.reduce((t,n)=>t+(n.tokens?.total||0),0)}
  }
  let previousScope='',previousIds=new Set(),previousState=new Map()
  // Bind every first appearance to the real incoming path in this layout.
  let revealKey='',shownNodes=new Map(),shownLinks=new Map()
  function resetRoutes(){
    cancelAnimationFrame(followFrame)
    revealKey='';shownNodes.clear();shownLinks.clear()
    for(const el of document.querySelectorAll('#nodeLayer .branch, #edgeLayer .thread-line')){
      el.__entrance?.cancel();el.__entrance=null
      el.removeAttribute('data-arriving')
      if(el.matches('path')){el.parentNode.removeAttribute('data-tracing');el.style.removeProperty('marker-end')}
    }
  }
  function lightLivePath(path,anim,length){
    const points=decorateRoute(path.parentNode,path)
    let raf=0
    function follow(){
      const fraction=anim.effect.getComputedTiming().progress
      if(!path.isConnected||path.__entrance!==anim||!motionOK()||anim.playState==='idle'){
        points.forEach(p=>p.remove());return
      }
      if(anim.playState==='finished'){
        const now=performance.now()
        const u=Math.min(1,(now-(points.arrived??=now))/330)
        if(u===1){points.forEach(p=>p.remove());return}
        routeEffect(path,length,1,points,state.scale,u)
      }else routeEffect(path,length,fraction||0,points,state.scale)
      raf=requestAnimationFrame(follow)
    }
    follow()
  }
  function followGrowth(){
    if(!cinematic()||movie||state.manualCanvas||state.replaying||!motionOK()||!shownNodes.size||!atlas?.pos.size)return
    const single=[...atlas.pos.keys()].some(k=>!shownNodes.has(k))
    if(!single)return
    const vp=cineId('canvasViewport'),end=filmFit(atlas,vp.clientWidth,vp.clientHeight)
    const begin=performance.now(),first={scale:state.scale,tx:state.tx,ty:state.ty}
    cancelAnimationFrame(followFrame)
    function move(t){
      if(!cinematic()||movie||state.manualCanvas||!motionOK())return
      const u=cineEase((t-begin)/740)
      for(const k of ['tx','ty','scale'])state[k]=first[k]+(end[k]-first[k])*u
      applyCanvasTransform(false)
      if(u<1)followFrame=requestAnimationFrame(move)
    }
    followFrame=requestAnimationFrame(move)
  }

  function revealRoutes(){
    if(!atlas||state.view!=='flow'||state.flowLayout==='vertical')return
    const key=JSON.stringify([state.scope,state.flowLayout,messageFocus?.id])
    const enabled=document.body.classList.contains('st2')&&effectivePower()==='ac'&&!document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches
    if(key!==revealKey||!enabled){resetRoutes();revealKey=key}
    const now=performance.now()
    const cards=new Map(Array.from(document.querySelectorAll('#nodeLayer .branch'),el=>[el.dataset.id,el]))
    const links=Array.from(document.querySelectorAll('#edgeLayer .route'),g=>({from:g.dataset.from,to:g.dataset.to,path:g.querySelector('.thread-line')}))
    const arrivals=new Map(),routes=new Map()
    const parents=new Map([...cards.keys()].map(id=>[id,[]]))
    for(const link of links)if(parents.has(link.to)&&cards.has(link.from))parents.get(link.to).push(link)
    const graph={nodes:[...atlas.pos.values()].map(p=>p.n),edges:atlas.edges}
    const order=causalOrder(graph).map(n=>n.id)
    const rank=new Map(order.map((id,i)=>[id,i]))
    for(const id of cards.keys())if(!rank.has(id)){rank.set(id,order.length);order.push(id)}
    const depth=new Map()
    let max=0
    for(const id of order){
      let level=0
      for(const link of parents.get(id)||[])if(depth.has(link.from))level=Math.max(level,depth.get(link.from)+1)
      max=Math.max(max,level);depth.set(id,level)
    }
    const step=state.replaying?290:Math.min(270,1450/Math.max(1,max)),lead=Math.min(75,step*.26)
    for(const id of order){
      if(!cards.has(id))continue
      const prev=shownNodes.get(id)
      let begin=now
      for(const e of parents.get(id)){
        if(!arrivals.has(e.from))continue
        begin=Math.max(begin,Math.max(now,arrivals.get(e.from)+lead)+step-lead)
      }
      arrivals.set(id,enabled?(prev??begin):0)
    }
    for(const [id,el] of cards){
      const begin=arrivals.get(id)??0
      if(!enabled||begin+155<=now||el.__entrance?.playState==='running')continue
      for(const a of el.getAnimations())if(a.id==='reposition'){a.cancel();delete el.dataset.moving}
      const delay=begin-now
      if(delay>0)el.dataset.arriving='1'
      const anim=el.__entrance=el.animate([{opacity:0,transform:'translateY(2px) scale(.986)'},{opacity:1,transform:'none'}],{id:'incoming-card',duration:155,delay,fill:'backwards',easing:'ease-out'})
      anim.onfinish=anim.oncancel=()=>{if(el.__entrance===anim)delete el.dataset.arriving}
    }
    for(const e of links){
      const {from,to,path}=e
      const k=JSON.stringify([from,to])
      const old=shownLinks.get(k)
      const forward=rank.get(from)<rank.get(to)
      const end=old?.end??(forward?(arrivals.get(to)||0):Math.max(arrivals.get(from)||0,arrivals.get(to)||0)+lead+step)
      const start=old?.start??Math.max(end-step+lead,(arrivals.get(from)||0)+lead)
      routes.set(k,{start,end})
      if(!enabled||!path||end<=now||path.__entrance?.playState==='running')continue
      const length=path.getTotalLength()
      if(!length)continue
      path.parentNode.dataset.tracing='1';path.style.markerEnd='none'
      const duration=Math.max(1,end-start)
      const anim=path.__entrance=path.animate([{strokeDasharray:length+' '+length,strokeDashoffset:length,opacity:0},{strokeDasharray:length+' '+length,strokeDashoffset:length*.99,opacity:1,offset:.035},{strokeDasharray:length+' '+length,strokeDashoffset:0,opacity:1}],{id:'dispatch-line',delay:start-now,duration,fill:'backwards',easing:'ease-out'})
      lightLivePath(path,anim,length)
      anim.onfinish=anim.oncancel=()=>{if(path.__entrance===anim){path.parentNode?.removeAttribute('data-tracing');path.style.removeProperty('marker-end')}}
    }
    followGrowth();shownNodes=arrivals;shownLinks=routes
  }

  function arrive(graph){
    const scope=state.scope+'|'+state.flowLayout+'|'+Number(state.replaying)
    const active=document.body.classList.contains('st2')&&document.body.dataset.power==='ac'&&!document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches
    const old=previousIds,changes=previousState,same=scope===previousScope
    previousScope=scope;previousIds=new Set(graph.nodes.map(n=>n.id));previousState=new Map(graph.nodes.map(n=>[n.id,n.status]))
    if(!active||!same)return
    const fresh=graph.nodes.filter(n=>!old.has(n.id))
    if(fresh.length>15||(!fresh.length&&!graph.nodes.some(n=>changes.get(n.id)!==n.status)))return
    const vertical=state.flowLayout==='vertical'
    const layer=document.getElementById(vertical?'vflowContent':'nodeLayer')
    const nodes=new Map([...layer.querySelectorAll(vertical?'.vnode':'.branch')].map(n=>[n.dataset.id,n]))
    const at=new Map(),changed=new Set(fresh.map(n=>n.id))
    for(const n of (fresh.length?causalOrder(graph):graph.nodes)){
      const el=nodes.get(n.id)
      if(!el)continue
      const incoming=changed.has(n.id)?graph.edges.filter(e=>e.to===n.id&&nodes.has(e.from)):[]
      const isNew=changed.has(n.id)
      const face=el.querySelector('img')
      if(isNew&&vertical){
        const delay=incoming.length?Math.max(...incoming.map(e=>at.get(e.from)||0))+315:0
        at.set(n.id,delay+175)
        el.animate([{opacity:0},{opacity:1}],{duration:180,delay,fill:'backwards',easing:'ease-out'})
      }
      if(face&&(isNew||changes.get(n.id)!==n.status)){
        const key=String(n.modelName||n.host).toLowerCase()
        const pose=/carbon/.test(key)?'scale(.89)':/gemini|neon/.test(key)?'rotate(15deg) scale(1.13)':/claude|sonnet/.test(key)?'rotate(-9deg) translateY(-3px)':/deepseek/.test(key)?'translateX(4px) rotate(-6deg)':/carbon/.test(key)?'scale(.89)':'translateY(-4px) scale(1.06)'
        face.animate([{transform:'none'},{transform:pose,offset:.41},{transform:'none'}],{duration:340,delay:Math.max(0,(at.get(n.id)||175)-175),easing:'ease-out'})
      }
    }
    function lines(){
      for(const group of document.querySelectorAll(vertical?'#vflowEdgeLayer .edge-group':'#edgeLayer .route')){
        const {from,to}=group.dataset
        if(!changed.has(to)&&!changed.has(from))continue
        const path=group.querySelector('.edge-base,.thread-line')
        if(!path)continue
        const len=path.getTotalLength()
        if(!len)continue
        const delay=at.get(from)||0
        const arrow=path.style.markerEnd
        path.style.markerEnd='none'
        const fx=path.animate([{strokeDasharray:len+' '+len,strokeDashoffset:len},{strokeDasharray:len+' '+len,strokeDashoffset:0}],{delay,duration:300,fill:'backwards',easing:'cubic-bezier(.27,.04,.4,1)'})
        for(const x of group.querySelectorAll('.edge-ribbon,.flow-orb'))x.animate([{opacity:0},{opacity:0}],{duration:delay+300})
        fx.onfinish=fx.oncancel=()=>path.style.markerEnd=arrow
      }
    }
    if(vertical)requestAnimationFrame(()=>{if(state.flowLayout==='vertical'){renderVerticalEdges();lines()}})
  }

  // HUD cinematic presentation. The existing graph, inspector, paths and controls stay authoritative.
  let filmMode=safeGet('hud-cinema-1','flat')==='depth',movie=null,filmScope='',savedFlat=null,followFrame=0
  const cineId=id=>document.getElementById(id)
  const cineClamp=x=>Math.min(1,Math.max(0,x))
  const cineEase=t=>{t=cineClamp(t);return t*t*(3-2*t)}
  const cinematic=()=>filmMode&&state.flowLayout!=='vertical'&&state.view==='flow'
  const motionOK=()=>effectivePower()==='ac'&&!document.hidden&&!reducedMQ?.matches
  const cineKey=()=>JSON.stringify([state.scope,state.flowLayout,messageFocus?.id])
  function filmUI(){
    const panel=cineId('pane-flow')
    panel.classList.toggle('depth-view',cinematic())
    for(const b of panel.querySelectorAll('[data-lens]'))b.setAttribute('aria-pressed',String((b.dataset.lens==='depth')===filmMode))
  }
  function mountCamera(){
    const bar=document.querySelector('.canvas-toolbar')
    const box=document.createElement('div')
    box.className='cine-lens';box.setAttribute('role','group');box.setAttribute('aria-label','画布效果')
    box.innerHTML='<button data-lens="flat" type="button">原版</button><button data-lens="depth" type="button" title="3D 运镜 · 从发起人展开">3D</button>'
    bar.prepend(box)
    box.onclick=e=>{
      const b=e.target.closest('[data-lens]');if(!b)return
      const next=b.dataset.lens==='depth'
      if(next===filmMode){if(next&&!movie)startFlowReplay();return}
      if(next)savedFlat={scope:cineKey(),tx:state.tx,ty:state.ty,scale:state.scale,manualCanvas:state.manualCanvas,_didFitCanvas:state._didFitCanvas,foldDone:state.foldDone}
      pauseReplay();resetRoutes();filmMode=next;filmScope=''
      safeSet('hud-cinema-1',next?'depth':'flat');filmUI()
      if(!next){
        if(savedFlat?.scope===cineKey()){
          const {scope,...position}=savedFlat;Object.assign(state,position)
        }else{state.manualCanvas=false;state._didFitCanvas=false}
        savedFlat=null;renderFlow();applyCanvasTransform(false)
      }else renderFlow()
    }
    const cancelForInput=()=>{
      if(!movie)return
      finishCinema(false)
      renderFlow()
    }
    const viewport=cineId('canvasViewport')
    viewport.addEventListener('wheel',cancelForInput,{capture:true,passive:true})
    viewport.addEventListener('pointerdown',cancelForInput,true)
    viewport.addEventListener('keydown',cancelForInput,true)
    bar.addEventListener('click',e=>{if(!e.target.closest('[data-lens]'))cancelForInput()},true)
    cineId('flowSubbar').addEventListener('change',cancelForInput,true)
    document.addEventListener('visibilitychange',()=>{if(movie&&document.hidden)holdCinema(true)})
    reducedMQ?.addEventListener?.('change',()=>{if(movie&&reducedMQ.matches){finishCinema(true);renderFlow()}})
    filmUI()
  }
  // Model signatures belong to the participant. The graph owns direction.
  function routeVoice(n){
    const name=[n.modelName,n.modelKey,n.host].join(' ').toLowerCase()
    const rows=[
      [/carbon/,'prism','#7751a7','#cdaaff'],
      [/neon|gemini/,'star','#305dc8','#93b2ff'],
      [/claude|sonnet|opus|fable/,'ribbon','#ab5140','#f39c80'],
      [/deepseek|dsh/,'echo','#2259ce','#90b6ff'],
      [/豆特|\bdot\b/,'halo','#a56c18','#ffd277'],
      [/grok|cursor/,'spark','#a24a76','#ffa5ce'],
      [/codex|gpt|astra/,'beam','#087967','#69dabe']]
    const row=rows.find(r=>r[0].test(name))
    if(!row)return {kind:'plain',color:mapTint(n)}
    const tint=n.roleTag==='群消息'?row[isDark()?3:2]:mapTint(n)
    // Separate the blue family in the map while keeping chat avatars unchanged.
    const alt={star:['#087a97','#6ce6f2'],prism:rows[0].slice(2),halo:rows[4].slice(2),spark:rows[5].slice(2)}
    return {kind:row[1],color:alt[row[1]]?.[+!!isDark()]||tint||row[isDark()?3:2]}
  }
  function decorateRoute(g,p){
    const color=p.getAttribute('stroke'),kind=g.dataset.voice
    const head=svgEl('g',{'pointer-events':'none',display:'none','aria-hidden':'true'})
    const trail=svgEl('g',{fill:'none',stroke:color,'stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round'})
    const shapes={beam:'M-9 0H-22M-26 0H-29',star:'M-12 -6Q-12 0 -6 0Q-12 0 -12 6Q-12 0 -18 0Q-12 0 -12 -6Z',prism:'M-10 -5L-5 0L-10 5M-16 -4L-12 0L-16 4',ribbon:'M-5 0Q-10 -7 -15 0T-25 0',echo:'M-10 -5Q-5 0 -10 5M-16 -7Q-9 0 -16 7',halo:'M-7 0a5 5 0 1 0 -10 0a5 5 0 1 0 10 0',spark:'M-7 -3H-15M-10 3H-21',plain:'M-7 0H-12'}
    trail.append(svgEl('path',{d:shapes[kind]||shapes.plain}))
    head.append(svgEl('circle',{r:9,fill:color,opacity:.15}),trail,svgEl('path',{d:'M1 0L-9 -5L-6 0L-9 5Z',fill:color}))
    const group=()=>svgEl('g',{'pointer-events':'none','aria-hidden':'true',fill:'none',stroke:color,'stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round',style:'display:none'})
    const wake=group(),landing=group()
    wake.append(svgEl('path'),svgEl('path',{opacity:.62}))
    landing.append(svgEl('path'),svgEl('circle',{r:0}))
    g.append(wake,head,landing);return [head,wake,landing]
  }
  function traceArrow(path,len,f,lights,zoom){
    const h=lights[0],k=path.parentNode.dataset.voice
    if(!(f>0&&f<1)){h.setAttribute('display','none');return}
    h.removeAttribute('display')
    const s=len*f,a=path.getPointAtLength(s),b=path.getPointAtLength(Math.max(0,s-1.5))
    const angle=Math.atan2(a.y-b.y,a.x-b.x)*180/Math.PI
    const wave=Math.sin(f*Math.PI*2),pulse=Math.sin(f*Math.PI)
    h.setAttribute('transform','translate('+a.x+' '+a.y+') rotate('+angle+') scale('+Math.min(3.6,1.32/zoom,s/10)+')')
    const motion={beam:'scale('+(1+.42*pulse)+' 1)',star:'rotate('+(f*180)+' -12 0)',prism:'translate('+(-4*wave)+' 0)',ribbon:'scale(1 '+wave+')',echo:'scale('+(1+.27*wave)+' '+(1-.35*wave)+')',halo:'translate(-12 0) scale('+(.6+pulse)+') translate(12 0)',spark:'skewX('+(wave*46)+')'}
    h.children[1].setAttribute('transform',motion[k]||'scale(1)')
  }
  // One local phase drives the tip, its wake and the landing. No global clock.
  function routeEffect(path,len,f,lights,zoom,arrival=0){
    const [head,wake,landing]=lights,k=path.parentNode.dataset.voice
    const unit=Math.min(3.5,1/Math.max(.02,zoom)),pi=Math.PI
    const moving=f>0&&f<1
    wake.style.display=moving?'':'none'
    landing.style.display=f===1&&arrival<1?'':'none'
    traceArrow(path,len,f,lights,zoom)
    if(moving){
      const s=len*f,span=Math.min(s,unit*72),phase=2*pi*f
      const pts=[]
      for(let i=0;i<=20;i++)pts.push(path.getPointAtLength(s-span*i/20))
      let left='',right=''
      for(let i=0;i<=20;i++){
        const q=i/20,p=pts[i],a=pts[Math.max(0,i-1)],b=pts[Math.min(20,i+1)]
        const dx=b.x-a.x,dy=b.y-a.y,h=Math.hypot(dx,dy)||1
        const v=pi*q,w=unit*Math.sin(v)*(1-.4*q)
        let off=0,split=0
        switch(k){
          case 'beam':split=4*(1-f)*w;break
          case 'star':split=8*w*Math.sin(2*v+phase);break
          case 'prism':split=9*w*(1-2*Math.abs((q*3+f)%1-.5));break
          case 'ribbon':off=8*w*Math.sin(3*v-phase);split=2*w;break
          case 'echo':split=6*w*Math.cos(4*v-2*phase);break
          case 'halo':off=5*w*Math.sin(v+phase);split=6*w;break
          case 'spark':off=6*w*Math.sign(Math.cos(4*v+phase));break
        }
        const at=d=>(i?'L':'M')+(p.x-dy*d/h).toFixed(2)+' '+(p.y+dx*d/h).toFixed(2)
        left+=at(off+split);right+=at(off-split)
      }
      wake.firstChild.setAttribute('d',left);wake.lastChild.setAttribute('d',right)
      wake.setAttribute('stroke-width',1.85*unit)
      wake.setAttribute('opacity',Math.min(1,4*f,6*(1-f)))
      wake.setAttribute('stroke-dasharray',k==='echo'?3*unit+' '+5*unit:'none')
    }else if(f===1&&arrival<1){
      const p=path.getPointAtLength(len),r=1-(1-arrival)**3
      landing.setAttribute('transform','translate('+p.x+' '+p.y+') scale('+unit+')')
      landing.setAttribute('opacity',(1-arrival)**2)
      const petals={star:4,prism:3,ribbon:2,halo:1,spark:5}[k]||0
      let d=''
      for(let i=0;i<=64;i++){
        const t=i*pi/32,R=(4+15*r)*(1+(petals?.28*Math.cos(petals*t+pi*r):0))
        d+=(i?'L':'M')+(R*Math.cos(t)).toFixed(2)+' '+(R*Math.sin(t)).toFixed(2)
      }
      landing.firstChild.setAttribute('d',d)
      landing.lastChild.setAttribute('r',k==='echo'?3+9*r:3*(1-r))
    }
  }
  // Use the same dependency order to place and reveal nodes. The viewport is
  // a camera, so a narrow host need not force the graph into two columns.
  function filmOrder(g){
    const order=causalOrder(g)
    const joined=new Set(g.edges.flatMap(e=>[e.from,e.to]))
    return [...order.filter(n=>joined.has(n.id)),...order.filter(n=>!joined.has(n.id))]
  }
  function compactAtlas(g,base,vp){
    const list=filmOrder(g).filter(n=>base.pos.has(n.id))
    if(!list.length||list.length!==base.pos.size)return base
    const orbit=state.flowLayout==='orbit',pos=new Map(),rings=[]
    const w=orbit?178:208,h=orbit?90:78,gap=24
    const count=list.length
    const cols=Math.max(1,Math.ceil(Math.sqrt(count*(h+gap)/(w+gap)*Math.max(.65,vp.clientWidth/Math.max(1,vp.clientHeight)))))
    const rows=Math.ceil(count/cols)
    const width=cols*(w+gap)+gap,height=rows*(h+gap)+gap
    const cells=[]
    let radius=0
    if(orbit){
      cells.push([0,0])
      while(cells.length<count){
        radius+=230
        const size=Math.min(Math.floor(2*Math.PI*radius/238),count-cells.length)
        rings.push({radius,ids:list.slice(cells.length,cells.length+size).map(n=>n.id)})
        for(let i=0;i<size;i++){
          const a=2*Math.PI*i/size-Math.PI/2+rings.length*.085
          cells.push([radius*Math.cos(a),radius*Math.sin(a)])
        }
      }
    }else{
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)cells.push([(i-(cols-1)/2)*(w+gap),(j-(rows-1)/2)*(h+gap)])
      cells.sort((a,b)=>Math.hypot(a[0],a[1])-Math.hypot(b[0],b[1])||a[1]-b[1]||a[0]-b[0])
    }
    const cx=orbit?radius+w/2+24:width/2,cy=orbit?radius+h/2+24:height/2
    list.forEach((n,i)=>{
      const [x,y]=cells[i]
      pos.set(n.id,{n,x:x+cx-w/2,y:y+cy-h/2,w,h,root:base.pos.get(n.id).root})
    })
    return {...base,pos,width:cx*2,height:cy*2,cx,cy,W:w,gap,cols,rings:orbit?rings:undefined}
  }

  function filmFit(a,w,h){
    const scale=Math.max(.025,Math.min((w-24)/a.width,(h-20)/a.height,1.12))
    return {scale,tx:(w-a.width*scale)/2,ty:(h-a.height*scale)/2}
  }
  function holdCinema(stop){
    const m=movie;if(!m)return
    m.paused=stop
    const toggle=document.querySelector('.studio-play');if(toggle)toggle.textContent=stop?'继续':'暂停'
    cancelAnimationFrame(m.raf)
    if(!stop){m.last=performance.now();m.raf=requestAnimationFrame(m.run)}
  }
  function finishCinema(fit){
    const m=movie;if(!m)return
    movie=null;cancelAnimationFrame(m.raf)
    for(const x of m.nodes){
      x.el.style.removeProperty('visibility');x.el.style.removeProperty('opacity');x.el.style.removeProperty('transform');x.el.inert=false
    }
    for(const l of m.links){
      l.g.removeAttribute('data-tracing');l.g.style.removeProperty('visibility');l.g.style.removeProperty('opacity')
      for(const k of ['stroke-dasharray','stroke-dashoffset','marker-end'])l.path.style.removeProperty(k)
      l.lights.forEach(x=>x.remove())
    }
    for(const x of m.rings)x.style.removeProperty('opacity')
    m.world.classList.remove('cine-running')
    state.replaying=false;state.replayTimer=null;projection=null;cineId('replayHud').hidden=true
    const camera=fit?filmFit(m.atlas,m.vp.clientWidth,m.vp.clientHeight):m.camera
    if(camera)Object.assign(state,camera,{_didFitCanvas:true,manualCanvas:!fit})
    applyCanvasTransform(false)
    const el=cineId('replayFlowBtn');if(el)el.textContent='回放'
    const t=document.querySelector('.studio-play');if(t)t.textContent='暂停'
    shownNodes=new Map([...m.atlas.pos.keys()].map(id=>[id,0]))
    shownLinks=new Map(m.links.map(l=>[JSON.stringify([l.g.dataset.from,l.g.dataset.to]),{start:0,end:0}]))
    revealKey=JSON.stringify([state.scope,state.flowLayout,messageFocus?.id])
  }
  function playCinema(g){
    if(movie||!cinematic()||!g.nodes.length)return
    filmScope=cineKey()
    // Keep independent history after the connected dispatch, never attach synthetic edges.
    const seq=filmOrder(g)
    if(seq.length!==g.nodes.length||!motionOK()){
      if(!motionOK()&&seq.length===g.nodes.length){state.manualCanvas=false;state._didFitCanvas=false;return false}
      const b=cineId('replayFlowBtn');if(b)b.textContent='等待上游记录'
      return false
    }
    const vp=cineId('canvasViewport'),world=cineId('canvasWorld')
    if(!cineId('inspector').hidden){cineId('inspector').hidden=true;state.selectedId=null}
    studio?.clear()
    if(!vp.clientWidth||!vp.clientHeight)return false
    cancelAnimationFrame(followFrame)
    const orbit=state.flowLayout==='orbit'
    resetRoutes()
    state.foldDone=false;state.manualCanvas=false;state._didFitCanvas=true
    state.replaying=true;state.replayStep=Math.max(seq.length,...seq.map(n=>n.order||0))
    cineId('replayHud').hidden=false;studio?.start()
    const m=movie={world,vp,orbit,seq,scope:filmScope,paused:false,nodes:[],links:[],rings:[],raf:0,current:-1,elapsed:0,building:true}
    renderFlowSubbar(g);renderNow(g);renderCanvasFlow(g)
    m.building=false;m.atlas=atlas
    const map=new Map([...world.querySelectorAll('.branch')].map(el=>[el.dataset.id,el]))
    const item=new Map()
    const spacing=Math.max(55,Math.min(295,9400/Math.max(1,seq.length-1)))
    let when=0
    const deps=new Map(seq.map(n=>[n.id,new Set(n.parentIds||[])]))
    seq.forEach((n,i)=>{
      const el=map.get(n.id),pos=atlas.pos.get(n.id);if(!el||!pos)return
      for(const a of el.getAnimations())if(a.id==='reposition'||a.id==='incoming-card')a.cancel()
      if(i)when+=i===1?960:i<5?Math.max(spacing,440):spacing
      for(const id of deps.get(n.id)){const par=item.get(id);if(par)when=Math.max(when,par.time+482)}
      const v={n,el,pos,time:when,index:i,x:pos.x+pos.w/2,y:pos.y+pos.h/2}
      item.set(n.id,v);m.nodes.push(v)
    })
    for(const group of world.querySelectorAll('.route')){
      const from=item.get(group.dataset.from),to=item.get(group.dataset.to)
      if(!from||!to)continue
      const path=group.querySelector('.thread-line'),len=path?.getTotalLength();if(!len)continue
      const end=from.time<to.time?to.time:from.time+500
      m.links.push({g:group,path,len,from,to,start:Math.max(from.time+88,end-470),end,lights:decorateRoute(group,path)})
    }
    m.rings=[...world.querySelectorAll('.hq-ring')]
    m.total=Math.max(when,...m.links.map(l=>l.end))+1250
    const slider=document.querySelector('.studio-scrub'),toggle=document.querySelector('.studio-play')
    slider.max=String(seq.length);slider.value='1';toggle.textContent='暂停'
    world.classList.add('cine-running');world.style.transition='none'
    const first=m.nodes[0]
    let width,height,rootScale,targets
    function reframe(){
    const fit=filmFit(atlas,vp.clientWidth,vp.clientHeight)
    width=vp.clientWidth;height=vp.clientHeight
    rootScale=Math.min(1.85,width*.62/first.pos.w,height*.50/first.pos.h)
    const endX=atlas.width/2,endY=atlas.height/2
    let x0=first.pos.x,x1=x0+first.pos.w,y0=first.pos.y,y1=y0+first.pos.h
    for(const a of m.nodes){
      const b=a.pos
      x0=Math.min(b.x,x0);x1=Math.max(b.x+b.w,x1);y0=Math.min(b.y,y0);y1=Math.max(b.y+b.h,y1)
      a.cam={x:(x0+x1)/2,y:(y0+y1)/2,z:Math.min(rootScale,(width-35)/(x1-x0),(height-42)/(y1-y0))}
    }
    targets=[...m.nodes,{time:when+720,cam:{x:endX,y:endY,z:fit.scale}}]
    }
    reframe()
    m.reframe=()=>{if(vp.clientWidth&&vp.clientHeight){reframe();frame(m.elapsed)}}
    function frame(t){
      const u=cineClamp(t/(when+720)),arc=Math.sin(Math.PI*cineEase(u))**2
      let x=first.x,y=first.y,z=rootScale,count=0,tk=0
      for(let i=1;i<targets.length;i++){
        const prev=targets[i-1].cam,next=targets[i].cam
        const ease=cineEase((t-targets[i].time+Math.min(820,targets[i].time*.64))/1120)
        x+=(next.x-prev.x)*ease;y+=(next.y-prev.y)*ease;z+=(next.z-prev.z)*ease
      }
      // Ease toward active transfers. Concurrent branches share a single focus.
      let dx=0,dy=0,weight=0
      for(const l of m.links){
        if(t<l.start-320||t>l.end+420)continue
        const w=cineEase((t-l.start+320)/420)*cineEase((l.end+420-t)/490)
        const f=cineEase((t-l.start+160)/(l.end-l.start+320))
        dx+=w*(l.from.x+(l.to.x-l.from.x)*f-x)
        dy+=w*(l.from.y+(l.to.y-l.from.y)*f-y)
        weight+=w
      }
      const track=1/(1+weight)
      const pan=Math.tanh(dx*track*z/Math.max(1,width)*3)
      const rise=Math.tanh(dy*track*z/Math.max(1,height)*3)
      const glide=Math.sin(Math.PI*u*2)*arc
      x+=(pan*.085+glide*(orbit?.042:.018))*width/z
      y+=(rise*.065-arc*(orbit?.018:.028))*height/z
      const scale=Math.max(.018,z*(1-(orbit?.11:.075)*arc))
      const tx=width/2-x*scale,ty=height/2-y*scale
      m.camera={tx,ty,scale}
      const tilt=arc*(orbit?16:7)+rise*arc*4,side=glide*(orbit?14:6)+pan*arc*7
      const roll=orbit?glide*9+pan*arc*3:rise*arc*1.7
      world.style.transform='translate3d('+width/2+'px,'+height/2+'px,0) perspective('+Math.max(width*1.65,1150)+'px) rotateX('+tilt+'deg) rotateY('+side+'deg) rotateZ('+roll+'deg) scale('+scale+') translate3d('+(-x)+'px,'+(-y)+'px,0)'
      for(const a of m.nodes){
        const f=cineClamp((t-a.time)/205)
        if(t>=a.time){count++;tk+=a.n.tokens?.total||0}
        if(a.last===f)continue
        a.last=f;a.el.inert=!f;a.el.style.visibility=f?'visible':'hidden'
        a.el.style.opacity=String(cineEase(f))
        a.el.style.transform='translateZ('+(8+22*(1-f))+'px) scale('+(1-.115*(1-f)**3)+')'
      }
      for(const l of m.links){
        const f=cineClamp((t-l.start)/(l.end-l.start))
        const arrival=cineClamp((t-l.end)/330)
        if(l.last===f&&l.arrival===arrival)continue
        l.arrival=arrival
        l.last=f;l.g.style.visibility=f?'visible':'hidden'
        l.g.style.opacity=f>0&&f<1?'1':''
        l.g.toggleAttribute('data-tracing',f<1);l.path.style.markerEnd=f<1?'none':''
        l.path.style.strokeDasharray=f<1?l.len+' '+l.len:''
        l.path.style.strokeDashoffset=f<1?String((1-f)*l.len):''
        routeEffect(l.path,l.len,f,l.lights,scale,arrival)
      }
      m.rings.forEach((r,i)=>{
        const first=item.get(m.atlas.rings[i]?.ids[0])
        const value=cineEase((t-(first?.time||0)+620)/700)
        if(r._alpha!==value){r.style.opacity=String(value);r._alpha=value}
      })
      if(count!==m.current){
        m.current=count;state.replayStep=count;slider.value=String(count)
        const n=seq[count-1]
        cineId('replayStepText').textContent=count+'/'+seq.length+' · '+briefIdentity(n)+' · '+n.actionTitle
        cineId('replayFill').style.width=100*count/seq.length+'%'
        cineId('replayTokText').textContent=fmtCompact(tk)+' tok'
        cineId('zoomReadout').textContent=Math.round(scale*100)+'%'
      }
    }
    m.seek=i=>{holdCinema(true);const here=m.nodes[i-1]?.time||0,next=m.nodes[i]?.time??m.total;m.elapsed=here+Math.min(210,(next-here)*.86);frame(m.elapsed);const node=m.nodes[i-1];if(node){node.el.style.opacity='1';node.el.style.transform='translateZ(8px)'}}
    m.run=now=>{
      if(movie!==m||m.paused)return
      if(document.hidden){holdCinema(true);return}
      if(!motionOK()||m.scope!==cineKey()||!cinematic()){
        finishCinema(true);renderFlow();return
      }
      if(vp.clientWidth!==width||vp.clientHeight!==height)m.reframe()
      m.elapsed+=Math.min(50,Math.max(0,now-m.last));m.last=now
      frame(m.elapsed)
      if(m.elapsed>=m.total){finishCinema(true);renderFlow();return}
      m.raf=requestAnimationFrame(m.run)
    }
    m.last=performance.now();frame(0);m.raf=requestAnimationFrame(m.run)
    return true
  }

  function renderFlow() {
    filmUI()
    if(movie){
      if(!cinematic()||movie.scope!==cineKey()||!motionOK()&&!document.hidden)finishCinema(true)
      else return
    }
    const g=projectedGraph();
    if(!g.nodes.length)filmScope=''
    if(!document.getElementById('timeLens')&&!state.replaying&&cinematic()&&filmScope!==cineKey()&&g.nodes.length&&motionOK()){
      if(playCinema(g))return
    }
    if(state.canvasScope!==state.scope){
      orbitCamera.clear();state.canvasScope=state.scope;state.manualCanvas=false;state._didFitCanvas=false;
      state.cameraHistory=[];state.foldDone=false;state.tx=state.ty=0;state.scale=1;
    }
    renderFlowSubbar(g);renderNow(g);
    focusMessageNode();
    if(state.flowLayout==='vertical')renderVerticalFlow(g);
    else renderCanvasFlow(g);
    studio?.graphUpdate(g);arrive(g);
    liveNodes=document.querySelectorAll('[data-live-node]');
    scheduleMeter();
  }

  function renderVerticalFlow(g) {
    const content = document.getElementById('vflowContent');
    const empty = document.getElementById('vflowEmpty');
    const stage = document.getElementById('vflowStage');
    if (!content || !stage) return;

    const nodeById = new Map(g.nodes.map((n) => [n.id, n]));
    const epoch=navigationEpoch;
    const draw=()=>{if(epoch===navigationEpoch&&content.__draw===draw)renderVerticalEdges()};
    content.__draw=draw;
    const narrow = (stage.clientWidth || window.innerWidth) <= 640;
    const plan = g.vflowPlan?.length
      ? g.vflowPlan
      : g.stages.map((s) => ({ stageId: s.id, blocks: g.nodes.filter((n) => n.stage === s.id).map((n) => ({ type: 'single', id: n.id })) }));

    let shown = 0;
    const html = plan.map((sp) => {
      const st = g.stages.find((s) => s.id === sp.stageId);
      if (!st) return '';
      const blkHtml = [];
      for (const blk of sp.blocks || []) {
        if (blk.type === 'single') {
          const n = nodeById.get(blk.id);
          if (n && matchNode(n)) { shown++; blkHtml.push(`<div class="vf-single-row">${vnodeHtml(n, nodeById)}</div>`); }
        } else {
          const list = (blk.ids || []).map((id) => nodeById.get(id)).filter((n) => n && matchNode(n));
          if (list.length) {
            shown += list.length;
            const cls = narrow ? 'vf-branch-group is-narrow-rail' : `vf-branch-group ${list.length === 2 || blk.cols === 2 ? 'cols-2' : ''}`;
            blkHtml.push(`<div class="${cls}">${list.map((n) => vnodeHtml(n, nodeById)).join('')}</div>`);
          }
        }
      }
      if (!blkHtml.length) return '';
      return `<div class="vf-stage-block" data-stage-id="${st.id}">
        <div class="vf-stage-header">
          <span class="vf-stage-title">${esc(st.label)}</span>
          ${st.topologyBadge ? `<span class="vf-topo-badge">${esc(st.topologyBadge)}</span>` : ''}
          <span class="vf-stage-time">${esc(st.time)}</span>
        </div>
        ${blkHtml.join('')}
      </div>`;
    }).join('');

    const scroll=document.getElementById('vflowScroll');
    const reader=document.activeElement;
    const focusAttr=content.contains(reader)&&[...reader.attributes].find(a=>a.name.startsWith('data-'));
    const anchor=scroll.scrollTop>0 && [...content.querySelectorAll('.vnode')].find(b=>b.getBoundingClientRect().bottom>scroll.getBoundingClientRect().top);
    const y=anchor && anchor.getBoundingClientRect().top;
    content.querySelectorAll('.flowPortrait').forEach(el=>faceVisibility.unobserve(el))
    content.innerHTML = html;
    for(const el of content.querySelectorAll('.vnode'))mountFlowFace(el,nodeById.get(el.dataset.id),el.querySelector('.flowPortrait'))
    if(anchor){
      const row=[...content.querySelectorAll('.vnode')].find(b=>b.dataset.id===anchor.dataset.id);
      if(row)scroll.scrollTop+=row.getBoundingClientRect().top-y;
    }
    if(focusAttr)[...content.querySelectorAll('['+focusAttr.name+']')].find(el=>el.getAttribute(focusAttr.name)===focusAttr.value)?.focus({preventScroll:true});
    if (empty) empty.hidden = shown > 0;

    content.querySelectorAll('[data-vtoggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.vtoggle;
        const card = btn.closest('.vnode');
        const will = !state.expandedVflowIds.has(id);
        if (will) { state.expandedVflowIds.add(id); state.selectedId = id; }
        else state.expandedVflowIds.delete(id);
        btn.setAttribute('aria-expanded',String(will));
        card.classList.toggle('is-expanded', will);
        card.classList.toggle('is-selected', will);
        const hint = card.querySelector('.vnode-expand-hint');
        if (hint) hint.textContent = will ? '收起' : '展开';
        const section=card.querySelector('.vnode-expand');
        requestAnimationFrame(()=>{
          if(!section||!section.getAnimations?.().length)draw();
          else Promise.allSettled(section.getAnimations().map(a=>a.finished)).then(draw);
        });
      });
    });
    content.querySelectorAll('[data-open-chat]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const n = nodeById.get(btn.dataset.openChat);
        if (n) jumpToHudChat({ sessionId: n.sessionId || '', taskId: n.taskId || '', eventId: n.eventId || '' });
      });
    });
    content.querySelectorAll('[data-open-tree]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        pushPosition();
        jumpToTree(btn.dataset.openTree);
      });
    });

    requestAnimationFrame(draw);
  }

  const pendingFaces=new WeakMap()
  const faceVisibility=new IntersectionObserver(entries=>{
    for(const {target,isIntersecting} of entries){
      if(!isIntersecting)continue
      faceVisibility.unobserve(target)
      const update=pendingFaces.get(target)
      if(update&&target.isConnected)update()
    }
  })
  function mountFlowFace(card,n,ring){
    const name=identity(n).label,voice=hudBoardVoices.findIndex(v=>v[0].test(name+' '+n.host))
    const mode=/failed|error|blocked|失败|异常|中断/i.test(n.status+' '+n.statusLabel)?'issue':
      isDoneStatus(n.status)?'done':isRunningStatus(n.status)?'run':'hold'
    card.dataset.faceState=mode
    ring.className='odRing flowPortrait'
    if(!ring._flowOrbit){
      const draw=()=>{
        if(!ring.isConnected)return
        const face=hudBoardOrbit(ring,voice<0?4:voice,name,voice>=0,state,n.avatarKey)
        ring._flowOrbit=face;face.set(ring.dataset.mode,ring.dataset.mode==='done'?1:0)
        pendingFaces.delete(ring)
      }
      pendingFaces.set(ring,draw);faceVisibility.observe(ring)
    }
    ring.dataset.mode=mode
    ring._flowOrbit?.set(mode,mode==='done'?1:0)
  }
  function boardInk(n){
    const name=[n.modelName,n.shortModel,n.host].filter(Boolean).join(' ')
    const voice=hudBoardVoices.find(v=>v[0].test(name))
    return voice?'--day:'+voice[2]+';--night:'+voice[1]:'--day:'+hostColor(n.host)+';--night:'+hostColor(n.host)
  }
  function vnodeHtml(n, nodeById) {
    const c = isDoneStatus(n.status) ? (isDark() ? '#5ce0bd' : '#0e7a65') : nodeColor(n);
    const hc = hostColor(n.host);
    const exp = state.expandedVflowIds.has(n.id);
    const tokText = Number.isFinite(n.tokens?.total) ? `${fmtCompact(n.tokens.total)} tok` : '—';
    const spdEmpty = n.speed?.value === null || n.speed?.value === undefined;
    const spdText = spdEmpty ? '暂无速率' : `${n.speed.live?'':'均 '}${n.speed.value} tok/s`;
    const future = state.replaying && n.order > state.replayStep;
    const up = (n.parentIds || []).map((id) => nodeById.get(id)).filter(Boolean);
    const statusText = isDoneStatus(n.status) ? `${n.statusLabel||'完成'} ✓` : (n.statusLabel||n.status||'记录');

    return `
      <article class="vnode odMember flowBoardCard is-${n.status}${exp ? ' is-expanded' : ''}${state.selectedId === n.id ? ' is-selected' : ''}${future ? ' is-future-replay' : ''}"
        data-id="${esc(n.id)}" style="--node-c:${c};${boardInk(n)}">
        <button type="button" class="vnode-head" data-vtoggle="${esc(n.id)}" aria-expanded="${exp}">
          <div class="vnode-top">
            <div class="node-avatar-wrap"><i class="flowPortrait"></i>
              <img class="node-avatar${n.monoIcon ? ' mono-icon' : ''}" src="${esc(avatarSrc(n.avatarKey))}" alt="${esc(identity(n).label)}"/>
              <span class="node-host-dot" style="background:${hc}"></span>
            </div>
            <div class="node-who">
              <div class="node-model" style="color:${nodeColor(n)}">${esc(identity(n).label)}</div>
              <div class="node-role">${esc(roleOf(n))} · ${esc(n.time.slice(0, 5))}</div>
            </div>
            <span class="status-badge st-${n.status}">${esc(statusText)}</span>
          </div>
          <div class="vnode-title">${esc(brief(n.actionTitle))}</div>
          <div class="vnode-summary">${esc(n.summary)}</div>
          <div class="vnode-foot">
            <div class="vnode-metrics">
              <span class="node-tok num" data-live-node="${esc(n.id)}" data-fallback-text="${esc(tokText)}">${esc(tokText)}</span>
              <span data-live-node="${esc(n.id)}" data-fallback-text="${esc(spdText)}" class="node-spd num${n.speed?.live ? ' is-live' : spdEmpty ? ' is-empty' : ''}">${esc(spdText)}</span>
            </div>
            <span class="flowWatch" title="记录用时">${esc(n.durationLabel||"—")}</span><span class="vnode-expand-hint">${exp ? '收起' : '展开'}</span>
          </div>
        </button>
        <div class="vnode-expand"><div class="vnode-expand-inner"><div class="vnode-detail-pad">
          ${usageBoxHtml(n)}
          <ul class="detail-list">${(n.details || []).map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
          ${up.length ? `<div class="lineage-chips"><span class="lin-label">上游</span>${up.map((p) => `<span class="lin-chip">↑ ${esc(identity(p).label)}</span>`).join('')}</div>` : ''}
          <div class="detail-foot">
            <span class="artifact-chip">${esc(n.artifact)}</span>
            <div style="display:flex;gap:5px">
              <button type="button" class="jump-link-btn" data-open-tree="${esc(n.id)}">时间树</button>
              <button type="button" class="jump-link-btn" data-open-chat="${esc(n.id)}">原对话</button>
            </div>
          </div>
        </div></div></div>
      </article>`;
  }

  function renderVerticalEdges() {
    if (state.view !== 'flow' || state.flowLayout !== 'vertical') return;
    const svg = document.getElementById('vflowEdgeLayer');
    const stage = document.getElementById('vflowStage');
    const content = document.getElementById('vflowContent');
    if (!svg || !stage || !content) return;
    const sr = stage.getBoundingClientRect();
    if (!sr.width || !sr.height) return;

    const w = Math.ceil(sr.width);
    const h = Math.ceil(stage.scrollHeight);
    const g = projectedGraph();
    const nodeById = new Map(g.nodes.map((n) => [n.id, n]));
    const rects = new Map();
    content.querySelectorAll('.vnode').forEach((el) => {
      const r = el.getBoundingClientRect();
      rects.set(el.dataset.id, {
        left: r.left - sr.left, right: r.right - sr.left,
        top: r.top - sr.top, bottom: r.bottom - sr.top,
        cx: r.left - sr.left + r.width / 2, height: r.height,
        inBranch: Boolean(el.closest('.vf-branch-group')),
      });
    });

    const key=JSON.stringify([w,h,[...rects],g.edges,g.nodes.map(n=>[n.id,n.status,nodeColor(n)]),isDark(),effectivePower()]);
    if(svg.__last===key && svg.childNodes.length)return;
    const boxes=[...rects.values()];
    const defs = svgEl('defs');
    const rootG = svgEl('g');
    let idx = 0;
    for (const e of g.edges) {
      const pNode = nodeById.get(e.from);
      const cNode = nodeById.get(e.to);
      const pr = rects.get(e.from);
      const cr = rects.get(e.to);
      if (!pNode || !cNode || !pr || !cr) continue;

      let x1, y1, x2, y2, d;
      // Single-column groups have a clear outer margin. In wide branch
      // groups, approach from the row gap so sibling cards stay unobstructed.
      const leftClear=p=>boxes.every(q=>q===p || q.right>=p.right || q.bottom<=p.top || q.top>=p.bottom);
      const rail=3+(idx%3)*2;
      if(leftClear(pr)&&leftClear(cr)){
        x1=pr.left;y1=pr.top+pr.height*.63;
        x2=cr.left;y2=cr.top+cr.height*.34;
        const sign=y2>=y1?1:-1;
        d='M '+x1+' '+y1+' Q '+rail+' '+y1+' '+rail+' '+(y1+sign*8)+' V '+(y2-sign*8)+' Q '+rail+' '+y2+' '+x2+' '+y2;
      } else {
        x1=pr.cx;y1=pr.top-1;
        x2=cr.cx;y2=cr.top-1;
        const start=y1-6,end=y2-6;
        d='M '+x1+' '+y1+' V '+start+' H '+rail+' V '+end+' H '+x2+' V '+y2;
      }

      const gid = `vg-${idx}`;
      const isDone = isDoneStatus(cNode.status);
      const isRun = isRunningStatus(cNode.status);
      const isBlocked = cNode.status === 'blocked' || cNode.status === 'waiting';
      const c1 = isDone ? (isDark() ? '#5ce0bd' : '#0e7a65') : nodeColor(pNode);
      const c2 = isDone ? (isDark() ? '#5ce0bd' : '#0e7a65') : nodeColor(cNode);
      const grad = svgEl('linearGradient', { id: gid, gradientUnits: 'userSpaceOnUse', x1, y1, x2, y2 });
      grad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': c1 }));
      grad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': c2 }));
      defs.appendChild(grad);
      const arrow=svgEl('marker',{id:gid+'-arrow',orient:'auto',markerUnits:'userSpaceOnUse',
        viewBox:'0 0 12 12',markerWidth:12,markerHeight:12,refX:11,refY:6,overflow:'visible'});
      arrow.appendChild(svgEl('path',{d:'M1 1 L11 6 L1 11 L4 6 Z',fill:c2}));
      defs.appendChild(arrow);

      const hiddenRep = state.replaying && (pNode.order > state.replayStep || cNode.order > state.replayStep);
      const grp = svgEl('g', { class: `edge-group${e.kind==='reply'?' back':''}${isBlocked ? ' is-blocked' : ''}${isRun ? ' is-running' : ''}${isDone ? ' is-done' : ''}${hiddenRep ? ' is-hidden-replay' : ''}` });
      grp.dataset.from=e.from;grp.dataset.to=e.to;
      grp.appendChild(svgEl('path', { d, class: 'edge-base', 'marker-end':'url(#'+gid+'-arrow)', stroke: `url(#${gid})`, 'stroke-width': isRun ? 3.2 : 2.3 }));
      grp.appendChild(svgEl('path', { d, class: 'edge-ribbon', stroke: `url(#${gid})`, 'stroke-width': isRun ? 3.6 : 2.6 }));
      if (!isBlocked && effectivePower() === 'ac' && (isRun || idx % 2 === 0)) {
        const orb = svgEl('circle', { r: isRun ? 3.8 : 2.8, fill: c2, class: 'flow-orb', opacity: isRun ? 0.94 : 0.72 });
        orb.appendChild(svgEl('animateMotion', { dur: isRun ? '1.9s' : '3.8s', repeatCount: 'indefinite', path: d, begin: `${-(idx * 0.55).toFixed(2)}s` }));
        grp.appendChild(orb);
      }
      rootG.appendChild(grp);
      idx++;
    }
    svg.setAttribute('viewBox',[0,0,w,h].join(' '));
    svg.setAttribute('width',String(w));
    svg.setAttribute('height',String(h));
    svg.replaceChildren(defs,rootG);
    svg.__last=key;studio?.paint();studio?.refresh();
    if(document.body.dataset.focus==='blur')svg.pauseAnimations?.();
  }

  // Keep the reading view's coordinates untouched. Each connected component
  // has a central routing gutter. Only supplied edges enter the drawing.
  let atlas;
  const fixedHues=new Map();
  const mapTint=n=>/^#[0-9a-f]{6}$/i.test(nodeColor(n))?nodeColor(n):branchTint(n.id);
  const branchTint=id=>{
    let h=2166136261;
    for(const c of String(id))h=Math.imul(h^c.charCodeAt(0),16777619);
    if(!fixedHues.has(id)){
      let hue=Math.round(((h>>>0)*137.507764)%360);
      const others=[...fixedHues.values()];
      for(let retry=0;retry<24 && others.some(a=>Math.abs((a-hue+540)%360-180)<Math.min(36,160/(1+others.length)));retry++)
        hue=(hue+137)%360;
      fixedHues.set(id,hue);
    }
    return 'hsl('+fixedHues.get(id)+' 54% '+(isDark()?68:39)+'%)';
  };
  // Rank within connected components. Feedback edges are drawn, never used
  // to invent a hierarchy. Cyclic peers share a band when there is no root.
  function mapBranches(g,width) {
    const byId=new Map(g.nodes.map(n=>[n.id,n]));
    const links=g.edges.filter(e=>byId.has(e.from)&&byId.has(e.to)&&e.from!==e.to);
    const peers=new Map(), parents=new Map(), children=new Map();
    for(const id of byId.keys()) {
      peers.set(id,new Set()); parents.set(id,new Set()); children.set(id,new Set());
    }
    for(const {from,to,kind} of links) {
      peers.get(from).add(to); peers.get(to).add(from);
      if(kind!=='reply'||byId.get(to).parentIds?.includes(from)){parents.get(to).add(from);children.get(from).add(to)}
    }
    const focus='alma:'+(state.data?.currentThreadId||state.data?.focusedId);
    const rank=n=>isRunningStatus(n.status)?0:isDoneStatus(n.status)?2:1;
    const sort=(a,b)=>rank(a)-rank(b)||(a.leadNo??a.order??0)-(b.leadNo??b.order??0)||a.id.localeCompare(b.id);
    const seen=new Set(), components=[], loose=[];
    const liveOnly=state.foldDone && !state.replaying && state.statusFilter!=='done';
    const keep=new Set();
    for (const n of g.nodes) {
      if (!liveOnly || rank(n)<2 || n.id===focus || !parents.get(n.id).size && children.get(n.id).size) keep.add(n.id);
    }
    for(const id of keep) for(const p of parents.get(id)) keep.add(p);
    for(const start of g.nodes) {
      if(seen.has(start.id)||!keep.has(start.id)) continue;
      const ids=new Set([start.id]);
      for(const id of ids){
        seen.add(id);
        for(const peer of peers.get(id)) if(keep.has(peer))ids.add(peer);
      }
      if(ids.size===1 && start.id!==focus){loose.push(start); continue}
      const members=[...ids].map(id=>byId.get(id));
      const main=members.find(n=>n.id===focus&&!parents.get(n.id).size);
      const degree=new Map(members.map(n=>[n.id,parents.get(n.id).size]));
      const bands=[];
      while(degree.size) {
        let band=members.filter(n=>degree.get(n.id)===0);
        if(!band.length)band=members.filter(n=>degree.has(n.id));
        band.sort((a,b)=>Number(b===main)-Number(a===main)||sort(a,b));
        for(const n of band)degree.delete(n.id);
        for(const n of band)for(const id of children.get(n.id)) if(degree.has(id))degree.set(id,degree.get(id)-1);
        bands.push(band);
      }
      components.push({bands,order:ids.has(focus)?-1:Math.min(...members.map(rank))});
    }
    components.sort((a,b)=>a.order-b.order);
    if(loose.length)components.push({bands:[loose.sort(sort)]});
    const pad=12, gap=16, H=78, rowGap=26;
    const cols=width<312?1:Math.max(2,Math.min(6,Math.floor((width-8)/194)));
    const W=Math.min(244,Math.floor((width-2*pad-gap*(cols-1))/cols));
    const pos=new Map();
    let y=14;
    for(const {bands} of components) {
      for(const band of bands) {
        for(let j=0;j<band.length;j+=cols){
          const row=band.slice(j,j+cols);
          const w=row.length===1?Math.min(width-2*pad,Math.max(W,Math.min(296,W+68))):W;
          const left=(width-row.length*w-(row.length-1)*gap)/2;
          row.forEach((n,k)=>pos.set(n.id,{n,x:left+k*(w+gap),y,w,h:H,root:!parents.get(n.id).size && !!children.get(n.id).size}));
          y+=H+rowGap;
        }
      }
      y+=4;
    }
    return {width,height:Math.max(1,y-12),pos,edges:links.filter(e=>pos.has(e.from)&&pos.has(e.to)),
      hidden:g.nodes.length-pos.size,cols,W,gap};
  }

  // Horizontal legs stay inside the gaps above / below each row. Use an
  // interior channel only when its entire vertical run clears every card.
  function routeBetween(a,b,i,boxes,rails,reply=false) {
    const dir=b.y>=a.y?1:-1;
    const same=a.y===b.y;
    const port=(p,sign)=>p.x+p.w/2+sign*Math.min(22,p.w*.2);
    const side=Math.sign(b.x+b.w/2-a.x-a.w/2);
    const offset=reply?Math.min(12,a.w/8,b.w/8):0
    const x=port(a,side)+offset, end=port(b,-side)+offset;
    const y=dir===1?a.y+a.h+1:a.y-1;
    const dest=same?b.y+b.h+1:dir===1?b.y-1:b.y+b.h+1;
    const startGap=y+dir*(10+i%3*2), endGap=dest-dir*(10+i%3*2);
    let points=[[x,y],[x,startGap]];
    if(!same && Math.abs(dest-y)>32){
      const low=Math.min(startGap,endGap),high=Math.max(startGap,endGap);
      const clear=r=>boxes.every(p=>p.y+p.h<=low||p.y>=high||r<=p.x-3||r>=p.x+p.w+3);
      const target=(x+end*2)/3;
      const rail=rails.filter(clear).sort((l,r)=>Math.abs(l-target)-Math.abs(r-target))[0];
      const r=rail+(i%3-1)*1.8+(reply?3:0);
      points.push([r,startGap],[r,endGap],[end,endGap]);
    }else points.push([end,startGap]);
    points.push([end,dest]);
    return points.map(([px,py],k)=>(k?'L':'M')+px+' '+py).join(' ');
  }

  function renderCanvasFlow(g){
    if(movie&&!movie.building)return
    const world=document.getElementById('canvasWorld'), layer=document.getElementById('nodeLayer');
    const vp=document.getElementById('canvasViewport');
    if (!vp||!layer) return;
    const width=vp.clientWidth||window.innerWidth;
    const old=atlas;
    const prev=old?.pos.get(state.selectedId);
    atlas=mapBranches(g,width);
    if(cinematic())atlas=compactAtlas(g,atlas,vp);
    else if(state.flowLayout==='orbit')atlas=orbitMap(g,width,atlas);
    const next=atlas.pos.get(state.selectedId);
    // Keep the selected card's centre fixed across status-driven reordering.
    if (state.manualCanvas && prev && next && old.width===width && prev.n.id===next.n.id) {
      const dx=prev.x-next.x+(prev.w-next.w)/2, dy=prev.y-next.y;
      if(dx||dy){
        state.tx+=dx*state.scale;state.ty+=dy*state.scale;
        applyCanvasTransform(false);
      }
    }
    world.style.width=atlas.width+'px';world.style.height=atlas.height+'px';
    const fold=document.getElementById('foldDone');
    fold.textContent=atlas.hidden?'展开 '+atlas.hidden:'收起结束项';
    fold.setAttribute('aria-expanded',String(!atlas.hidden));
    fold.disabled=state.replaying||state.statusFilter==='done'||!g.nodes.some(n=>isDoneStatus(n.status));
    layer.querySelector('.empty-state')?.remove()
    layer.classList.add('orbitDesk')
    const desk=layer.workboard??=createHUDWorkboard(layer,state,true)
    const ops=[],members=[]
    const observedAt=Date.now()
    for(const {n} of atlas.pos.values()){
      const total=n.tokens?.total
      const active=isRunningStatus(n.status)&&!offlineBoard&&(!state.replaying||!!movie)
      const finished=isDoneStatus(n.status)
      const session=n.sessionId||n.id
      if(active&&!sinceBoard.has(session))sinceBoard.set(session,observedAt)
      const start=active?(n.durationLabel==='活跃回合'?sinceBoard.get(session):n.tsMs||sinceBoard.get(session)):n.tsMs
      const elapsed=/^\d+(?:[:.]\d+)*(?:s|秒)?$/.test(n.durationLabel||'')?n.durationLabel:'—'
      const name=identity(n).label
      const detail=brief(n.actionTitle||n.roleTag||'当前任务')
      members.push({id:n.id,name,avatarKey:n.avatarKey,active,finished,state:offlineBoard&&isRunningStatus(n.status)?'连接待核':n.statusLabel||n.status,
        steps:[{key:0,name:'任务',detail,done:false}],elapsed,
        speed:Number.isFinite(n.speed?.value)?n.speed.value+' tok/s':'— tok/s',
        usage:Number.isFinite(total)?fmtCompact(total)+' tok':'— tok',
        fullUsage:Number.isFinite(total)?fmtNum(total)+' tokens':'用量未上报'})
      ops.push({i:ops.length,stage:0,name:n.durationLabel==='活跃回合'?'本次观察':'节点记录',at:start,ended:n.completedAtMs>start?n.completedAtMs:null,
        state:active?'running':'idle',sessionTokens:total,sessionId:n.sessionId||n.id,speed:n.speed})
    }
    desk.update('flow',members,{graphMode:true,allBoard:true,size:members.length,active:true,ops,posts:[]})
    let index=0
    for(const {x,y,w,h,n,root} of atlas.pos.values()){
      const b=desk.cards.get(n.id).box
      const member=members[index++]
      b.dataset.id=n.id
      b.tabIndex=0
      b.setAttribute('aria-label',[member.name,member.state,member.steps[0].detail,member.fullUsage].join(' · '))
      b.title=b.getAttribute('aria-label')
      b.className='flow-node branch odMember flowBoardCard is-'+n.status+(root?' trunk':'')+(state.selectedId===n.id?' is-selected':'')+
        (matchNode(n)?'':' is-dimmed')+(state.replaying&&n.order>state.replayStep?' is-future-replay':'')
      Object.assign(b.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'})
      b.style.setProperty('--node-c',mapTint(n))
      const origin=old?.pos.get(n.id)||old?.pos.get(n.directParent);
      if(origin&&revealKey&&shownNodes.has(n.id)&&index<=32&&b.animate&&!state.isPanning&&!state.replaying&&state.powerAC&&effectivePower()==='ac'&&!document.hidden&&document.body.dataset.focus==='focus'&&(origin.x!==x||origin.y!==y)){
        b.getAnimations?.().filter(a=>a.id==='reposition').forEach(a=>a.cancel());
        b.dataset.moving='1';
        const anim=b.animate([{translate:(origin.x-x)+'px '+(origin.y-y)+'px',opacity:.65},{translate:'0px 0px',opacity:1}],{id:'reposition',duration:235,easing:'cubic-bezier(.22,.74,.22,1)'});
        anim.onfinish=()=>{delete b.dataset.moving};
      }
    }
    if(!atlas.pos.size)layer.innerHTML='<div class="empty-state">'+(atlas.hidden?'结束项已收起':'暂无协作记录')+'</div>';
    layer.onclick=e=>{
      if(e.target.closest('.otBtn,.otRows'))return
      const b=e.target.closest('[data-id]');if(!b)return;
      e.stopPropagation();state.selectedId=b.dataset.id;
      layer.querySelectorAll('.flow-node').forEach(x=>x.classList.toggle('is-selected',x===b));
      renderInspector(state.selectedId);
    };
    renderCanvasEdges();
    const insp=document.getElementById('inspector');
    if(!insp.hidden){
      if(atlas.pos.has(state.selectedId))renderInspector(state.selectedId);
      else insp.hidden=true;
    }
    if(cinematic()&&!movie&&!state.manualCanvas&&vp.clientWidth&&g.nodes.length&&(!state._didFitCanvas||old?.width!==atlas.width||old?.height!==atlas.height)){
      Object.assign(state,filmFit(atlas,vp.clientWidth,vp.clientHeight),{_didFitCanvas:true})
      applyCanvasTransform(false)
    }else if(!cinematic()&&(!state._didFitCanvas || old?.width!==width && !state.manualCanvas) && g.nodes.length && vp.clientWidth){
      if(state.flowLayout==='orbit'&&vp.clientHeight){
        state._didFitCanvas=true;
        state.scale=Math.min(1,vp.clientWidth/atlas.width,vp.clientHeight/atlas.height);
        state.tx=(vp.clientWidth-atlas.width*state.scale)/2;state.ty=(vp.clientHeight-atlas.height*state.scale)/2;
        applyCanvasTransform(false);
      }else resetReadable(false);
    }
  }
  // This layer belongs to the graph, independently of temporary replay lights.
  const linkRhythm={
    beam:[2.45,'9 2 3 86'],star:[2.9,'2 2 6 2 2 86'],
    prism:[3.12,'4 3 4 89'],ribbon:[3.8,'17 83'],
    echo:[3.32,'2 2 2 6 2 2 2 82'],halo:[4.1,'2 3 9 3 2 81'],
    spark:[2.7,'1 3 2 3 4 87'],plain:[3.6,'7 93']
  }
  function restingLine(d,voice,color,i){
    const [period,dash]=linkRhythm[voice]||linkRhythm.plain
    const delay=-period*((i*37)%101)/101
    return `<g class="link-after" pointer-events="none" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round" style="--beat:${period}s;--phase:${delay}s">
      <path class="link-wave" d="${d}" stroke="${color}" pathLength="100" stroke-dasharray="${dash}" stroke-width="5.2"/>
      <path class="link-flare" d="${d}" stroke="#fffaf0" pathLength="100" stroke-dasharray="1.6 98.4" stroke-width="2.6"/>
      <path class="link-end" d="${d}" stroke="${color}" pathLength="100" stroke-dasharray="0.01 96.99 3 100" stroke-width="6"/>
    </g>`
  }
  function ensureLinkStyles(){
    if(document.getElementById('hud-link-pulses'))return
    const css=document.createElement('style');css.id='hud-link-pulses'
    css.textContent=`
    #edgeLayer .link-after{display:none}
    @keyframes hudTravel{from{stroke-dashoffset:0;opacity:0}15%{opacity:1}88%{opacity:1}to{stroke-dashoffset:-100;opacity:0}}
    @keyframes hudCore{from{stroke-dashoffset:0;opacity:.15}10%,92%{opacity:1}to{stroke-dashoffset:-100;opacity:.15}}
    @keyframes hudLand{0%,100%{opacity:.93;stroke-width:7}18%{opacity:.24;stroke-width:4}58%{opacity:.12;stroke-width:3}90%{opacity:.52;stroke-width:5}}
    @media(prefers-reduced-motion:no-preference){
      body[data-view=flow][data-power=ac][data-focus=focus]:not(.studio-still) #canvasWorld:not(.static) #edgeLayer .route:not([data-tracing]):not([style*="visibility: hidden"])>.link-after{display:inline}
      #edgeLayer .link-after path{animation:var(--beat) linear var(--phase) infinite hudCore}
      #edgeLayer .link-after .link-wave{animation-name:hudTravel}
      #edgeLayer .link-after .link-end{animation-name:hudLand}
      #edgeLayer .route[data-voice=ribbon] .link-wave{stroke-width:4}
      #edgeLayer .route[data-voice=halo] .link-end{stroke-dasharray:0.01 98.99 1 100}
    }`
    document.head.append(css)
  }
  const validFlowTask=id=>typeof id==='string'&&/^task:[0-9a-f]{18}$/.test(id)
  let archiveChoices=[],loadingChoices=false,lastChoices=-Infinity
  function flowChoices(g){
    const recent=state.data?.tasks||[]
    const merged=new Map(recent.map(t=>[t.id,t]))
    for(const t of archiveChoices)if(!merged.has(t.id))merged.set(t.id,t)
    if(validFlowTask(state.scope)&&!merged.has(state.scope))merged.set(state.scope,{id:state.scope,title:g.scope===state.scope?g.title:'当前聊天'})
    if(state.token&&state.baseOrigin&&!loadingChoices&&performance.now()-lastChoices>30000){
      loadingChoices=true;lastChoices=performance.now()
      transport.api('/api/hudchat',{method:'POST',body:JSON.stringify({op:'load',key:'task:list'})}).then(data=>{
        if(!Array.isArray(data?.tasks))return
        archiveChoices=data.tasks.filter(t=>validFlowTask(t.id)).map(t=>({id:t.id,title:String(t.title||t.id)}))
        if(state.view==='flow')renderFlowSubbar(currentGraph())
      }).catch(()=>{lastChoices=performance.now()-24000}).finally(()=>{loadingChoices=false})
    }
    return [...merged.values()]
  }
  function renderCanvasEdges(){
    ensureLinkStyles()
    if(movie&&!movie.building)return
    const svg=document.getElementById('edgeLayer');if(!svg||!atlas)return;
    const {pos,edges,width,cols,W,gap}=atlas;
    const boxes=[...pos.values()],rails=[6,width-6];
    for(let col=1;col<cols;col++)rails.push(width/2+(col-cols/2)*(W+gap));
    svg.setAttribute('width',width);svg.setAttribute('height',atlas.height);
    const circles=(atlas.rings||[]).map(r=>`<circle class="hq-ring" cx="${atlas.cx}" cy="${atlas.cy}" r="${r.radius}"/>`).join('');
    const html=circles+edges.map((e,i)=>{
      const a=pos.get(e.from),b=pos.get(e.to),reply=e.kind==='reply';
      const {kind:voice,color:c}=routeVoice((reply?a:b).n);
      const d=atlas.rings?orbitPath(a,b,reply):routeBetween(a,b,i,boxes,rails,reply);
      const live=isRunningStatus((reply?a:b).n.status);
      const dim=!matchNode(a.n)||!matchNode(b.n)||(state.replaying&&Math.max(a.n.order,b.n.order)>state.replayStep);
      return `<g data-voice="${voice}" class="route${reply?' back':''}${live?' live':''}" data-from="${esc(e.from)}" data-to="${esc(e.to)}" opacity="${dim?.14:live?.95:.66}">
        <title>${esc(identity(a.n).label+' → '+identity(b.n).label+(reply?' · 回传':e.kind==='parent'?' · 分派':' · 交接'))}</title>
        <defs><marker id="tip${i}" markerWidth="10" markerHeight="10" viewBox="0 0 8 8" refX="7" refY="4" orient="auto" markerUnits="userSpaceOnUse"><path d="M0,0 L8,4 L0,8 L2,4Z" fill="${c}"/></marker></defs>
        <path class="thread-line" d="${d}" stroke="${c}" marker-end="url(#tip${i})"/>${restingLine(d,voice,c,i)}</g>`;
    }).join('');
    if(svg.__last!==html){svg.innerHTML=html;svg.__last=html;studio?.paint()}
    if(!movie)revealRoutes()
  }

  function applyCanvasTransform(anim = false) {
    const world = document.getElementById('canvasWorld');
    if (!world||movie) return;
    world.style.transition = anim && effectivePower()==='ac' && state.powerAC ? 'transform 220ms ease-out' : 'none';
    world.style.transform = `translate(${state.tx}px, ${state.ty}px) scale(${state.scale})`;
    document.getElementById('undoView').disabled=!state.cameraHistory.length;
    const zr = document.getElementById('zoomReadout');
    if (zr) zr.textContent = `${Math.round(state.scale * 100)}%`;
  }

  function saveCanvas(){
    state.cameraHistory=[...(state.cameraHistory||[]).slice(-9),{
      tx:state.tx,ty:state.ty,scale:state.scale,manualCanvas:state.manualCanvas,foldDone:state.foldDone
    }];
  }
  function resetReadable(remember=true){
    if(remember)saveCanvas();
    state._didFitCanvas=true;state.manualCanvas=false;
    state.tx=0;state.ty=0;state.scale=1;applyCanvasTransform(remember);
  }
  function undoCanvas(){
    const previous=state.cameraHistory?.at(-1);
    if(!previous)return;
    state.cameraHistory=state.cameraHistory.slice(0,-1);
    Object.assign(state,previous);
    renderCanvasFlow(projectedGraph());applyCanvasTransform(true);
  }
  function fitCanvasToView(){
    const vp=document.getElementById('canvasViewport');
    if(!vp?.clientWidth||!atlas)return;
    saveCanvas();state.manualCanvas=true;
    state.foldDone=false;renderCanvasFlow(projectedGraph());
    state.scale=Math.min(vp.clientWidth/atlas.width,vp.clientHeight/atlas.height,1);
    state.tx=(vp.clientWidth-atlas.width*state.scale)/2;
    state.ty=(vp.clientHeight-atlas.height*state.scale)/2;applyCanvasTransform(true);
  }
  function focusCanvasStage(stageId,id){
    const vp=document.getElementById('canvasViewport');
    const n=currentGraph().nodes.find(n=>id?n.id===id:n.stage===stageId);
    if(!n)return;
    saveCanvas();state.manualCanvas=true;
    if(!atlas?.pos.has(n.id)){state.foldDone=false;renderCanvasFlow(projectedGraph())}
    const p=atlas?.pos.get(n.id);if(!p)return;
    state.scale=1;state.tx=vp.clientWidth/2-p.x-p.w/2;
    state.ty=vp.clientHeight/2-p.y-p.h/2;applyCanvasTransform(true);
  }
  function zoomCanvas(factor,x=cv.clientWidth/2,y=cv.clientHeight/2,remember=true){
    const scale=Math.min(2,Math.max(Math.min(.28,state.scale),state.scale*factor));
    if(scale===state.scale)return;
    if(remember)saveCanvas();
    const ratio=scale/state.scale;
    state.tx=x-(x-state.tx)*ratio;state.ty=y-(y-state.ty)*ratio;
    state.manualCanvas=true;state.scale=scale;applyCanvasTransform();
  }

  function renderInspector(id) {
    const insp = document.getElementById('inspector');
    const n = currentGraph().nodes.find((x) => x.id === id);
    if (!insp || !n) return;
    const focusId=insp.contains(document.activeElement)&&document.activeElement.id;
    const readTop=insp.hidden?0:insp.scrollTop;
    insp.hidden = false;
    insp.style.setProperty('--insp-c', nodeColor(n));
    insp.innerHTML = `
      <div class="insp-head">
        <div class="insp-identity">
          <div class="avatar-ring"><img class="${n.monoIcon ? 'mono-icon' : ''}" src="${esc(avatarSrc(n.avatarKey))}" alt=""/></div>
          <div><div class="insp-model">${esc(identity(n).label)}</div><div class="insp-meta">${esc(n.timeRange)} · ${esc(n.durationLabel)}</div></div>
        </div>
        <button type="button" class="icon-btn" id="inspCloseBtn">✕</button>
      </div>
      <div><span class="status-badge st-${n.status}">${esc(isDoneStatus(n.status) ? `${n.statusLabel||'完成'} ✓` : (n.statusLabel||n.status||'记录'))}</span> <span class="tc-kind">${esc(roleOf(n))}</span></div>
      <h3 class="insp-title">${esc(n.actionTitle)}</h3>
      <p class="insp-summary">${esc(n.summary)}</p>
      <div class="usage-basis num" data-live-node="${esc(n.id)}" data-fallback-text=""></div>
      ${usageBoxHtml(n)}
      <ul class="detail-list">${(n.details || []).map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
      <div class="artifact-chip">产物：${esc(n.artifact)}</div>
      <div class="insp-actions">
        <button type="button" class="insp-cta" id="inspJumpChat">在原版 HUD 会话中打开</button>
        <button type="button" class="insp-cta secondary" id="inspJumpTree">在时间树中定位</button>
      </div>
    `;
    liveNodes=document.querySelectorAll('[data-live-node]');
    scheduleMeter();
    insp.scrollTop=readTop;
    if(focusId)document.getElementById(focusId)?.focus({preventScroll:true});
    insp.querySelector('#inspCloseBtn')?.addEventListener('click', closeInspector);
    insp.querySelector('#inspJumpChat')?.addEventListener('click', () => jumpToHudChat({ sessionId: n.sessionId || '', taskId: n.taskId || '', eventId: n.eventId || '' }));
    insp.querySelector('#inspJumpTree')?.addEventListener('click', () => {
      pushPosition();
      jumpToTree(n.id);
    });
  }

  function closeInspector(){
    const b=[...document.querySelectorAll('#nodeLayer .branch')].find(x=>x.dataset.id===state.selectedId);
    document.getElementById('inspector').hidden=true;state.selectedId=null;
    b?.classList.remove('is-selected');b?.focus({preventScroll:true});
  }
  let replayEpoch = 0;
  function pauseReplay() {
    if(movie)finishCinema(true)
    replayEpoch++;
    clearTimeout(state.replayTimer);
    state.replayTimer = null;
    state.replaying = false;projection=null;
    document.getElementById('replayHud').hidden = true;
  }
  function startFlowReplay() {
    if (state.view !== 'flow') return;
    if (state.replaying) { pauseReplay(); renderFlow(); return; }
    if(cinematic()&&motionOK()&&playCinema(currentGraph()))return
    const epoch = ++replayEpoch;
    const active = () => state.view === 'flow' && epoch === replayEpoch && state.replaying;
    const g = currentGraph();
    const ordered=causalOrder(g).map((n,i)=>({...n,order:i+1}))
    if(!ordered.length){document.getElementById('replayFlowBtn').textContent='等待上游记录';return}
    resetRoutes();projection={graph:g,seq:ordered}
    previousScope=''
    state.replaying = true; state.replayStep = 1;
    document.getElementById('replayHud').hidden = false;
    studio?.start();
    const tick = (hold=false) => {
      if (!active()) return;
      studio?.frame(tick,ordered.length);
      const cur = ordered[state.replayStep - 1];
      const tok = ordered.slice(0, state.replayStep).reduce((s, n) => s + (n.tokens?.total || 0), 0);
      document.getElementById('replayFill').style.width = `${(state.replayStep / ordered.length) * 100}%`;
      document.getElementById('replayTokText').textContent = `${fmtCompact(tok)} tok`;
      if (cur) document.getElementById('replayStepText').textContent = `${state.replayStep}/${ordered.length} · ${briefIdentity(cur)} · ${cur.actionTitle}`;
      renderFlow();
      if(hold)return;
      if (state.replayStep >= ordered.length) {
        state.replayTimer = setTimeout(() => {
          if (active()) { if(ordered.length<g.nodes.length){document.getElementById('replayStepText').textContent='其余记录缺少完整上游或存在循环，已暂停';return} pauseReplay(); renderFlow(); }
        }, 700);
      } else {
        state.replayTimer = setTimeout(()=>{if(active()){state.replayStep++;tick()}}, 680);
      }
    };
    tick();
  }

  /* ---------------- 后台自动选模派单弹层 ---------------- */
  const DISPATCH_REPLY_TIMEOUT = 30_000;

  function dispatchTaskContext() {
    const context = window.hudGoalContext?.();
    const scope = state.scope;
    const threadId = context?.scope === scope ? context.threadId : state.data?.focusedId;
    return { scope, threadId: threadId || '' };
  }

  function sameDispatchTask(a, b) {
    return a?.scope === b.scope && a?.threadId === b.threadId;
  }

  function openDispatchDraft(context, goal, opener) {
    const key = JSON.stringify([context.scope, context.threadId, goal?.itemId ?? null, goal?.version ?? null]);
    let draft = state.dispatchDrafts.get(key);
    if (!draft) {
      draft = {
        context, goal, title: goal?.title || '', prompt: goal?.prompt || '',
        backend: 'auto', waveMode: 'fanout', revision: 0, selections: new Map(),
        mainBrief: '', reviewBrief: '', allowPayPerUse: false, meteredCandidates: [],
      };
      state.dispatchDrafts.set(key, draft);
    }
    if (state.dispatchActive === draft) return;
    if (state.dispatchActive) saveDispatchSelection();
    const bd = document.getElementById('dispatchBackdrop');
    if (!bd.contains(opener)) state.dispatchOpener = opener;
    state.dispatchActive = draft;
    mountDispatchModal(bd, draft);
    requestDispatchRouting(draft);
  }

  window.addEventListener('hud-goal-dispatch', (event) => {
    const goal = event.detail;
    if (!goal || !goal.scope || !goal.threadId || !goal.itemId || goal.version == null ||
        typeof goal.title !== 'string' || typeof goal.prompt !== 'string' ||
        !sameDispatchTask(window.hudGoalContext?.(), goal)) return;
    const { scope, threadId, itemId, version, title, prompt } = goal;
    openDispatchDraft({ scope, threadId }, { scope, threadId, itemId, version, title, prompt }, document.activeElement);
  });

  function saveDispatchSelection() {
    const bd = document.getElementById('dispatchBackdrop');
    const draft = state.dispatchActive;
    if (!draft) return;
    for (const id of ['dmTitle', 'dmPrompt', 'dmMainBrief', 'dmReviewBrief']) {
      const field = bd.querySelector('#' + id);
      draft.selections.set(id, [field.selectionStart, field.selectionEnd, field.selectionDirection]);
    }
  }

  function closeDispatchModal() {
    saveDispatchSelection();
    const opener = state.dispatchOpener;
    state.dispatchActive = null;
    state.dispatchOpener = null;
    const bd = document.getElementById('dispatchBackdrop');
    bd.hidden = true;
    bd.replaceChildren();
    const target = opener?.isConnected ? opener : document.getElementById(opener?.id || '') ||
      (state.view === 'goals' ? document.querySelector('#pane-goals [aria-pressed="true"]') : document.getElementById('openDispatchBtn')) ||
      document.querySelector('#mainSeg .seg-btn.is-active');
    target?.focus({ preventScroll: true });
  }

  function sendDispatchMessage(msg) {
    try {
      transport.send(msg);
    } catch {
      onMessage({ type: msg.type === 'getRouting' ? 'routingData' : 'dispatchResult', requestId: msg.requestId, dryRun: msg.dryRun, transportError: true });
    }
  }

  function requestDispatchRouting(draft) {
    const requestId = requestUUID();
    if (draft) {
      if (draft.routeRequest) state.dispatchRequests.delete(draft.routeRequest);
      draft.routeRequest = requestId;
      draft.routingError = false;
      state.dispatchRequests.set(requestId, { draft, kind: 'routing' });
      if (state.dispatchActive === draft) renderDispatchModal();
    } else {
      state.dispatchSettingsRequest = requestId;
    }
    sendDispatchMessage({ type: 'getRouting', taskType: 'general', requestId, ...(draft ? { allowPay: true } : {}) });
  }

  function receiveDispatchRouting(msg) {
    const request = state.dispatchRequests.get(msg.requestId);
    const routing = Array.isArray(msg.routing?.candidates) ? msg.routing : null;
    if (msg.requestId && msg.requestId === state.dispatchSettingsRequest) {
      state.dispatchSettingsRequest = null;
      updateDispatchRouteSummary(routing);
      if (state.settingsOpen) renderSettingsPopover();
      return;
    }
    if (request?.kind !== 'routing') return;
    state.dispatchRequests.delete(msg.requestId);
    const { draft } = request;
    draft.routeRequest = null;
    draft.routingError = !routing;
    const context = draft.goal ? window.hudGoalContext?.() : dispatchTaskContext();
    const hostCandidates = sameDispatchTask(context, draft.context) ? routing?.candidates : null;
    draft.meteredCandidates = (hostCandidates || []).filter(c => c.payPerUse === true && c.autoEligible === true && c.modelId);
    if (!draft.meteredCandidates.length) draft.meteredPreference = false;
    updateDispatchMeteredChoice(draft);
    applyDispatchRouting(draft, routing);
    if (state.dispatchActive === draft) {
      if (routing && !routing.candidates.some(c => c.payPerUse && c.autoEligible)) updateDispatchRouteSummary(routing);
      renderDispatchModal();
    }
  }

  function updateDispatchRouteSummary(routing) {
    if (!routing || (routing.updatedAt ?? 0) < (state.routing?.updatedAt ?? 0)) return;
    state.routing = routing;
    const chip = document.querySelector('#flowSubbar .route-chip');
    if (!chip) return;
    const { recommended, recommendedName, recommendedReason, recommendedRemaining, recommendedSpeed } = routing;
    chip.title = recommendedReason || '根据实时额度自动挑选可用非计费后端';
    const remaining = recommendedRemaining == null ? '' : ' · 余 ' + recommendedRemaining + '%';
    const speed = recommendedSpeed ? ' · ' + recommendedSpeed + ' tok/s' : '';
    chip.lastChild.textContent = recommended ? '自动主力：' + recommendedName + remaining + speed : '自动路由就绪';
  }

  function applyDispatchRouting(draft, routing) {
    if (Array.isArray(routing?.candidates) && (!draft.routing || routing.updatedAt == null || (draft.routing.updatedAt ?? 0) <= routing.updatedAt)) {
      draft.routing = routing;
    }
    if (!dispatchBackendAvailable(draft)) draft.plan = null;
  }

  function dispatchBackendAvailable(draft) {
    return draft.backend === 'auto' || dispatchCandidates(draft).some(c => c.id === draft.backend);
  }

  function dispatchCandidates(draft) {
    const included = (draft.routing?.candidates || []).filter(c => c.autoEligible && !c.payPerUse);
    return draft.allowPayPerUse ? [...draft.meteredCandidates, ...included] : included;
  }

  function changeDispatchParameter(draft, name, value) {
    if (draft[name] === value) return;
    draft[name] = value;
    draft.revision += 1;
    draft.plan = null;
    const pending = state.dispatchRequests.get(draft.pending);
    if (pending?.kind === 'preview') finishDispatchRequest(draft.pending, pending);
    if (!draft.pending) draft.message = '';
  }

  function updateDispatchMeteredChoice(draft) {
    changeDispatchParameter(draft, 'allowPayPerUse', draft.meteredCandidates.length > 0 && draft.meteredPreference === true);
  }

  function dispatchAssignments(draft) {
    return draft.waveMode === 'fanout' ? [
      { slot: 'main', brief: draft.mainBrief.trim() },
      { slot: 'review', taskType: 'review', brief: draft.reviewBrief.trim() },
    ] : [{ slot: 'main', brief: draft.prompt.trim() }];
  }

  function submitDispatch(draft, dryRun) {
    if (state.dispatchActive !== draft || draft.pending || draft.acceptedRevision === draft.revision) return;
    const context = draft.goal ? window.hudGoalContext?.() : dispatchTaskContext();
    const assignments = dispatchAssignments(draft);
    if (!sameDispatchTask(context, draft.context)) {
      draft.message = '当前任务已切换，请返回草稿所属任务后操作。';
    } else if (!draft.prompt.trim()) {
      draft.message = '请先输入任务内容。';
    } else if (assignments.some(slot => !slot.brief)) {
      draft.message = '请分别填写主路和复核题面，只填写各自需要的内容。';
    } else if (draft.allowPayPerUse && draft.routeRequest) {
      draft.message = '请等待本机宿主核对按量权限。';
    } else if (!dispatchBackendAvailable(draft)) {
      draft.message = '手选模型当前不可用，请重新选择并预检。';
    } else if (!dryRun && !draft.plan) {
      draft.message = '请先预检当前参数，确认各路模型后再派发。';
    } else {
      const plan = draft.plan;
      draft.plan = null;
      const requestId = dryRun ? requestUUID() : plan.requestId;
      const idempotencyKey = dryRun ? requestUUID() : plan.idempotencyKey;
      const request = {
        draft, requestId, kind: dryRun ? 'preview' : 'dispatch', revision: draft.revision,
        backend: draft.backend, idempotencyKey, plannedBackend: plan?.chosenBackend,
        slots: assignments.map(slot => slot.slot), allowPayPerUse: draft.allowPayPerUse,
        planId: plan?.planId,
        plannedSlots: plan?.lanes.map(({ slot, slotKey, modelId }) => ({ slot, slotKey, modelId })),
      };
      request.timer = setTimeout(() => dispatchUncertain(requestId, request), DISPATCH_REPLY_TIMEOUT);
      draft.pending = requestId;
      draft.message = dryRun ? '正在预检各路模型…' : '正在等待后台受理…';
      state.dispatchRequests.set(requestId, request);
      renderDispatchModal();
      sendDispatchMessage({
        type: 'dispatchTask', requestId, idempotencyKey,
        scope: draft.context.scope, ...(draft.context.threadId ? { threadId: draft.context.threadId } : {}),
        ...(draft.goal ? { goalItemId: draft.goal.itemId, goalVersion: draft.goal.version } : {}),
        title: draft.title.trim(), prompt: draft.prompt.trim(), backend: draft.backend, waveMode: draft.waveMode,
        taskType: 'general', assignments, allowPayPerUse: request.allowPayPerUse,
        dryRun, ...(dryRun ? {} : { planId: plan.planId }),
      });
      return;
    }
    renderDispatchModal();
  }

  function finishDispatchRequest(requestId, request) {
    clearTimeout(request.timer);
    state.dispatchRequests.delete(requestId);
    request.draft.pending = null;
  }

  function dispatchUncertain(requestId, request) {
    const { draft, kind } = request;
    clearTimeout(request.timer);
    if (kind === 'preview') {
      finishDispatchRequest(requestId, request);
      draft.message = '未收到有效预检结果，请重新预检。';
    } else {
      if (request.allowPayPerUse) {
        draft.meteredPreference = false;
        draft.allowPayPerUse = false;
      }
      draft.message = '派单状态未知，请在思维流核查原单。';
    }
    if (state.dispatchActive === draft) renderDispatchModal();
  }

  function receiveDispatchResult(msg) {
    const request = state.dispatchRequests.get(msg.requestId);
    if (!request || request.kind === 'routing') return;
    const { draft, kind, revision, backend } = request;
    const r = msg.result;
    if ((msg.dryRun ?? r?.dryRun) !== (kind === 'preview')) return;
    if (msg.transportError || msg.uncertain || r?.uncertain || typeof r?.ok !== 'boolean' ||
        (r.ok && kind === 'dispatch' && (r.dryRun || !r.run?.id || r.run.id === 'dry-run' || !r.run.chosenBackend || !r.run.status))) {
      dispatchUncertain(msg.requestId, request);
      return;
    }

    finishDispatchRequest(msg.requestId, request);
    if (revision === draft.revision) applyDispatchRouting(draft, r.routing);
    if (kind === 'preview') {
      if (revision !== draft.revision) {
        draft.message = '参数已更改，请重新预检。';
      } else if (!r.ok) {
        draft.message = '预检未通过：' + (r.error || '请检查当前选择。');
      } else if (r.deduplicated || (r.run?.id && r.run.id !== 'dry-run')) {
        draft.message = '已存在原单，请在思维流查看进度。';
      } else if (typeof r.planId !== 'string' || !r.planId || !Array.isArray(r.lanes) || r.lanes.length !== request.slots.length ||
                 !r.lanes.every((lane, i) => lane?.slot === request.slots[i] && lane.backend && lane.modelId &&
                   typeof lane.reason === 'string' && typeof lane.workBrief === 'string' && lane.workBrief.trim() &&
                   (!lane.payPerUse || request.allowPayPerUse)) ||
                 (backend !== 'auto' && r.run?.chosenBackend !== backend) || !dispatchBackendAvailable(draft)) {
        draft.message = '预检未确认所选模型与各路计划，请重新选择或预检。';
      } else {
        draft.plan = {
          planId: r.planId, lanes: r.lanes, requestId: msg.requestId,
          idempotencyKey: request.idempotencyKey, chosenBackend: r.run?.chosenBackend,
        };
        const chosen = dispatchBackendName(r.run?.chosenBackend, draft.routing);
        draft.message = chosen ? '预检主路：' + chosen + '。请核对各路模型后确认。' : '请核对各路模型后确认。';
      }
    } else {
      const run = r.run;
      const chosen = dispatchBackendName(run?.chosenBackend, r.routing || draft.routing);
      const routeChanged = r.ok && request.plannedBackend && run.chosenBackend !== request.plannedBackend;
      const outcomes = Array.isArray(run?.nodes) ? run.nodes.map(node => node?.outcome) : [];
      let status = !r.ok || run.status === 'blocked' || run.status === 'failed'
        ? 'failed' : run.status === 'done' ? 'done' : 'accepted';
      const nodes = draft.goal && status === 'done' && !routeChanged ? dispatchGoalNodes(request, run) : null;
      if ((status === 'done' && draft.goal && !nodes) ||
          (r.ok && (outcomes.includes('unknown') || outcomes.includes('late')))) status = 'unknown';
      draft.message = status === 'failed'
        ? '派单失败：' + (r.error || (chosen ? chosen + ' 执行受阻。' : '请检查当前选择。'))
        : status === 'unknown' ? '执行回执待核，请在思维流核查原单。'
        : status === 'done' ? chosen + ' 已完成。' : '已受理，后台模型：' + chosen + '。可在思维流查看进度。';
      if (routeChanged) draft.message += ' 实际后端与预检不一致，请核查原单。';
      if (status !== 'failed') draft.acceptedRevision = revision;
      if (status === 'done' && !routeChanged && revision === draft.revision) clearDispatchDraft(draft);
      if (draft.goal) {
        const plannedSlots = status === 'accepted' && !routeChanged && revision === draft.revision
          ? acceptedDispatchSlots(request, r) : null;
        publishDispatchGoalResult(request, run?.id || null, status, draft.message, status === 'done' ? nodes : null, plannedSlots);
        if (r.ok && !routeChanged && !run.superseded && !outcomes.includes('late') && !dispatchGoalIdentityDiffers(request, run) &&
            (status === 'accepted' || (status === 'unknown' && run.status === 'done'))) {
          state.dispatchGoalRuns.set(run.id, request);
          if (request.earlyGoalRun?.id === run.id) receiveDispatchGoalRuns([request.earlyGoalRun]);
          request.earlyGoalRun = null;
        }
      }
      if (request.allowPayPerUse) {
        draft.meteredPreference = false;
        draft.allowPayPerUse = false;
      }
    }
    if (state.dispatchActive === draft) renderDispatchModal();
  }

  function clearDispatchDraft(draft) {
    for (const [key, id] of [['title', 'dmTitle'], ['prompt', 'dmPrompt'],
      ['mainBrief', 'dmMainBrief'], ['reviewBrief', 'dmReviewBrief']]) {
      draft[key] = '';
      if (state.dispatchActive === draft) document.getElementById(id).value = '';
    }
    draft.selections.clear();
  }

  function dispatchGoalIdentityDiffers(request, run, requireAll = false) {
    const { scope, threadId, itemId, version } = request.draft.goal;
    return Object.entries({ requestId: request.requestId, scope, threadId, goalItemId: itemId, goalVersion: version })
      .some(([key, expected]) => run[key] == null ? requireAll : String(run[key]) !== String(expected));
  }

  function dispatchGoalNodes(request, run) {
    if (!run?.id || run.status !== 'done' || run.superseded || dispatchGoalIdentityDiffers(request, run, true) ||
        !Array.isArray(run.nodes) || !request.plannedSlots?.length) return null;
    const safeId = value => typeof value === 'string' && /^[\w.:-]{1,128}$/.test(value);
    if (!safeId(run.id)) return null;
    const nodes = [];
    for (const { slot, slotKey, modelId } of request.plannedSlots) {
      if (!safeId(slot) || !safeId(slotKey) || typeof modelId !== 'string' || !/^[\w .:/+-]{1,60}$/.test(modelId)) return null;
      const matching = run.nodes.filter(node => node?.slot === slot || node?.slotKey === slotKey);
      if (matching.length !== 1) return null;
      const [node] = matching;
      const receipt = node.receiptVerified === true ||
        (typeof node.receiptId === 'string' && /^[\w:.-]{1,160}$/.test(node.receiptId));
      if (!receipt || node.runId !== run.id || node.slot !== slot || node.slotKey !== slotKey || node.modelId !== modelId ||
          node.outcome !== 'result' || (node.status != null && node.status !== 'done') ||
          dispatchGoalIdentityDiffers(request, node)) return null;
      nodes.push({ runId: run.id, slotKey, slot, modelId, outcome: 'result' });
    }
    return nodes;
  }

  function acceptedDispatchSlots(request, result) {
    const { run, lanes, planId } = result;
    const planned = request.plannedSlots;
    const confirmed = lanes ?? run.lanes;
    if (!['running','accepted','assigned'].includes(run.status) || run.superseded ||
        dispatchGoalIdentityDiffers(request, run, true) ||
        !request.planId || (planId ?? run.planId) !== request.planId || (run.planId != null && run.planId !== request.planId) ||
        !planned?.length || !Array.isArray(confirmed) || confirmed.length !== planned.length) return null;
    const matches = planned.every(({ slot, slotKey, modelId }) =>
      /^[\w.:-]{1,128}$/.test(slot ?? '') && /^[\w.:-]{1,128}$/.test(slotKey ?? '') &&
      /^[\w .:/+-]{1,60}$/.test(modelId ?? '') &&
      confirmed.filter(lane => lane?.slot === slot && lane.slotKey === slotKey && lane.modelId === modelId).length === 1);
    return matches && new Set(planned.map(lane => lane.slotKey)).size === planned.length ? planned : null;
  }

  function publishDispatchGoalResult(request, runId, status, summary, nodes, plannedSlots) {
    const { scope, threadId, itemId, version } = request.draft.goal;
    window.dispatchEvent(new CustomEvent('hud-goal-result', {
      detail: { scope, threadId, itemId, version, requestId: request.requestId, runId,
        status, summary, ...(nodes ? { nodes } : {}), ...(plannedSlots ? { plannedSlots } : {}) },
    }));
  }

  function receiveDispatchGoalRuns(runs) {
    if (!Array.isArray(runs)) return;
    for (const run of runs) {
      let request = state.dispatchGoalRuns.get(run?.id);
      if (!request) {
        request = state.dispatchRequests.get(run?.requestId);
        if (request?.kind === 'dispatch' && request.draft.goal) {
          const nodes = dispatchGoalNodes(request, run);
          if (nodes) request.earlyGoalRun = { id: run.id, requestId: run.requestId, scope: run.scope,
            threadId: run.threadId, goalItemId: run.goalItemId, goalVersion: run.goalVersion, status: 'done',
            nodes: nodes.map(node => ({ ...node, receiptVerified: true })) };
        }
        continue;
      }
      if (dispatchGoalIdentityDiffers(request, run, true)) continue;
      const hasLate = Array.isArray(run.nodes) && run.nodes.some(node => node?.outcome === 'late');
      if (run.superseded || hasLate || run.status === 'blocked') {
        state.dispatchGoalRuns.delete(run.id);
        if (!run.superseded && !hasLate) {
          const summary = '执行回执待核，请在思维流核查原单。';
          publishDispatchGoalResult(request, run.id, 'unknown', summary);
        }
        continue;
      }
      const nodes = dispatchGoalNodes(request, run);
      if (!nodes) continue;
      state.dispatchGoalRuns.delete(run.id);
      const { draft, revision } = request;
      const summary = '已核实 ' + nodes.length + ' 路执行回稿。';
      if (draft.revision === revision) {
        draft.message = summary;
        clearDispatchDraft(draft);
        if (state.dispatchActive === draft) renderDispatchModal();
      }
      publishDispatchGoalResult(request, run.id, 'done', summary, nodes);
    }
  }

  function dispatchBackendName(id, routing) {
    return routing?.candidates?.find(candidate => candidate.id === id)?.name || id;
  }

  function mountDispatchModal(bd, draft) {
    bd.innerHTML = `
      <div class="dispatch-modal" role="dialog" aria-modal="true" aria-label="后台派单" style="max-height:calc(100vh - 32px);overflow:auto">
        <div class="pop-row">
          <div><div class="pop-title">后台派单</div></div>
          <button type="button" class="icon-btn" id="dmClose" aria-label="关闭派单">✕</button>
        </div>
        <div class="dm-hint" id="dmSource" hidden></div>
        <input type="text" id="dmTitle" aria-label="任务标题" placeholder="任务标题（可留空自动截取）" />
        <textarea id="dmPrompt" aria-label="任务正文" placeholder="描述你想交给后台模型完成的任务…"></textarea>
        <div class="dm-grid">
          <select id="dmBackend" aria-label="后台模型"></select>
          <select id="dmWave" aria-label="执行方式">
            <option value="fanout">1→2 并行扇出并汇聚</option>
            <option value="single">单路直达执行</option>
          </select>
        </div>
        <div class="dm-hint">
          <label><input type="checkbox" id="dmMetered" aria-describedby="dmMeteredHint" /> 允许使用可能按量计费的通道</label>
          <div id="dmMeteredHint"></div>
        </div>
        <fieldset id="dmAssignments" class="dm-grid" style="margin:0;min-width:0">
          <legend>分槽题面</legend>
          <label>主路<textarea id="dmMainBrief" placeholder="只填写主路需要的公开内容" style="min-height:48px"></textarea></label>
          <label>复核<textarea id="dmReviewBrief" placeholder="只填写复核需要的公开内容" style="min-height:48px"></textarea></label>
        </fieldset>
        <ul class="dm-hint" id="dmLanes" hidden></ul>
        <div class="dm-hint" id="dmRoute" hidden></div>
        <div class="dm-hint" id="dmHint" role="status"></div>
        <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:2px">
          <button type="button" class="mini-ghost-btn" id="dmDryRun">仅预检选模</button>
          <button type="button" class="primary-pill-btn" id="dmSubmit">确认派发</button>
        </div>
      </div>
    `;
    const field = id => bd.querySelector('#' + id);
    const source = field('dmSource');
    source.hidden = !draft.goal;
    if (draft.goal) source.textContent = '来源：主题页目标 · ' + (draft.goal.title || draft.goal.itemId);
    const bind = (id, key, type) => {
      const input = field(id);
      input.value = draft[key];
      input.addEventListener(type, () => {
        changeDispatchParameter(draft, key, input.value);
        renderDispatchModal();
      });
    };
    bind('dmTitle', 'title', 'input');
    bind('dmPrompt', 'prompt', 'input');
    bind('dmBackend', 'backend', 'change');
    bind('dmWave', 'waveMode', 'change');
    bind('dmMainBrief', 'mainBrief', 'input');
    bind('dmReviewBrief', 'reviewBrief', 'input');
    field('dmMetered').addEventListener('change', event => {
      if (!draft.routeRequest && draft.meteredCandidates.length && state.dispatchRequests.get(draft.pending)?.kind !== 'dispatch') {
        draft.meteredPreference = event.target.checked;
        updateDispatchMeteredChoice(draft);
      }
      renderDispatchModal();
    });
    field('dmClose').onclick = closeDispatchModal;
    field('dmDryRun').onclick = () => submitDispatch(draft, true);
    field('dmSubmit').onclick = () => submitDispatch(draft, false);
    bd.onclick = event => { if (event.target === bd) closeDispatchModal(); };
    let composing = false;
    const dialog = bd.firstElementChild;
    dialog.addEventListener('focusin', event => {
      if (event.target.matches('input, textarea, select')) draft.focusId = event.target.id;
    });
    dialog.addEventListener('compositionstart', () => { composing = true; });
    dialog.addEventListener('compositionend', () => { composing = false; });
    dialog.addEventListener('keydown', event => {
      if (composing || event.isComposing || event.keyCode === 229 || event.defaultPrevented) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeDispatchModal();
      } else if (event.key === 'Tab') {
        const first = field('dmClose');
        const last = field('dmSubmit');
        if (event.shiftKey ? event.target === first : event.target === last) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        }
      }
    });
    bd.hidden = false;
    renderDispatchModal();
    (field(draft.focusId) || field('dmTitle')).focus({ preventScroll: true });
    for (const [id, selection] of draft.selections) field(id).setSelectionRange(...selection);
  }

  function renderDispatchModal() {
    const draft = state.dispatchActive;
    if (!draft) return;
    const field = id => document.getElementById(id);
    const backend = field('dmBackend');
    const routing = draft.routing;
    const candidates = dispatchCandidates(draft);
    const recommended = candidates.find(c => c.id === routing?.recommended) || candidates[0];
    const unavailable = !dispatchBackendAvailable(draft);
    const options = [
      ['auto', recommended ? '自动优选 · ' + recommended.name + (recommended.payPerUse ? ' · 可能按量计费' : '') : '自动优选'],
      ...candidates.map(candidate => [candidate.id, candidate.name + (candidate.payPerUse ? ' · 可能按量计费' : '') +
        (candidate.reason ? ' · ' + candidate.reason : '')]),
    ];
    if (unavailable) options.push([draft.backend, dispatchBackendName(draft.backend, routing) + ' · 当前不可用']);
    if (backend.dataset.options !== JSON.stringify(options)) {
      backend.replaceChildren(...options.map(([id, label]) => new Option(label, id)));
      backend.dataset.options = JSON.stringify(options);
    }
    if (backend.value !== draft.backend) backend.value = draft.backend;
    const metered = field('dmMetered');
    metered.checked = draft.allowPayPerUse && !draft.routeRequest;
    metered.setAttribute('aria-disabled', String(Boolean(draft.routeRequest || !draft.meteredCandidates.length ||
      state.dispatchRequests.get(draft.pending)?.kind === 'dispatch')));
    field('dmMeteredHint').textContent = draft.routeRequest ? '正在核对本机宿主的按量权限。' :
      draft.meteredCandidates.length ? '派发时仍需本机宿主确认具体型号和本次计费授权。' : '本机宿主未确认可用的按量通道。';
    field('dmAssignments').hidden = draft.waveMode !== 'fanout';

    const lanes = field('dmLanes');
    if (lanes.plan !== draft.plan) {
      lanes.plan = draft.plan;
      lanes.replaceChildren(...(draft.plan?.lanes || []).map(lane => {
        const row = document.createElement('li');
        const title = document.createElement('span');
        title.textContent = lane.slot + ' · ' + (window.__HUD_SLOT_LABEL__?.(lane.slotKey,lane.modelId) || ((lane.modelName || dispatchBackendName(lane.backend, routing)) + ' / ' + lane.modelId)) +
          (lane.payPerUse ? ' · 可能按量计费' : '') + (lane.reason ? ' · ' + lane.reason : '');
        const details = document.createElement('details');
        const summary = document.createElement('summary');
        summary.textContent = '查看本槽将收到的题面';
        const brief = document.createElement('pre');
        brief.style.whiteSpace = 'pre-wrap';
        brief.style.overflowWrap = 'anywhere';
        brief.textContent = lane.workBrief;
        details.append(summary, brief);
        row.append(title, details);
        return row;
      }));
      lanes.hidden = !draft.plan;
    }

    const route = field('dmRoute');
    route.hidden = !unavailable;
    route.textContent = unavailable ? '手选模型当前不可用，请重新选择并预检。' : '';
    const hint = draft.message || (draft.routingError ? '未取得模型列表，可尝试预检。' :
      recommended ? '当前推荐：' + recommended.name : draft.routeRequest ? '正在查询可用后台模型…' : '请选择模型并预检。');
    if (field('dmHint').textContent !== hint) field('dmHint').textContent = hint;
    const cannotRequest = Boolean(draft.pending || unavailable || (draft.allowPayPerUse && draft.routeRequest) ||
      draft.acceptedRevision === draft.revision);
    field('dmDryRun').setAttribute('aria-disabled', String(cannotRequest));
    const confirm = field('dmSubmit');
    confirm.textContent = draft.plan?.lanes.some(lane => lane.payPerUse) ? '确认派发（可能按量计费）' : '确认派发';
    confirm.setAttribute('aria-disabled', String(cannotRequest || !draft.plan));
  }

  /* ---------------- 模块 3：完成态差异着色 + 竖脊流光时间树 ---------------- */
  function jumpToTree(id, mode = 'all') {
    state.treeSearch = '';
    state.treeMode = mode;
    state.revealTreeId=id;
    state.expandedTreeIds.add(id);
    state.selectedId = id;
    setView('tree');
    state.revealTreeId=null;
    const epoch = navigationEpoch;
    requestAnimationFrame(() => {
      if (epoch !== navigationEpoch) return;
      const row = [...document.querySelectorAll('#treeInner [data-tid]')].find(el => el.dataset.tid === id);
      row?.firstElementChild?.scrollIntoView?.({ block:'center' });
      row?.focus({preventScroll:true});
    });
  }
  function brief(value,limit=30) {
    const clean=String(value||'').replace(/https?:\/\/\S+|(?:\.\.\/|\/Users\/)\S+/g,'文件')
      .replace(/^[#>*\s-]+|\*\*|^请(?:你|帮我)?/g,'').replace(/\s+/g,' ').trim();
    if(/^\[Context:|^<reminder>|^\[The \d+ earliest|^Conversation emotion system/i.test(clean))return '处理对话任务';
    if(/^(?:[a-zA-Z_]+=|\/bin\/|bash |cd |python3 |node |bun |<|\{)/.test(clean)){
      if(/test|check|playwright/i.test(clean))return '检查实现与运行结果';
      if(/patch|write|edit/i.test(clean))return '修改项目文件';
      if(/build/i.test(clean))return '构建项目';
      return '执行项目工具';
    }
    const phrase=clean.split(/[。！？；\n]/).map(x=>x.trim()).find(x=>x.length>=4)||clean||'查看任务记录';
    const parts=Array.from(phrase);
    return parts.length>limit?parts.slice(0,limit-1).join('')+'…':phrase;
  }

  const archive={sessions:[],rows:new Map(),activity:new Map(),next:null,started:false,busy:false,error:false};
  const treeFold=new Map(),searchFold=new Map(), limits=new Map();
  function moreHistory(){
    if(archive.busy || (archive.started&&!archive.next&&!archive.error))return;
    archive.busy=true;archive.error=false;
    transport.send({type:'tree-history',cursor:archive.next});
  }
  function acceptHistory(msg){
    archive.busy=false;
    if(msg.error){archive.error=true}
    else{
      if(msg.data.sessions?.length)archive.sessions=[...new Map([...archive.sessions,...msg.data.sessions].map(e=>[e.id,e])).values()];
      for(const e of msg.data.exchanges||[])if(!archive.rows.has(e.id))archive.rows.set(e.id,e);
      for(const e of msg.data.activity||[])if(!archive.activity.has(e.id))archive.activity.set(e.id,e);
      archive.started=true;archive.next=msg.data.next;
    }
    if(state.view==='tree'){
      paintActive();
      const epoch=navigationEpoch;
      if(!archive.error&&state.treeSearch.trim()&&archive.next)setTimeout(()=>{
        if(epoch===navigationEpoch&&state.view==='tree'&&state.treeSearch.trim())moreHistory();
      },50);
    }
  }
  function stamp(ms){
    return ms?new Date(ms).toLocaleString('zh-CN',{hour12:false}):'时间未知';
  }
  // TREE-519. A separate, acyclic projection. Never change the graph or infer
  // a reporting relationship from a timestamp, color, status or model name.
  function projectTime(items,g,q,pass){
    const nodes=new Map(g.nodes.map(n=>[n.id,n])), tasks=new Map(), members=new Map();
    const sources=new Map(), titles=new Map(), aliases=new Map();
    const unique=(m,k,v)=>{if(k)m.set(k,m.has(k)&&m.get(k)!==v?null:v)};
    for(const t of state.data?.tasks||[]){
      titles.set(t.id,t.title);
      for(const id of t.sources||[])unique(sources,id,t.id);
    }
    for(const n of g.nodes){
      unique(aliases,n.id,n.id);unique(aliases,n.sessionId,n.id);
    }
    const resolve=id=>nodes.has(id)?id:aliases.get(id);
    const incoming=new Map(), up=new Map(),down=new Map();
    const add=(m,k,v)=>{if(!m.has(k))m.set(k,new Set());m.get(k).add(v)};
    const link=(a,b)=>{if(a&&b&&a!==b){add(up,b,a);add(down,a,b)}};
    const raw=new Map();
    for(const e of g.edges||[]){
      if(!['parent','reply','exchange','supersedes'].includes(e.kind))continue;
      const a=resolve(e.from),b=resolve(e.to);
      if(!a||!b||a===b)continue;
      link(a,b);
      if(!raw.has(b))raw.set(b,new Map());
      const edges=raw.get(b);
      if(!edges.has(a)||e.kind==='parent')edges.set(a,e.kind);
      if(e.kind==='parent'||e.kind==='reply')add(incoming,b,a);
    }
    const rank=it=>it.stateGroup==='running'?0:it.stateGroup==='attention'?1:2;
    function branch(id,title,kind,it){
      return {id,title,kind,it,children:[],rank:it?rank(it):2,ts:it?.tsMs||0,parents:[],count:it?1:0};
    }
    const explicit=n=>n?.taskId||sources.get(n?.id)||sources.get(n?.sessionId);
    function owner(id){
      const seen=new Set();
      while(id&&!seen.has(id)){
        seen.add(id);
        const t=explicit(nodes.get(id));if(t)return t;
        const p=incoming.get(id);
        if(p?.size!==1)break;
        id=[...p][0];
      }
      return null;
    }
    const hit=new Set(), visible=new Set();
    for(const it of items){
      const n=it.node,e=it.ex,ev=it.event;
      const sid=n?.id||ev?.session||(ev?'alma:'+ev.threadId:e?.from?.sessionId);
      const id=resolve(sid), tid=n?.taskId||e?.taskId||ev?.taskId||owner(id)||sources.get(sid)||
        (state.scope!=='live'&&g.scope===state.scope&&id?state.scope:null);
      const key=JSON.stringify([state.scope,tid||null]);
      const name=titles.get(tid)||tid||'未归组记录';
      if(!tasks.has(key))tasks.set(key,branch('task/'+key,name,'task'));
      const t=tasks.get(key);
      t.known=!!tid;t.ref=tid;
      const x=branch(it.id,n?identity(n).label:ev?.title||e?.summary,n?'member':'record',it);
      x.owner=t;x.sid=id;
      if(n){members.set(id,x);x.parents=[...(raw.get(id)||[])];}
      else{
        if(e){x.sid=resolve(e.from.sessionId);x.target=resolve(e.to.sessionId);
          if(e.replyTo&&archive.rows.has(e.replyTo))link('ex:'+e.replyTo,x.id);
          if(state.selectedId===x.id){link(x.sid,x.id);link(x.id,x.target)}
          else{if(x.sid===state.selectedId)link(x.sid,x.id);if(x.target===state.selectedId)link(x.id,x.target)}
        }else link(id,x.id);
      }
      t.children.push(x);
      if(pass.has(x.id)&&(!q||[it.searchHay,name,tid,x.title,n&&roleOf(n),n?.artifact,e&&identity(e.to).label,stamp(it.tsMs)].join(' ').toLowerCase().includes(q)))hit.add(x.id);
    }
    // A single structural parent owns a join. Other proven edges remain jump targets.
    for(const t of tasks.values()){
      const roots=[];
      for(const x of t.children){
        const candidates=x.kind==='member'?[...(incoming.get(x.id)||[])]:[x.sid];
        const choices=candidates.map(id=>members.get(id)).filter(p=>p&&p.owner===t)
          .sort((a,b)=>b.ts-a.ts||a.id.localeCompare(b.id));
        const p=choices.find(p=>{for(let a=p;a;a=a.parent)if(a===x)return false;return true});
        if(p){p.children.push(x);x.parent=p;x.edge=raw.get(x.id)?.get(p.id)}
        else roots.push(x);
      }
      t.children=roots;
    }
    const order=(a,b)=>a.rank-b.rank||b.ts-a.ts||a.id.localeCompare(b.id);
    function prune(x){
      x.children=x.children.filter(prune).sort(order);
      if(!hit.has(x.id)&&!x.children.length)return false;
      for(const y of x.children){
        x.rank=Math.min(y.rank,x.rank);x.ts=Math.max(x.ts,y.ts);x.count+=y.count;
      }
      visible.add(x.id);return true;
    }
    const groups=[...tasks.values()].filter(prune).sort(order);
    function reach(m){
      const result=new Set(),stack=[state.selectedId];
      while(stack.length){
        const id=stack.pop();if(result.has(id))continue;
        result.add(id);for(const y of m.get(id)||[])stack.push(y);
      }
      return result;
    }
    const ancestors=reach(up), descendants=reach(down);
    // Reciprocal exchanges must not turn every sibling into an ancestor.
    return {groups,nodes,up:ancestors,down:descendants,hit,visible};
  }

  const timeKey=(scope,id)=>JSON.stringify([scope,id]);
  const timeColor=id=>{
    let h=0;for(const ch of id)h=(h*31+ch.codePointAt(0))>>>0;
    return ['#277869','#ae552e','#436c9b','#947028','#397386'][h%5];
  };
  const treeIcons={
    fold:'M7 4l5 5-5 5', search:'M13 8a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 12l4 4',
    flow:'M3 6h4v6H3zM11 2h4v4h-4zM11 12h4v4h-4zM7 9h2V4h2M9 9v5h2',
    rise:'M4 14L14 4M5 4h9v9', return:'M6 4L2 8l4 4M2 8h9a4 4 0 0 1 4 4v2',
    task:'M3 4a1 1 0 1 0 2 0 1 1 0 1 0-2 0M4 5v7q0 2 2 2h3M4 6q0 2 2 2h3M10 8h5m-5 6h5'
  };
  const ti=k=>'<svg aria-hidden="true" viewBox="0 0 18 18" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+treeIcons[k]+'"/></svg>';
  // Time tree: the spoke carries motion, the caption stays legible.
  function timeSignal(kind, id, moving=true){
    if(kind==='record')return '';
    let phase=17;
    for(const char of String(id))phase=(Math.imul(phase,31)+char.codePointAt(0))>>>0;
    const wait=kind==='attention', done=kind==='done', stop=kind==='halt';
    const delay=-((phase*137)%997)/1000*(wait?2.6:1.04);
    const track='<circle cx="8" cy="8" r="6" opacity="'+(wait?'.48':'.22')+'"'+(wait?' stroke-dasharray="1 3.19" stroke-linecap="round"':'')+'/>';
    const mark=done?'<path d="M5 8.2 7.1 10.2 11.2 5.8"/>':stop?'<path d="M8 4.9v3.7m0 2.35v.1"/>':
      '<path d="'+(wait?'M8 2a6 6 0 0 1 5.2 3':'M8 2a6 6 0 0 1 5.2 9')+'"/>';
    return '<svg class="tt-signal tt-'+kind+(moving&&!done&&!stop?' tt-turn':'')+'" aria-hidden="true" focusable="false" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" style="--tt-offset:'+delay.toFixed(3)+'s">'+track+mark+'</svg>';
  }
  const timeAnimations=new Map();
  let timeWatch,timePending=false;
  function timePower(){
    const active=state.view==='tree'&&document.body.dataset.focus==='focus'&&!document.hidden&&effectivePower()==='ac';
    const inner=document.getElementById('treeInner');
    inner?.classList.toggle('tt-on',active);
    // Native side panels can be visible while keyboard focus stays in the host.
    inner?.classList.toggle('tt-signals-on',state.view==='tree'&&!document.hidden&&effectivePower()==='ac');
    if(!active)for(const a of [...timeAnimations.values()])a.finish();
    return active;
  }
  function focusChanged(e){
    const active=!document.hidden && e?.type!=='blur' && (e?.type==='focus'||document.hasFocus());
    document.body.dataset.focus=active?'focus':'blur';
    timePower();
    studio?.refresh();
    for(const svg of document.querySelectorAll('#vflowEdgeLayer, #canvasWorld svg')){
      if(active&&effectivePower()==='ac'&&state.view==='flow')svg.unpauseAnimations?.();else svg.pauseAnimations?.();
    }
  }
  window.addEventListener('focus',focusChanged);
  window.addEventListener('blur',focusChanged);
  document.addEventListener('visibilitychange',focusChanged);
  focusChanged();
  function timeTransition(el,open){
    const old=timeAnimations.get(el);
    if(old){old.reverse();return}
    if(!timePower()||!el.animate)return;
    const container=el.closest('#treeScroll').getBoundingClientRect();
    const bounds=el.getBoundingClientRect();
    if(bounds.top>=container.bottom||bounds.bottom<=container.top){if(!open)renderTree();return}
    el.style.overflow='clip';const anim=el.animate([{height:'0px',opacity:0},{height:el.scrollHeight+'px',opacity:1}],
      {duration:220,easing:'cubic-bezier(.28,.7,.22,1)',direction:open?'normal':'reverse'});
    timeAnimations.set(el,anim);
    anim.oncancel=()=>{el.style.overflow='';timeAnimations.delete(el)};
    anim.onfinish=()=>{el.style.overflow='';timeAnimations.delete(el);if(el.isConnected&&state.view==='tree'&&!timeAnimations.size)renderTree()};
  }
  // Reuse rows by ID and leave unchanged text nodes, selections and editors alone.
  function timePatch(dst,src){
    if(dst.isEqualNode(src))return;
    if(dst.nodeType===3){dst.data=src.data;return}
    for(const a of [...dst.attributes])if(a.name!=='data-seen'&&!src.hasAttribute(a.name))dst.removeAttribute(a.name);
    for(const a of src.attributes)if(dst.getAttribute(a.name)!==a.value)dst.setAttribute(a.name,a.value);
    const keyed=new Map([...dst.children].filter(e=>e.dataset.key).map(e=>[e.dataset.key,e]));
    let cur=dst.firstChild;
    for(const want of [...src.childNodes]){
      const key=want.dataset?.key;
      let got=key?keyed.get(key):cur;
      if(!got||got.nodeName!==want.nodeName||got.dataset?.key!==key){
        dst.insertBefore(want,cur);continue;
      }
      if(got!==cur)(dst.moveBefore||dst.insertBefore).call(dst,got,cur);
      timePatch(got,want);cur=got.nextSibling;
    }
    while(cur){const next=cur.nextSibling;cur.remove();cur=next}
  }
  function timeDetail(it,model){
    if(it.ex){const e=it.ex,kindLabel=e.replyTo?'回信':'发信';return `<div class="tree-source">${esc(kindLabel)} · ${stamp(it.tsMs)} · ${esc(e.from.client)} / ${esc(e.from.sessionId)} → ${esc(e.to.client)} / ${esc(e.to.sessionId)}</div><div class="ev-timeline">
                        <span class="ev-chip">原生状态 ${esc(e.state)}</span>
                        ${e.chain?`<span class="ev-chip">消息链 ${esc(e.chain)} · 第 ${esc(e.count??'—')} 条</span>`:''}
                        ${e.answered!=null?`<span class="ev-chip">answered=${e.answered?'true':'false'} · ${e.replyVerified?'已核对反向回信':e.answered?'已处理，未记录反向回信':'未标记处理'}</span>`:''}
                        ${e.waitsForUser?'<span class="ev-chip">等待用户决定</span>':''}
                        ${e.pickUp?'<span class="ev-chip">原生取件</span>':''}
                        ${e.nativeReason?`<span class="ev-chip">${esc(e.nativeReason)}</span>`:''}
                        ${(e.events || []).map((ev) => `<span class="ev-chip">${stamp(ev.atMs)} · ${esc(ev.state)}${ev.reason ? ' · ' + esc(ev.reason) : ''}</span>`).join('')}
                        ${e.repliedBy?`<span class="ev-chip">${e.replyVerified?'回信':'待核关联'} ${esc(e.repliedBy)}</span>`:''}
                        ${e.replyTo ? `<span class="ev-chip">回复: ${esc(e.replyTo)}</span>` : ''}
                        ${e.taskId ? `<span class="ev-chip">${esc(e.taskId)}</span>` : ''}
                      </div>
                      ${exchangeRail(e)}<div class="ex-full-text">${esc(e.fullText)}</div>
                      <div class="detail-foot">
                        <span class="artifact-chip">${esc(e.id)}</span>
                        <div style="display:flex;gap:5px">
                          <button type="button" class="jump-link-btn" data-jump-chat-ex="${esc(e.id)}">在 HUD 会话打开</button>
                        </div>
                      </div>
  `}
    if(it.node){const n=it.node;return `<div class="tree-source">${esc(n.host)} · ${stamp(it.tsMs)}</div><div class="ex-full-text">${esc(n.actionTitle)} · ${esc(n.summary)}</div>
                    ${usageBoxHtml(n)}
                    <ul class="detail-list">${(n.details || []).map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
                    <div class="detail-foot">
                      <span class="artifact-chip">${esc(n.artifact)}</span>
                      <div style="display:flex;gap:5px">
                        <button type="button" class="jump-link-btn" data-jump-flow="${esc(n.id)}">思维流定位</button>
                        <button type="button" class="jump-link-btn" data-jump-chat-n="${esc(n.id)}">原对话</button>
                      </div>
                    </div>
`}
    const e=it.event;
    return `${stamp(e.at)} · ${esc(e.title)}${e.duration!=null?' · '+esc(e.duration)+' ms':''}${e.total!=null?' · '+fmtNum(e.total)+' tok':''}
              ${e.session?`<br>来源 · ${esc(e.source)} · ${esc(e.session)}<br>${e.usage?'输入 '+fmtNum(e.usage.input||0)+' · 输出 '+fmtNum(e.usage.output||0)+' · 缓存 '+fmtNum(e.usage.read||0):'无用量明细'}<button class="jump-link-btn" data-index="${esc(e.session)}">原会话</button>`:!model.nodes.has('alma:'+e.threadId)?'':`<button class="jump-link-btn" data-jump-flow="${esc('alma:'+e.threadId)}">思维流定位</button>` }`;
  }
  function renderTree(live=false) {
    if(state.data&&!archive.started&&!archive.error)moreHistory();
    const host = document.getElementById('treeInner');
    if (!host) return;
    if(!live)for(const anim of [...timeAnimations.values()])anim.cancel();
    if(live && (timeAnimations.size || document.hidden || host.querySelector('#treeSearchBox')?.composing ||
      (host.contains(document.getSelection()?.anchorNode)&&!document.getSelection().isCollapsed))){
      timePending=true;return;
    }
    timePending=false;
    const g = currentGraph();
    const task=state.data?.tasks?.find(t=>t.id===state.scope);
    const ids=new Set([...(task?.sources||[]),...g.nodes.map(n=>n.sessionId||n.id)]);
    for(const e of state.data?.exchanges||[])archive.rows.set(e.id,e);
    for(const e of state.data?.activity||[])archive.activity.set(e.id,e);
    const exs = [...archive.rows.values()].filter(e=>state.scope==='live'||e.taskId===state.scope||
        (e.parentThread && task?.sources?.includes('alma:'+e.parentThread))||
        (!e.taskId && (ids.has(e.from.sessionId)||ids.has(e.to.sessionId))));
    const q = state.treeSearch.trim().toLowerCase();

    const unified = [];
    // Include records outside the live graph in searches and the history view.
    if(q||state.treeMode==='history'||state.revealTreeId?.startsWith('index:')){
      const current=new Set(g.nodes.map(n=>n.id));
      for(const e of archive.sessions){
        if((current.has(e.id)&&state.treeMode!=='history')||state.scope!=='live'&&!ids.has(e.id)&&e.taskId!==state.scope)continue;
        const event={id:'index:'+e.id,threadId:e.id,title:e.title,at:e.ts,model:e.model||e.source,
          total:e.total,source:e.source,session:e.id,taskId:e.taskId,usage:e.usage};
        unified.push({kind:'event',id:event.id,event,tsMs:e.ts,stateGroup:'record',color:'var(--accent)',
          searchHay:[e.id,e.title,e.model,e.source,e.taskId].join(' ').toLowerCase()});
      }
    }
    for (const ex of exs) {
      const stCls=phaseOf(ex)[0];
      unified.push({
        kind: 'exchange', id: `ex:${ex.id}`, tsMs: ex.sentAtMs || 0, time: ex.timeLabel,
        stateGroup: stCls,
        color: isDark() ? ex.from.darkColor : ex.from.lightColor,
        searchHay: `${ex.id} ${ex.replyTo||""} ${ex.chain||""} ${ex.state} ${ex.stateLabel} ${ex.from.modelName} ${ex.to.modelName} ${ex.summary} ${ex.fullText} ${ex.taskId || ''}`.toLowerCase(),
        ex,
      });
    }
    for (const n of g.nodes) {
      const stCls = isDoneStatus(n.status) ? 'done' : n.status==='running' ? 'running' : 'attention';
      unified.push({
        kind: 'node', id: n.id, tsMs: n.tsMs || 0, time: (n.time||'').slice(0, 5),
        stateGroup: stCls,
        color: nodeColor(n),
        searchHay: `${n.modelName} ${n.actionTitle} ${n.summary} ${(n.details || []).join(' ')}`.toLowerCase(),
        node: n,
      });
    }
    for(const event of archive.activity.values()){
      const sid='alma:'+event.threadId;
      if(state.scope!=='live' && !ids.has(sid))continue;
      const n=g.nodes.find(x=>x.id===sid);
      unified.push({kind:'event',id:event.id,tsMs:event.at,stateGroup:event.failed?'attention':'record',
        color:n?nodeColor(n):'var(--accent)',event,searchHay:(event.model+' '+event.title).toLowerCase()});
    }
    unified.sort((a, b) => (b.tsMs || 0) - (a.tsMs || 0));

    const doneTotal = unified.filter((it) => it.stateGroup === 'done').length;
    const runTotal = unified.filter((it) => it.stateGroup === 'running').length;
    const exTotal = unified.filter((it) => it.kind === 'exchange').length;

    const filtered = unified.filter((it) => {
      if(state.treeMode==='history'&&!it.event?.session)return false;
      if (state.treeMode === 'exchange' && it.kind !== 'exchange') return false;
      if (state.treeMode === 'done' && it.stateGroup !== 'done') return false;
      if (state.treeMode === 'running' && it.stateGroup !== 'running') return false;
      if (state.treeMode==='attention'&&it.stateGroup!=='attention')return false;
      return true;
    });

    const model=projectTime(unified,g,q,new Set(filtered.map(x=>x.id)));
    const scope=state.scope,mode=state.treeMode,scroll=host.parentElement;
    const folds=q?searchFold:treeFold, reveal=state.revealTreeId;
    const byId=new Map(), force=new Set();
    const index=(x,p)=>{
      byId.set(x.id,x);
      if(p)x.navParent=p;
      if(reveal===x.id)for(let a=x;a;a=a.navParent)force.add(a.id);
      x.children.forEach(y=>index(y,x));
    };
    model.groups.forEach(t=>index(t,null));
    // Keep a changed status from hiding the selected item during an incremental update.
    if(live){
      for(const el of [host.querySelector('.tt-row.chosen'),document.activeElement?.closest?.('.tt-row')]){
        for(let p=byId.get(el?.dataset.tid);p?.navParent;p=p.navParent)force.add(p.id);
      }
    }
    const key=x=>timeKey(scope,[mode,x.id]);
    // Reveal both upstream paths even if the secondary branch was already finished.
    if(state.selectedId&&byId.has(state.selectedId)){
      for(const id of model.up)for(let p=byId.get(id)?.navParent;p;p=p.navParent)p.route=true;
    }
    const doneKey=x=>'past/'+key(x);
    const expanded=x=>folds.get(key(x))??(x.route||(x.rank<2&&(x.kind==='task'||x.children.some(y=>y.rank<2)))||!!q||mode!=='all');
    const path=state.selectedId && byId.get(state.selectedId);
    const statusText=(x)=>{
      const i=x.it;
      if(!i)return '';
      const label=i.ex?phaseOf(i.ex)[1]:i.node?.statusLabel||(i.event?.failed?'失败':'记录');
      const stopped=i.event?.failed||['unknown','uncertain','failed','refused','cancelled','error','stopped','offline','disconnected'].includes(i.ex?.state||i.node?.status)||/失败|拒绝|取消|未知|断开|失联|已停止/.test(label);
      const kind=stopped?'halt':i.stateGroup;
      return '<span class="tt-state '+i.stateGroup+'">'+timeSignal(kind,i.id)+esc(label)+'</span>';
    };
    const img=n=>'<img width="24" height="24" alt="" class="'+(n.monoIcon?'mono-icon':'')+'" src="'+esc(avatarSrc(n.avatarKey))+'">';
    const name=n=>esc(identity(n).label);
    const join=(x)=>{
      if(!x.parents.length)return '';
      const multi=x.parents.length>1;
      const refs=x.parents.filter(([p])=>multi||x.parent?.id!==p);
      return refs.length?'<div class="tt-links">'+(multi?'汇合 · ':'')+refs.map(([id,kind])=>{
        const n=model.nodes.get(id);
        return '<button data-jump-flow="'+esc(id)+'" title="在全景图定位 '+name(n)+'">'+
          ({parent:'来自',reply:'回复',exchange:'互发自',supersedes:'更新关联'}[kind])+' '+name(n)+'</button>';
      }).join('')+'</div>':'';
    };
    function draw(x,depth,pos,size,last,connected=true){
      const i=x.it,n=i?.node,e=i?.ex,ev=i?.event;
      const id=esc(x.id), root=!i, kids=x.children, has=kids.length>0;
      if(reveal&&force.has(x.id)){
        folds.set(key(x),true);folds.set(doneKey(x),true);
      }else if(live&&kids.some(y=>force.has(y.id))&&folds.get(key(x))!==false){
        folds.set(key(x),true);
        if(kids.some(y=>y.rank===2&&force.has(y.id))&&folds.get(doneKey(x))!==false)folds.set(doneKey(x),true);
      }
      const open=has&&expanded(x), detail=!root&&state.expandedTreeIds.has(x.id);
      const selected=x.id===state.selectedId;
      const active=selected?' chosen':!path?'':model.up.has(x.id)?' before':model.down.has(x.id)?' after':'';
      const label=root?x.title:n?identity(n).label:e?identity(e.from).label+' → '+identity(e.to).label:ev.model||'进度记录';
      const when=i?.tsMs?new Date(i.tsMs).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false}):'—';
      const attrs='data-tid="'+id+'" role="treeitem" aria-level="'+depth+'" aria-posinset="'+pos+'" aria-setsize="'+size+'" aria-selected="'+selected+'" aria-label="'+esc([label,n?.actionTitle||e?.summary||ev?.title,n?.statusLabel||e?.stateLabel,root?'':stamp(i.tsMs)].filter(Boolean).join('，'))+'"';
      const fold=has?'<button tabindex="-1" aria-label="'+(open?'收起':'展开')+'分支" class="tt-fold" data-fold="'+id+'" aria-expanded="'+open+'">'+ti('fold')+'</button>':'<i class="tt-stop"></i>';
      const summary=n?(x.parent?'':roleOf(n)):e?(e.replyTo?'回传':'派发'):ev?.source||'进度';
      const title=n?.actionTitle||e?.summary||ev?.title||'';
      const display=e?'<span>'+name(e.from)+'</span> → <span>'+name(e.to)+'</span>':esc(label);
      const needs=kids.filter(c=>c.rank===1).length, busy=kids.filter(c=>c.rank===0).length;
      const badges=has&&!open?'<span class="studio-group'+(needs?' warn':'')+'">'+kids.length+' 路'+(busy?' · '+busy+' 活跃':'')+(needs?' · '+needs+' 待看':'')+'</span>':'';
      const line=root?'<b>'+esc(x.title)+'</b><small>'+x.count+' 项</small>'+badges:
        (n?img(n):e?img(e.from):'')+'<b>'+display.replace(/ #(?=\d+)/g,'&nbsp;#')+'</b>'+statusText(x)+badges;
      const metrics=n? (Number.isFinite(n.tokens?.total)?fmtNum(n.tokens.total)+' tok':'— tok')+
        (Number.isFinite(n.speed?.value)?'　'+(n.speed.live?'':'均 ')+esc(n.speed.value)+' tok/s':''):'';
      const parentName=x.parent?.it?.node&&identity(x.parent.it.node).label;
      const parentTag=parentName?.match(/#\d+$/)?.[0]||parentName;
      const hint=!root&&!x.parent&&!x.owner?.known?'关系待核':
        n&&parentTag?(x.parents.length>1?'汇合 '+x.parents.length+' 路':(x.edge==='reply'?'回复 ':'派自 ')+parentTag):'';
      const isReturn=e?.replyTo||x.edge==='reply';
      const loc=q&&i&&model.hit.has(x.id)?'<button class="tt-locate" data-locate="'+id+'">返回原位置</button>':'';
      const sub=root?'':'<div class="tt-desc">'+esc(title)+'</div><div class="tt-info">'+
        '<time title="'+esc(stamp(i.tsMs))+'">'+when+'</time>'+
        (summary?'<span>'+esc(summary)+'</span>':'')+(metrics?'<span title="节点记录，顶部显示当前聊天累计">'+(x.parent?'':'节点 ')+metrics+'</span>':'')+
        (hint?'<span>'+esc(hint)+'</span>':'')+(depth>3&&n?'<span>第 '+depth+' 层</span>':'')+'</div>';
      // The elbow signals hierarchy. The text and arrow identify the real endpoints.
      const arrow=connected&&!root?'<svg class="tt-arm" aria-hidden="true" height="26" width="16">'+
        '<path d="M1.5 0 V12 Q1.5 19 8.5 19 H10"/>'+
        '</svg>':'';
      const jump=root&&x.known&&x.children.some(c=>c.it?.node)?'<button class="tt-map" title="查看任务全景" aria-label="查看任务全景" data-jump-flow="'+esc(x.children.find(c=>c.it?.node).id)+'">'+ti('flow')+'</button>':n||x.sid||x.target?'<button class="tt-map" data-jump-flow="'+esc(n?.id||x.sid||x.target)+'" aria-label="在全景图定位 '+esc(label)+'" title="全景图">'+ti('flow')+'</button>':'';
      const heading='<div class="tt-line">'+arrow+fold+'<div class="tt-main">'+
        '<button tabindex="-1" class="tt-title" '+(root?'data-fold':'data-ttoggle')+'="'+id+'" aria-expanded="'+(root?open:detail)+'">'+
        '<span class="tt-name">'+line+'</span>'+sub+'</button>'+join(x)+loc+'</div>'+jump+'</div>';
      const info=detail?'<div class="tt-detail" data-key="detail">'+(n&&parentName?'<div class="tt-route">'+esc(roleOf(n))+' · '+(x.parents.length>1?'汇合自 '+x.parents.map(([p])=>name(model.nodes.get(p))).join('、'):(x.edge==='reply'?'回复 ':'接自 ')+esc(parentName))+'</div>':'')+timeDetail(i,model)+'</div>':'';
      let children='';
      if(open){
        const pastIndex=kids.findIndex(y=>y.rank===2);
        const hide=mode==='all'&&!q&&pastIndex>0&&kids.length>pastIndex;
        const showPast=folds.get(doneKey(x))??!!x.route;
        const count=hide&&!showPast?pastIndex:kids.length;
        let limit=limits.get(key(x))||24;
        const needed=kids.reduce((max,y,k)=>force.has(y.id)?k+1:max,0);
        if(needed>limit){limit=needed;limits.set(key(x),limit)}
        const shown=kids.slice(0,Math.min(limit,count));
        children=shown.map((y,j)=>draw(y,depth+1,j+1,kids.length,j===shown.length-1,root?x.known:true)).join('');
        if(count>limit)children+='<button class="tt-more" data-more="'+id+'">再显示 '+Math.min(24,count-limit)+' 条 · 余 '+(count-limit)+'</button>';
        if(hide)children+='<button class="tt-more" data-past="'+id+'" aria-expanded="'+showPast+'">'+(showPast?'收起':'展开')+'已结束与记录 · '+(kids.length-pastIndex)+'</button>';
      }
      const color=root?' style="--branch:'+timeColor(x.ref||x.id)+'"':'';
      return '<div data-key="row/'+id+'" class="tt-wrap '+x.kind+(last?' last':'')+(depth>=4?' capped':'')+(depth>=3?' limit':'')+(isReturn?' returning':'')+(!connected?' unlinked':'')+'"'+color+'>'+
        '<div class="tt-row'+active+(i?.stateGroup==='running'?' active':'')+'" '+attrs+' tabindex="-1" '+(has?'aria-expanded="'+open+'"':'')+'>'+heading+info+
        '<div class="tt-kids" data-key="kids" role="group"'+(open?'':' hidden')+'>'+children+'</div></div></div>';
    }
    const groups=model.groups;
    const count=unified.filter(it=>it.stateGroup==='attention').length;
    const bar=new Map();
    for(const n of g.nodes)if(Number.isFinite(n.tokens?.total)){
      const label=identity(n).name.replace(/ #\d+$/,'');
      bar.set(label,(bar.get(label)||0)+n.tokens.total);
    }
    const modes=[['all','全部',unified.length],['running','执行中',runTotal],['attention','待处理',count],['done','已完成',doneTotal],['exchange','互发',exTotal],['history','历史会话',archive.sessions.length]];
    const oldFocus=document.activeElement,wasIn=host.contains(oldFocus);
    const anchorTop=scroll.getBoundingClientRect().top;
    // Hit-test the viewport first; avoid forcing layout for every previous row.
    const bounds=scroll.getBoundingClientRect();
    const atTop=document.elementFromPoint?.(bounds.left+bounds.width*.5,anchorTop+3)?.closest('.tt-line,.tt-detail');
    const anchor=!reveal&&scroll.scrollTop>5&&(atTop&&host.contains(atTop)?atTop:[...host.querySelectorAll('.tt-line,.tt-detail')].find(el=>el.getBoundingClientRect().bottom>anchorTop));
    const anchorId=anchor&&anchor.parentElement.dataset.tid, y=anchor&&anchor.parentElement.getBoundingClientRect().top;
    const fallbackTop=scroll.scrollTop;
    const prev=host.querySelector('.tt-row[tabindex="0"]')?.dataset.tid;
    const held=oldFocus?.closest?.('.tt-row')?.dataset.tid;
    if(anchorId)for(let p=byId.get(anchorId);p?.navParent;p=p.navParent)force.add(p.id);
    const tmp=host.cloneNode(false);
    tmp.innerHTML=`<div class="tt-tools" data-key="tools">
      <select id="ttScope" aria-label="任务范围"><option value="live">全部任务</option>${(state.data?.tasks||[]).map(t=>`<option value="${esc(t.id)}">${esc(t.title||t.id)}</option>`).join('')}</select>
      <label>${ti('search')}<input id="treeSearchBox" aria-label="搜索全部记录" type="search" placeholder="搜索记录"></label>
      <button id="treeExpandAll" title="展开全部分支与详情">展开</button><button id="treeCollapseAll">收起</button>
    </div>
    <div class="tt-stats" data-key="stats"><select id="ttFilter" aria-label="筛选记录">${modes.map(([m,l,num])=>`<option value="${m}" data-tm="${m}">${l} ${num}</option>`).join('')}</select>
    <button data-tm="running" aria-pressed="${mode==='running'}">${timeSignal('running','total',runTotal>0)}执行中 ${runTotal}</button>
    <button data-tm="attention" aria-pressed="${mode==='attention'}">${timeSignal('attention','pending',count>0)}待处理 ${count}</button>
    <button id="ttUsage" aria-expanded="${!!host.querySelector('#ttTotals:not([hidden])')}">用量</button></div>
    <div id="ttTotals" data-key="totals" ${host.querySelector('#ttTotals:not([hidden])')?'':'hidden'}>任务总计 ${fmtNum(g.totalTokens)} tok · 峰值 ${esc((scope==='live'?state.data?.liveTelemetry?.peakTokPerSec:g.peakSpeed)??'—')} tok/s · 已完成 ${doneTotal}
    ${[...bar].map(([name,v])=>`<div>${esc(name)}　${fmtNum(v)} tok</div>`).join('')}</div>
    <div class="tt-history" data-key="history">${archive.busy?'载入中…':archive.error||archive.next?`<button data-older>${archive.error?'重试读取':'载入更早记录'}</button>`:'已到最早记录'}${q?' · 命中 '+model.hit.size+' 条':''}</div>
    <div role="tree" aria-label="任务、分工与记录" data-key="tree">${groups.map((t,j)=>draw(t,1,j+1,groups.length,true)).join('')||'<p>没有匹配记录</p>'}</div>`;
    studio?.tree(filtered,[scope,mode,q].join("|"),live);
    timePatch(host,tmp);
    const box=host.querySelector('#treeSearchBox');
    if(!box.composing&&box.value!==state.treeSearch)box.value=state.treeSearch;
    host.querySelector('#ttScope').value=scope;host.querySelector('#ttFilter').value=mode;
    const find=id=>id?host.querySelector('[data-tid="'+CSS.escape(id)+'"]'):null;
    const row=find(reveal)||find(prev)||find(state.selectedId)||host.querySelector('.tt-row');
    if(row)row.tabIndex=0;
    if(wasIn&&document.activeElement!==oldFocus&&held)(find(held)||row)?.focus({preventScroll:true});
    if(anchorId&&find(anchorId))scroll.scrollTop+=find(anchorId).getBoundingClientRect().top-y;
    else if(live&&!reveal&&fallbackTop>5)scroll.scrollTop=fallbackTop;
    if(!timeWatch&&typeof IntersectionObserver!=='undefined'){
      timeWatch=new IntersectionObserver(entries=>{for(const x of entries)x.target.toggleAttribute('data-seen',x.isIntersecting)}, {root:scroll});
    }
    const monitors=new Set(host.querySelectorAll('.active>.tt-line'));
    for(const ring of host.querySelectorAll('.tt-state .tt-turn')){
      const line=ring.closest('.tt-line');
      if(line)monitors.add(line);
    }
    for(const el of host._monitored||[])if(!monitors.has(el)){
      timeWatch?.unobserve(el);el.removeAttribute('data-seen');
    }
    for(const el of monitors){
      if(!timeWatch)el.setAttribute('data-seen','');
      else if(!host._monitored?.has(el))timeWatch.observe(el);
    }
    host._monitored=monitors;
    timePower();
    function focus(id){
      const el=find(id);
      if(!el)return;
      host.querySelector('.tt-row[tabindex="0"]')?.setAttribute('tabindex','-1');
      el.tabIndex=0;el.focus({preventScroll:true});el.firstElementChild.scrollIntoView({block:'nearest'});
    }
    function fold(id){
      document.querySelector('.studio-guide')?.setAttribute('hidden','');
      const x=byId.get(id),el=find(id);
      if(!x?.children.length||!el)return;
      const open=!expanded(x), panel=el.lastElementChild;
      folds.set(key(x),open);
      if(timeAnimations.has(panel)){el.setAttribute('aria-expanded',String(open));el.querySelector('.tt-fold').setAttribute('aria-expanded',String(open));timeTransition(panel,open);return}
      if(open||!timePower()){renderTree();if(open)timeTransition(find(id).lastElementChild,true)}
      else {el.setAttribute('aria-expanded','false');el.querySelector('.tt-fold').setAttribute('aria-expanded','false');timeTransition(panel,false)}
    }
    function select(id){
      state.selectedId=id;
      const set=state.expandedTreeIds;
      if(set.has(id))set.delete(id);else set.add(id);
      // Show the other inputs of a merge, even after a manual collapse.
      const join=byId.get(id);
      if(join?.parents.length>1)for(const [parent] of join.parents){
        for(let p=byId.get(parent);p?.navParent;p=p.navParent){
          const a=p.navParent;
          folds.set(key(a),true);folds.set(doneKey(a),true);
          limits.set(key(a),Math.max(limits.get(key(a))||24,a.children.indexOf(p)+1));
        }
      }
      renderTree();focus(id);
    }
    const filter=m=>{state.treeMode=m;searchFold.clear();scroll.scrollTop=0;renderTree()};
    box.oncompositionstart=()=>box.composing=true;
    box.oncompositionend=()=>{box.composing=false;box.oninput({})};
    box.oninput=e=>{
      if(e.isComposing||box.composing)return;
      state.treeSearch=box.value;searchFold.clear();scroll.scrollTop=0;
      if(state.treeSearch.trim()&&archive.next)moreHistory();
      renderTree();
    };
    host.querySelector('#ttFilter').onchange=e=>filter(e.target.value);
    host.querySelector('#ttScope').onchange=e=>{
      state.scopeChosen=true;state.scope=e.target.value;state.scopeRev=0;state.activeGraph=null;
      state.selectedId=null;state.selectedSession='';state.filterModelKey=null;state.statusFilter='all';state._didFitCanvas=false;
      state.treeSearch='';state.treeMode='all';scroll.scrollTop=0;mountGoals();
      transport.send({type:'setScope',scope:state.scope});
    };
    host.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;
      const d=b.dataset;
      if(d.fold){focus(d.fold);fold(d.fold);return}
      if(d.locate){pushPosition();jumpToTree(d.locate,d.locate.startsWith('index:')?'history':'all');return}
      if(d.ttoggle){select(d.ttoggle);return}
      if(d.tm)return filter(mode===d.tm?'all':d.tm);
      if(d.past){const k=doneKey(byId.get(d.past));folds.set(k,b.getAttribute('aria-expanded')!=='true');renderTree();return}
      if(d.more){const k=key(byId.get(d.more));limits.set(k,(limits.get(k)||24)+24);renderTree();return}
      if(d.older!==undefined){moreHistory();renderTree();return}
      if(b.id==='ttUsage'){const t=host.querySelector('#ttTotals');t.hidden=!t.hidden;b.setAttribute('aria-expanded',String(!t.hidden));return}
      if(b.id==='treeExpandAll'||b.id==='treeCollapseAll'){
        const expand=b.id==='treeExpandAll';
        for(const x of byId.values()){
          folds.set(key(x),expand);folds.set(doneKey(x),expand);
          if(expand&&x.it)state.expandedTreeIds.add(x.id);
        }
        if(!expand)state.expandedTreeIds.clear();
        renderTree();return;
      }
      if(d.index)return jumpToHudChat({sessionId:d.index});
      if(d.jumpChatEx){const m=archive.rows.get(d.jumpChatEx);if(m)jumpToHudChat({sessionId:m.from.sessionId,taskId:m.taskId||''});return}
      if(d.jumpChatN){const n=model.nodes.get(d.jumpChatN);if(n)jumpToHudChat({sessionId:n.sessionId||'',taskId:n.taskId||'',eventId:n.eventId||''});return}
      if(d.jumpFlow){
        pushPosition();state.selectedId=d.jumpFlow;state.filterModelKey=null;state.statusFilter='all';
        state.flowLayout='canvas';state.userPinnedLayout=true;state.foldDone=false;
        setView('flow');focusCanvasStage('',d.jumpFlow);
        document.querySelector('#nodeLayer [data-id="'+CSS.escape(d.jumpFlow)+'"]')?.focus({preventScroll:true});
      }
    };
    host.onfocusin=e=>{
      const el=e.target.closest('.tt-row');
      if(el){host.querySelector('.tt-row[tabindex="0"]')?.setAttribute('tabindex','-1');el.tabIndex=0}
    };
    host.onkeydown=e=>{
      if(e.isComposing||!e.target.matches('.tt-row'))return;
      const el=e.target,id=el.dataset.tid,x=byId.get(id);
      const list=[...host.querySelectorAll('.tt-row')].filter(r=>!r.parentElement.closest('[aria-expanded=false]')),at=list.indexOf(el);
      const go=i=>focus(list[i]?.dataset.tid);
      switch(e.key){
        case 'ArrowUp':go(at-1);break;
        case 'ArrowDown':go(at+1);break;
        case 'Home':go(0);break;
        case 'End':go(list.length-1);break;
        case 'ArrowRight':if(x.children.length){if(!expanded(x))fold(id);else if(list[at+1]?.closest('.tt-wrap')?.parentElement===el.lastElementChild)go(at+1)}break;
        case 'ArrowLeft':if(x.children.length&&expanded(x))fold(id);else focus(x.navParent?.id);break;
        case ' ':case 'Enter':if(x.it)select(id);else fold(id);break;
        case 'Escape':if(q){pushPosition();jumpToTree(id,id.startsWith('index:')?'history':'all')}break;
        default:return;
      }
      e.preventDefault();e.stopPropagation();
    };
  }
  function resumeTime(){
    if(timePending&&!document.hidden&&state.view==='tree')renderTree(true);
  }
  document.addEventListener('selectionchange',resumeTime);
  document.addEventListener('visibilitychange',resumeTime);

  /* ---------------- 模块 4：用量统计大屏（左模型卡片 + 右图表 & 可点击会话/群聊卡片） ---------------- */
  function requestStats() {
    lastStats=Date.now();
    state.statsLoading = true;
    transport.send({
      type: 'getStats',
      range: state.statsRange,
      agent: state.statsAgent,
      excludeCache: state.statsExcludeCache,
    });
  }

  function sparklineSvg(vals, strokeColor = 'var(--mute)') {
    if (!Array.isArray(vals) || vals.length < 2) return '';
    const W = 160, H = 26, pad = 2;
    const max = Math.max(1, ...vals);
    const pts = vals.map((v, i) => {
      const x = pad + (i / (vals.length - 1)) * (W - pad * 2);
      const y = H - pad - ((v || 0) / max) * (H - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    return `<svg class="kpi-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
      <polyline fill="none" stroke="${strokeColor}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" points="${pts.join(' ')}" opacity="0.72"/>
    </svg>`;
  }

  function renderStats() {
    const host = document.getElementById('statsInner');
    if (!host) return;
    const meterExpanded=host.querySelector('#statsMeter details')?.open;
    const st = state.statsData;
    const k = st?.kpis;
    const hm = st?.heatmap;
    const buckets = st?.buckets || [];
    const topModels = st?.topModels || [];
    const providers = st?.providers || [];
    const recentCards = st?.recentCards || [];
    const tel = state.data?.liveTelemetry || st?.liveTelemetry;

    const TW = 600, TH = 190, padT = 18, padB = 8;
    const maxB = Math.max(1, st?.peakBucketTokens || 1);
    const barGap = buckets.length > 20 ? 3 : 6;
    const stepW = buckets.length ? TW / buckets.length : TW;
    const barW = Math.max(3, stepW - barGap);
    const modelColorMap = new Map(topModels.map((m) => [m.id, m.color]));
    const barsSvg = buckets.map((b, i) => {
      const x = i * stepW + barGap / 2;
      let y = TH - padB;
      const entries = Object.entries(b.byModel || {}).filter(([, v]) => v > 0).sort((a, c) => c[1] - a[1]);
      if (!entries.length && b.total > 0) {
        const h = (b.total / maxB) * (TH - padT - padB);
        return `<rect x="${x.toFixed(1)}" y="${(y - h).toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(2, h).toFixed(1)}" rx="2.5" fill="#d97757"><title>${esc(b.label)}: ${fmtCompact(b.total)}</title></rect>`;
      }
      return entries.map(([mid, val], j) => {
        const h = (val / maxB) * (TH - padT - padB);
        if (h < 0.8) return '';
        y -= h;
        const fill = modelColorMap.get(mid) || (j === 0 ? '#0e7a65' : j === 1 ? '#3057bf' : '#d97757');
        return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${fill}"><title>${esc(b.label)} · ${esc(mid.split(':').pop())}: ${fmtCompact(val)}</title></rect>`;
      }).join('');
    }).join('');

    const totalProvTok = providers.reduce((s, p) => s + p.tokens, 0) || 1;
    let offset = 0;
    const donutCircles = providers.filter((p) => p.tokens > 0).map((p) => {
      const frac = p.tokens / totalProvTok;
      const c = isDark() ? p.darkColor : p.lightColor;
      const len = frac * 1000;
      const seg = `<circle cx="66" cy="66" r="50" fill="none" stroke="${c}" stroke-width="14" pathLength="1000" stroke-dasharray="${len.toFixed(1)} 1000" stroke-dashoffset="${(-offset * 1000).toFixed(1)}" transform="rotate(-90 66 66)"/>`;
      offset += frac;
      return seg;
    }).join('');

    const activeName = state.statsAgent === 'all' ? '全部模型' : (providers.find((p) => p.id === state.statsAgent)?.name || state.statsAgent);

    host.innerHTML = `
      <div class="stats-topbar">
        <div class="stats-title-group">
          <h2>用量与额度总览</h2>${state.scope!=='live'?`<div class="scope-caption">当前群聊 · ${esc(brief(currentGraph().title))} · ${fmtCompact(currentGraph().totalTokens)} tok　下方为全局账本</div>`:''}
          <span class="stats-live-badge num">${tel?.peakTokPerSec ? `实时峰值 ${tel.peakTokPerSec} tok/s` : '实时账本已连接'}</span>
        </div>
        <div class="stats-controls-right">
          <select class="stats-sel" id="statsTokMode" aria-label="Token 口径">
            <option value="0"${!state.statsExcludeCache ? ' selected' : ''}>全部 Token</option>
            <option value="1"${state.statsExcludeCache ? ' selected' : ''}>不含缓存读取</option>
          </select>
          <div class="stats-range-seg">
            ${[['today', '今天'], ['7d', '7 天'], ['30d', '30 天'], ['90d', '90 天'], ['1y', '一年']].map(([r, l]) =>
              `<button type="button" class="sr-btn${state.statsRange === r ? ' is-active' : ''}" data-srange="${r}">${l}</button>`
            ).join('')}
          </div>
        </div>
      </div>

      <section id="statsMeter" class="num">
        <div class="meter-head"><b>当前聊天</b><span data-meter="state"></span><span class="meter-unit">与桌面同步</span></div>
        ${trendMarkup()}
      </section>
      ${state.statsLoading && !st ? '<div class="empty-state">正在读取 Agent HUD 账本统计数据…</div>' : `
      <!-- 5 KPI 微折线大卡 -->
      <div class="kpi-grid">
        <div class="kpi-card">
          <span class="kpi-label">Token（${esc(activeName)}）</span>
          <strong class="kpi-value num" title="${k ? Number(k.totalTokens).toLocaleString() : 0} Token">${k ? fmtCompact(k.totalTokens) : '—'}</strong>
          <span class="kpi-sub num">${k ? `日均 ≈ ${fmtCompact(k.avgTokensPerDay)}` : ''}</span>
          ${sparklineSvg(k?.tokensSpark, '#0e7a65')}
        </div>
        <div class="kpi-card">
          <span class="kpi-label">按 API 价格折合</span>
          <strong class="kpi-value num">${k && (!k.unpricedTokens || k.apiCostUSD) ? fmtMoney(k.apiCostUSD) : '—'}</strong>
          <span class="kpi-sub num">${k?.unpricedTokens ? `未定价 ${Number(k.unpricedTokens).toLocaleString()} Token` : k ? `日均 ≈ ${fmtMoney(k.avgCostPerDay)}` : ''}</span>
          ${sparklineSvg(k?.costSpark, '#ab5140')}
        </div>
        <div class="kpi-card">
          <span class="kpi-label">订阅回本</span>
          <strong class="kpi-value num">${k?.planReturnMultiple ? `${k.planReturnMultiple}×` : '—'}</strong>
          <span class="kpi-sub num">${k?.unpricedTokens && !k.apiCostUSD ? '缺少价格数据' : k?.planMonthlyUSD ? `$${k.planMonthlyUSD} 订阅换来 ${fmtMoney(k.planSavedUSD)}` : "未设置订阅价格"}</span>
          ${sparklineSvg(k?.planSpark, '#3057bf')}
        </div>
        <div class="kpi-card">
          <span class="kpi-label">会话</span>
          <strong class="kpi-value num">${k ? fmtNum(k.sessionCount) : '—'}</strong>
          <span class="kpi-sub num">${k ? `日均 ≈ ${k.avgSessionsPerDay}` : ''}</span>
          ${sparklineSvg(k?.sessionSpark, '#b45309')}
        </div>
        <div class="kpi-card">
          <span class="kpi-label">缓存命中率</span>
          <strong class="kpi-value num">${k ? `${k.cacheHitRate}%` : '—'}</strong>
          <span class="kpi-sub num">${k ? `${fmtCompact(k.cacheReadTokens)} 从缓存读取` : ''}</span>
          ${sparklineSvg(k?.cacheSpark, '#026b80')}
        </div>
      </div>

      <!-- 主体左右双栏：左侧模型独立可选卡片 + 右侧图表与可点击会话/群聊卡片 -->
      <div class="stats-split-layout">
        <aside class="model-cards-rail" aria-label="模型独立筛选卡片">
          <button type="button" class="model-sel-card${state.statsAgent === 'all' ? ' is-active' : ''}" data-sag="all" style="--mc-c:var(--done)">
            <div class="msc-top">
              <img class="msc-av" src="${esc(avatarSrc('HUDMain.png'))}" alt=""/>
              <div class="msc-head-info">
                <div class="msc-name">全部模型总览</div>
                <div class="msc-route is-primary">汇总全部活跃渠道</div>
              </div>
              <span class="msc-val num">${k ? fmtCompact(k.totalTokens) : '—'}</span>
            </div>
            <div class="msc-foot num">
              <span>${providers.length} 个模型通道</span>
              <span class="msc-spd">${tel?.peakTokPerSec ? `峰值 ${tel.peakTokPerSec} tok/s` : '实时同步'}</span>
            </div>
          </button>

          ${providers.map((p) => {
            const c = isDark() ? p.darkColor : p.lightColor;
            const q = p.quota;
            const pct = typeof q?.usedPercent === 'number' ? q.usedPercent : 0;
            const filled = q?.usedPercent !== null && q?.usedPercent !== undefined ? Math.round((pct / 100) * 12) : 0;
            const qCls = q?.status === 'critical' ? ' critical' : q?.status === 'warning' ? ' warning' : '';
            const rtCls = p.autoRouteState === '自动主力' ? ' is-primary' : p.autoRouteState === '额度保护' ? ' is-protected' : '';
            const isPct = typeof q?.usedPercent === 'number' && /%$/.test(String(q?.displayValue || ''));
            const valLabel = isPct ? '已用' : (q?.remainingText && /余额/.test(q.remainingText) ? '余额' : '');
            const hasSpeed = p.tokens > 0 && p.speedTokPerSec;
            const open = state.quotaDetailId === p.id;
            const quotaLine = isPct
              ? `已用 ${pct}%${typeof q?.secondaryPercent === 'number' ? ` · 周限已用 ${q.secondaryPercent}%` : ''}${q?.remainingText ? ` · ${q.remainingText}` : ''}`
              : (q?.remainingText || '—');
            const callLine = q?.calls != null
              ? `${q.calls} 次调用 · 输出 ${q.tokensOut != null ? fmtCompact(q.tokensOut) + ' tok' : '—'}`
              : '按实际调用计费，无固定窗口';
            return `<div class="model-sel-card${state.statsAgent === p.id ? ' is-active' : ''}${open ? ' is-open' : ''}" role="button" tabindex="0" data-sag="${esc(p.id)}" style="--mc-c:${c}" aria-expanded="${open}">
              <div class="msc-top">
                <img class="msc-av${p.monoIcon ? ' mono-icon' : ''}" src="${esc(avatarSrc(p.avatarKey))}" alt=""/>
                <div class="msc-head-info">
                  <div class="msc-name">${esc(p.name)}</div>
                  <div class="msc-route${rtCls}">${esc(p.autoRouteState || '独立记录')}</div>
                </div>
                <span class="msc-val-wrap">${valLabel ? `<i class="msc-val-tag">${valLabel}</i>` : ''}<span class="msc-val num${qCls === ' critical' ? ' is-critical' : qCls === ' warning' ? ' is-warning' : ''}">${esc(q?.displayValue || fmtCompact(p.tokens))}</span></span>
              </div>
              <div class="seg-track">${Array.from({ length: 12 }, (_, i) => `<span class="${i < filled ? 'on' + qCls : ''}"></span>`).join('')}</div>
              <div class="msc-foot num">
                <span>${fmtCompact(p.tokens)} tok · ${p.sessions} 会话</span>
                <span class="${hasSpeed ? 'msc-spd' : ''}" title="${esc(hasSpeed ? '窗口平均速度（非瞬时）' : '该通道近期无输出 Token，不显示速率')}">${esc(hasSpeed ? p.speedLabel : '暂无速率')}</span>
              </div>
              <div class="msc-detail-bar">
                <span class="msc-detail-hint">${esc([q?.statusText, q?.resetText].filter(Boolean).join(' · ') || '实时快照')}</span>
                <button type="button" class="msc-more" data-qdetail="${esc(p.id)}" aria-expanded="${open}" aria-label="展开 ${esc(p.name)} 额度详情">${open ? '收起' : '额度详情'}</button>
              </div>
              <div class="msc-detail"${open ? '' : ' hidden'}>
                <div class="msc-d-row"><span>口径</span><b>${esc(q?.sub || '—')}</b></div>
                <div class="msc-d-row"><span>额度</span><b class="num">${esc(quotaLine)}</b></div>
                <div class="msc-d-row"><span>重置</span><b>${esc(q?.resetText || '—')}</b></div>
                <div class="msc-d-row"><span>节奏</span><b>${esc(q?.paceText || '—')}</b></div>
                <div class="msc-d-row"><span>均速</span><b class="num">${esc(q?.speedText || '暂无实时速率')}</b></div>
                <div class="msc-d-row"><span>调用</span><b class="num">${esc(callLine)}</b></div>
              </div>
            </div>`;
          }).join('')}
        </aside>

        <div class="stats-right-col">
          <section class="glass-panel-card">
            <div class="card-head">
              <div>
                <h3 class="card-title">使用节奏（${esc(activeName)}）</h3>
                <div class="card-sub">悬停查看每日 Token 与主要模型${st?.coverageNotice ? ' · ' + esc(st.coverageNotice) : ''}</div>
              </div>
              <div class="stats-range-seg">
                <button type="button" class="sr-btn${state.statsRhythmMode === 'day' ? ' is-active' : ''}" data-rh="day">按天</button>
                <button type="button" class="sr-btn${state.statsRhythmMode === 'hour' ? ' is-active' : ''}" data-rh="hour">按小时</button>
              </div>
            </div>
            <div class="rhythm-layout">
              <div>
                ${state.statsRhythmMode === 'hour'
                  ? `<div class="hm-hours">${(hm?.hours || []).map((h) => `<div class="hm-hour-cell" data-lv="${h.level}" title="${esc(h.hour)}: ${fmtCompact(h.tokens)} tok"><span>${esc(h.hour.slice(0, 2))}</span><strong class="num">${h.tokens ? fmtCompact(h.tokens) : ''}</strong></div>`).join('')}</div>`
                  : `<div class="hm-grid-wrap"><div class="hm-grid">${(hm?.days || []).map((d) => `<div class="hm-cell" data-lv="${d.level}" title="${esc(d.date)} · ${fmtCompact(d.tokens)} tok${d.topModels.length ? ' · ' + d.topModels.join(', ') : ''}"></div>`).join('')}</div></div>`}
                <div class="hm-legend">
                  <span>${hm?.days?.[0]?.date ? `自 ${hm.days[0].date} 起记录` : '本机实时统计'}</span>
                  <span class="hm-scale">少 <i style="background:var(--hm0)"></i><i style="background:var(--hm1)"></i><i style="background:var(--hm2)"></i><i style="background:var(--hm3)"></i><i style="background:var(--hm4)"></i> 多</span>
                </div>
              </div>
              <div class="rhythm-metrics">
                <div class="rm-item"><div class="rm-k">活跃天数</div><div class="rm-v num">${hm ? `${hm.activeDays} / ${hm.totalDays}` : '—'}</div><div class="rm-s">有用量的天数</div></div>
                <div class="rm-item"><div class="rm-k">活跃日平均</div><div class="rm-v num">${hm ? fmtCompact(hm.avgActiveDayTokens) : '—'}</div><div class="rm-s">平均 Token</div></div>
                <div class="rm-item"><div class="rm-k">峰值单日</div><div class="rm-v num">${hm?.peakDay ? fmtCompact(hm.peakDay.tokens) : '—'}</div><div class="rm-s">${hm?.peakDay?.date || ''}</div></div>
                <div class="rm-item"><div class="rm-k">连续使用</div><div class="rm-v num">${hm ? `${hm.currentStreak} 天` : '—'}</div><div class="rm-s">${hm ? `最长 ${hm.longestStreak} 天` : ''}</div></div>
              </div>
            </div>
          </section>

          <div class="stats-bottom-grid">
            <section class="glass-panel-card">
              <div class="card-head">
                <div>
                  <h3 class="card-title">Token 趋势</h3>
                  <div class="card-sub">${topModels.slice(0, 3).map((m) => m.name).join(' · ') || '全模型堆叠'}</div>
                </div>
                <div style="text-align:right">
                  <strong class="num" style="font-size:18px">${k ? fmtCompact(k.totalTokens) : '—'}</strong>
                  <div class="card-sub num">≈ ${k && (!k.unpricedTokens || k.apiCostUSD) ? fmtMoney(k.apiCostUSD) : '—'}</div>
                </div>
              </div>
              <svg class="trend-svg" viewBox="0 0 ${TW} ${TH}" preserveAspectRatio="none">
                <line x1="0" y1="${padT}" x2="${TW}" y2="${padT}" stroke="var(--line)" stroke-dasharray="3 3" stroke-width="0.7"/>
                <text x="${TW}" y="${padT - 4}" text-anchor="end" font-size="10" fill="var(--mute)">${fmtCompact(maxB)}</text>
                ${barsSvg}
              </svg>
              <div class="trend-ticks num">
                <span>${buckets[0]?.label || ''}</span>
                <span>${buckets[Math.floor(buckets.length / 2)]?.label || ''}</span>
                <span>${buckets[buckets.length - 1]?.label || ''}</span>
              </div>
            </section>

            <section class="glass-panel-card">
              <div class="card-head">
                <div>
                  <h3 class="card-title">各模型占比</h3>
                  <div class="card-sub">点击行或左侧卡片联动筛选</div>
                </div>
              </div>
              <div class="donut-wrap">
                <div class="donut-box">
                  <svg viewBox="0 0 132 132">
                    <circle cx="66" cy="66" r="50" fill="none" stroke="var(--shade)" stroke-width="14"/>
                    ${donutCircles}
                  </svg>
                  <div class="donut-center">
                    <strong class="num">${k ? fmtCompact(k.totalTokens) : '—'}</strong>
                    <span>${k && (!k.unpricedTokens || k.apiCostUSD) ? fmtMoney(k.apiCostUSD) : ''}</span>
                  </div>
                </div>
                <div class="agent-rank-list">
                  ${providers.filter((p) => p.tokens > 0).map((p) => {
                    const c = isDark() ? p.darkColor : p.lightColor;
                    return `<button type="button" class="ar-row${state.statsAgent === p.id ? ' is-active' : ''}" data-sag="${esc(p.id)}">
                      <span class="ar-dot" style="background:${c}"></span>
                      <img class="ar-avatar${p.monoIcon ? ' mono-icon' : ''}" src="${esc(avatarSrc(p.avatarKey))}" alt=""/>
                      <div class="ar-info">
                        <div class="ar-name">${esc(p.name)}</div>
                        <div class="ar-sub num">${fmtMoney(p.costUSD)} · ${p.sessions} 会话</div>
                      </div>
                      <div class="ar-val num">${fmtCompact(p.tokens)}<span class="ar-share">${p.share}%</span></div>
                    </button>`;
                  }).join('') || '<div class="empty-state">暂无用量占比</div>'}
                </div>
              </div>
            </section>
          </div>

          <!-- 关联独立会话与任务群聊可点击卡片网格 -->
          <section class="glass-panel-card">
            <div class="card-head">
              <div>
                <h3 class="card-title">关联会话与任务群聊（${esc(activeName)}）</h3>
                <div class="card-sub">点击任意卡片直达原版 HUD 会话或动态思维流</div>
              </div>
            </div>
            <div class="recent-cards-grid">
              ${recentCards.map((c) => {
                const col = isDark() ? c.darkColor : c.lightColor;
                return `<button type="button" class="recent-card-btn${c.status === 'done' ? ' is-done' : ''}" data-rc-id="${esc(c.id)}" data-rc-kind="${c.kind}" style="--rc-c:${col}">
                  <div class="rc-head">
                    <img class="rc-av${c.monoIcon ? ' mono-icon' : ''}" src="${esc(avatarSrc(c.avatarKey))}" alt=""/>
                    <span class="rc-kind${c.kind === 'task' ? ' is-group' : ''}">${c.kind === 'task' ? '协作群聊' : '独立会话'}</span>
                    <span class="rc-time num">${esc(c.timeLabel)}</span>
                  </div>
                  <div class="rc-title">${esc(c.title)}</div>
                  <div class="rc-foot num">
                    <span>${c.tokens > 0 ? `${fmtCompact(c.tokens)} tok` : esc(c.model)}</span>
                    <span class="rc-spd">${esc(c.speedText)}</span>
                  </div>
                </button>`;
              }).join('') || '<div class="empty-state">当前筛选下暂无关联卡片</div>'}
            </div>
          </section>
        </div>
      </div>
      `}
    `;

    host.querySelectorAll('[data-qdetail]').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = b.dataset.qdetail;
      state.quotaDetailId = state.quotaDetailId === id ? null : id;
      renderStats();
    }));
    const pickAgent = (el) => {
      const target = el.dataset.sag;
      state.statsAgent = target === state.statsAgent && target !== 'all' ? 'all' : target;
      requestStats();
      renderStats();
    };
    host.querySelectorAll('[data-sag]').forEach((b) => {
      b.addEventListener('click', (e) => {
        if (e.target.closest('[data-qdetail]')) return;
        pickAgent(b);
      });
      if (b.tagName === 'DIV') {
        b.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickAgent(b); }
        });
      }
    });
    if(meterExpanded)host.querySelector('#statsMeter details').open=true;
    paintMeter();
    host.querySelectorAll('[data-srange]').forEach((b) => b.addEventListener('click', () => {
      state.statsRange = b.dataset.srange;
      requestStats();
      renderStats();
    }));
    host.querySelectorAll('[data-rh]').forEach((b) => b.addEventListener('click', () => {
      state.statsRhythmMode = b.dataset.rh;
      renderStats();
    }));
    host.querySelector('#statsTokMode')?.addEventListener('change', (e) => {
      state.statsExcludeCache = e.target.value === '1';
      requestStats();
      renderStats();
    });
    host.querySelectorAll('[data-rc-id]').forEach((b) => b.addEventListener('click', () => {
      const id = b.dataset.rcId;
      const kind = b.dataset.rcKind;
      if (kind === 'task') {
        jumpToHudChat({ taskId: id });
      } else {
        jumpToHudChat({ sessionId: id });
      }
    }));
  }

  /* ---------------- 设置弹窗（底色 + 深浅 + 动效 + 自动路由 + 桌面通道） ---------------- */
  let dutyDemoBusy=false,dutyDemoText='模拟一次分工、回稿、独立复核和归档。无需账号，不调用模型。';
  let lookNotice='米纸 · 书页排版 · Charter 正文 · Menlo 代码';
  function openEdgePreferences(){
    if(document.getElementById('edgePrefs'))return
    const box=document.createElement('dialog')
    box.id='edgePrefs'
    box.setAttribute('aria-labelledby','edgePrefsTitle')
    const section=document.getElementById('settingsPopover')
    box.innerHTML=`<form method="dialog">
      <div class="pop-row"><strong id="edgePrefsTitle">桌面 HUD 插件</strong><button class="icon-btn" aria-label="关闭" value="close">✕</button></div>
      <div class="pop-sub">当前主屏幕 · 位置与显示</div>
      <fieldset disabled>
        <label>停靠边缘<select name="edge"><option value="right">右侧</option><option value="left">左侧</option><option value="top">顶部</option><option value="bottom">底部</option></select></label>
        <label>图标样式<select name="simpleStyle"><option value="segments">分段圆环</option><option value="rings">圆环</option><option value="bars">进度条</option><option value="numbers">数字</option><option value="logos">标志</option></select></label>
        ${[['position','沿边位置',0,1,.01],['simpleSize','图标大小',12,60,1],['simpleGap','图标间距',.1,.6,.01],['ringWidth','圆环宽度',1,4,.1]].map(([k,t,min,max,step])=>`<label>${t}<input type="range" name="${k}" min="${min}" max="${max}" step="${step}"><output></output></label>`).join('')}
        <label>分别展开各智能体<input type="checkbox" name="separateAgents" role="switch"></label>
        <label>显示数字<input type="checkbox" name="showNumbers" role="switch"></label>
      </fieldset>
      <div class="pop-row"><button type="button" class="ls-btn" data-open="settings">完整设置 ↗</button><button type="button" class="ls-btn" data-open="statistics">用量与会话 ↗</button></div>
      <div class="pop-sub">在完整设置中调整额度显示、批准方式和客户端连接。</div>
      <div class="pop-row"><span role="status" class="pop-sub">读取中…</span><button type="button" class="ls-btn" data-save disabled>保存</button></div>
    </form>`
    const q=s=>box.querySelector(s),field=q('fieldset'),msg=q('[role=status]'),save=q('[data-save]')
    let base,changes={}
    const request=async body=>{try{return await transport.api('/api/edge-settings',{method:'POST',body:JSON.stringify(body)})}catch{return {ok:false,reason:'暂时无法连接，请重新打开。'}}}
    function show(el){if(el.type==='range')el.nextElementSibling.value=el.name==='position'?Math.round(el.value*100)+'%':el.value}
    function load(r){
      if(!r.ok){msg.textContent=r.reason;return}
      base=r;changes={}
      for(const el of field.querySelectorAll('[name]')){
        if(el.type==='checkbox')el.checked=!!r.values[el.name]
        else el.value=r.values[el.name]
        show(el)
      }
      field.disabled=false;save.disabled=true;msg.textContent='已同步'
    }
    field.oninput=e=>{
      const el=e.target;show(el)
      const v=el.type==='checkbox'?el.checked:el.type==='range'?Number(el.value):el.value
      if(v===base.values[el.name])delete changes[el.name];else changes[el.name]=v
      save.disabled=!Object.keys(changes).length;msg.textContent=save.disabled?'已同步':'待保存'
    }
    save.onclick=async()=>{
      field.disabled=save.disabled=true;msg.textContent='正在保存…'
      const r=await request({action:'save',revision:base.revision,screen:base.screen,changes})
      if(!r.ok){field.disabled=save.disabled=false;msg.textContent=r.reason;return}
      load(r);msg.textContent='已保存并核对'
    }
    for(const b of box.querySelectorAll('[data-open]'))b.onclick=async()=>{const r=await request({action:b.dataset.open});if(!r.ok)msg.textContent=r.reason||'桌面组件未连接'}
    box.addEventListener('close',()=>{box.remove();if(section&&!section.hidden)section.querySelector('#edgePrefsOpen')?.focus({preventScroll:true})})
    box.addEventListener('click',e=>e.stopPropagation())
    document.body.append(box);box.showModal();request({action:'read'}).then(load)
  }

  function renderSettingsPopover() {
    const pop = document.getElementById('settingsPopover');
    if (!pop) return;
    const ds = state.desktopStatus;
    const r = state.routing;
    const badge = (s) => s === 'background' ? 'st-done">后台就绪' : s === 'foreground' ? 'st-waiting">前台占用中' : 'st-blocked">' + esc(s || '待检测');

    const previousFocus=pop.contains(document.activeElement)?document.activeElement:null;
    const focusKey=previousFocus?.getAttributeNames().find(k=>['data-pth','data-ppal','data-pmo'].includes(k));
    const savedTop=pop.scrollTop;
    pop.innerHTML = `
      <div class="pop-row">
        <div><div class="pop-title">工作台设置与通道状态</div><div class="pop-sub">Alma × HUD 5.0.0 · Alma 0.4.3183</div></div>
        <button type="button" class="icon-btn" id="popClose">✕</button>
      </div>
      <div class="pop-section">
        <div class="pop-row" style="flex-wrap:wrap;gap:6px">
          <button type="button" class="ls-btn is-active" data-look="apply">一键应用作者同款</button>
          <button type="button" class="ls-btn" data-look="undo">恢复之前外观</button>
        </div>
        <div class="pop-sub" role="status" style="white-space:normal;margin:6px 0 12px">${lookNotice}</div>
        <div class="pop-row"><span>阅读底色</span>
          <button class="ls-btn agReplay" type="button">新手导览</button><div class="palette-dots">${['linen', 'mist', 'tide', 'silver','dusk'].map((p) => `<button type="button" class="pdot${state.palette === p ? ' is-active' : ''}" data-ppal="${p}" aria-label="${p==='dusk'?'暮色':p}" title="${p==='dusk'?'暮色':p}"></button>`).join('')}</div>
        </div>
        <div class="pop-row"><span>明暗外观</span>
          <div class="layout-switch">${[['auto', '自动'], ['light', '浅'], ['dark', '深']].map(([k, l]) => `<button type="button" class="ls-btn${state.theme === k ? ' is-active' : ''}" data-pth="${k}">${l}</button>`).join('')}</div>
        </div>
        <div class="pop-row"><span>动效策略</span>
          <div class="layout-switch">${[['auto', '自动'], ['on', '增强'], ['off', '静态']].map(([k, l]) => `<button type="button" class="ls-btn${state.motion === k ? ' is-active' : ''}" data-pmo="${k}">${l}</button>`).join('')}</div>
        </div>
      </div>
      <div class="pop-section">
        <div style="margin-bottom:12px"><strong>目标板 · 每次发送后</strong><select id="autoPlanner" aria-label="目标自动整理" style="margin-left:8px;max-width:60%"><option>读取中…</option></select><div class="pop-sub" style="white-space:normal">默认本机提取。选择 Ollama 后，任务句会交给该本地模型整理，建议单列。未开启云端代填。</div></div>
        <div class="pop-row"><strong>协作技能</strong><button type="button" class="ls-btn" id="learnKit">学习室</button><button type="button" id="dutyDemo" class="ls-btn" ${dutyDemoBusy?'disabled':''}>${dutyDemoBusy?'演练中…':'离线演练'}</button></div>
        <div class="pop-sub" role="status" style="white-space:normal;line-height:1.6">${esc(dutyDemoText)}</div>
        <details style="font-size:12px;line-height:1.7;margin-top:6px"><summary>在聊天中试试</summary>用任务分工列出验收项，先不派发。<br>独立复核这份方案，找一个反例。<br>核对这次派发的回执，避免重复。<br>像第一次使用那样检查窄屏和返回。<br>整理一份脱敏的接续说明。</details>
      </div>
      <div class="pop-section">
        <div style="font-size:11.5px;font-weight:640;color:var(--second)">自动额度选模路由</div>
        ${(r?.candidates || []).map((c) => `
          <div class="status-row">
            <span>${esc(c.name)}</span>
            <span class="status-badge ${c.routeLabel === '自动主力' ? 'st-done' : c.autoEligible ? 'st-running' : 'st-blocked'}">${esc(c.routeLabel)}</span>
          </div>`).join('') || '<div class="pop-sub">等待额度数据…</div>'}
      </div>
      <div class="pop-section">
        <div style="font-size:11.5px;font-weight:640;color:var(--second)">桌面版 Claude / Gemini 接力</div>
        <div class="status-row"><span>Claude 桌面 (Sonnet 5.6)</span><span class="status-badge ${badge(ds?.sonnet)}</span></div>
        <div class="status-row"><span>Gemini 桌面 (Neon)</span><span class="status-badge ${badge(ds?.neon)}</span></div>
        <div class="status-row"><span>Computer Use 权限</span><span class="status-badge ${ds?.cuReady ? 'st-done">已就绪' : 'st-blocked">' + esc(ds?.cuMessage || '待授权')}</span></div>
      </div>
    `;
    pop.querySelector('#learnKit').onclick=async()=>{
      try{
        const {html}=await transport.api('/api/hud-lessons')
        const box=document.createElement('dialog'),inside=document.createElement('iframe'),back=document.createElement('button')
        box.style.cssText='width:min(930px,94vw);height:88vh;padding:12px;border-radius:18px;background:var(--paper);color:inherit;border:1px solid var(--line)'
        inside.setAttribute('sandbox','allow-scripts allow-popups allow-popups-to-escape-sandbox')
        inside.setAttribute('referrerpolicy','no-referrer');inside.title='暮景学习室';inside.srcdoc=html
        inside.style.cssText='width:100%;height:calc(100% - 40px);border:0;border-radius:12px'
        back.className='ls-btn';back.textContent='关闭学习室';back.onclick=()=>box.close()
        box.onclose=()=>box.remove();box.append(back,inside);document.body.append(box);box.showModal()
      }catch{dutyDemoText='学习室未加载，请检查本版安装文件。';renderSettingsPopover()}
    }
    const sel=pop.querySelector('#autoPlanner')
    planner({op:'settings'}).then(cfg=>{
      sel.replaceChildren(new Option('关闭','-'),new Option('本机规则',''))
      for(const m of new Set([...cfg.models,cfg.model]))if(m)sel.add(new Option('AI · '+m,m))
      sel.value=cfg.enabled?cfg.model:'-'
      sel.onchange=async()=>{
        try{const r=await planner({op:'set',enabled:sel.value!=='-',model:sel.value==='-'?'':sel.value});if(!r.ok)throw Error()}
        catch{sel.replaceChildren(new Option('未保存，请重开设置',''))}
      }
    }).catch(()=>sel.replaceChildren(new Option('暂不可用','')))
    pop.querySelector('#dutyDemo').onclick=async()=>{
      if(dutyDemoBusy)return;
      dutyDemoBusy=true;dutyDemoText='正在临时数据库中核对任务状态…';renderSettingsPopover();
      try{
        const result=await transport.api('/api/duty-demo',{method:'POST',body:'{}'});
        if(!result.ok)throw Error();
        dutyDemoText='演练通过 · '+result.steps+' 步。研究员回稿，另一位复核后归档。没有发送消息或产生模型费用。';
      }catch{dutyDemoText='演练未完成。请确认客户端资源完整后重试。'}
      finally{dutyDemoBusy=false;if(state.settingsOpen)renderSettingsPopover()}
    };
    studio?.prefs(pop);
    pop.scrollTop=savedTop;
    if(focusKey)pop.querySelector('['+focusKey+'="'+previousFocus.getAttribute(focusKey)+'"]')?.focus({preventScroll:true});
    else if(previousFocus?.id==='popClose')pop.querySelector('#popClose')?.focus({preventScroll:true});
    pop.querySelectorAll('[data-look]').forEach(b=>b.onclick=async()=>{
      try{
        await transport.api('/api/studio-look',{method:'POST',body:JSON.stringify({action:b.dataset.look})});
        lookNotice='已安排'+(b.dataset.look==='apply'?'应用同款':'恢复外观')+'，正常退出并重开客户端后生效';
      }catch(e){lookNotice=String(e).includes('409')?'已有待生效的更改，或没有可恢复的备份':'保存失败，请重新打开工作台后重试'}
      renderSettingsPopover();
    });
    pop.querySelector('#popClose')?.addEventListener('click', () => { state.settingsOpen = false; pop.hidden = true; });
    pop.querySelectorAll('[data-ppal]').forEach((b) => b.addEventListener('click', () => {
      window.dispatchEvent(new CustomEvent('atelier-choose',{detail:b.dataset.ppal}));
      renderSettingsPopover();
    }));
    pop.querySelectorAll('[data-pth]').forEach((b) => b.addEventListener('click', () => {
      state.theme = b.dataset.pth; safeSet('hud_v3_theme', state.theme); applyPrefs();
      transport.send({ type: 'updatePref', patch: { theme: state.theme } }); renderSettingsPopover();
    }));
    pop.querySelectorAll('[data-pmo]').forEach((b) => b.addEventListener('click', () => {
      state.motion = b.dataset.pmo; safeSet('hud_v3_motion', state.motion); applyPrefs();
      transport.send({ type: 'updatePref', patch: { motion: state.motion } }); renderSettingsPopover();
    }));
  }

  function renderAll() {
    renderTopbar();
    applyPrefs();
    ensureHudChatIframe();
    if (state.view === 'flow') {
      renderFlow();
    } else if (state.view === 'tree') {
      paintActive();
    } else if (state.view === 'stats') {
      renderStats();
      if (!state.statsLoading && (!state.statsData || Date.now()-lastStats>2200)) requestStats();
    }
  }

  /* ---------------- 交互绑定 ---------------- */
  const toggleMeter=()=>{
    const section=document.getElementById('liveMonitor');
    section.hidden=!section.hidden;
    const pill=document.getElementById('topRatePill');
    pill.setAttribute('aria-expanded',String(!section.hidden));
    if(section.hidden)pill.focus({preventScroll:true});
    paintMeter();
  };
  document.getElementById('mainSeg').addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
    const buttons=[...e.currentTarget.querySelectorAll('.seg-btn')].filter(b=>b.offsetWidth&&!b.disabled);
    const i=buttons.indexOf(e.target);
    if(i<0)return;
    const dest={ArrowLeft:(i+buttons.length-1)%buttons.length,ArrowRight:(i+1)%buttons.length,Home:0,End:buttons.length-1}[e.key];
    if(dest==null)return;
    e.preventDefault();e.stopPropagation();buttons[dest].focus({preventScroll:true});
    buttons[dest].scrollIntoView({block:'nearest',inline:'nearest'});
  });
  document.getElementById('topRatePill').onclick=toggleMeter;
  document.getElementById('meterHide').onclick=toggleMeter;
  document.querySelectorAll('#mainSeg .seg-btn').forEach((btn) => btn.addEventListener('click', () => setView(btn.dataset.view)));
  document.getElementById('refreshBtn')?.addEventListener('click', () => {
    if(state.view==='legion'){loadLegion();return}
    state.refreshing = true; renderTopbar();
    transport.send({ type: 'refresh' });
    if (state.view === 'stats') requestStats();
    document.getElementById('hudchatFrame')?.contentWindow?.postMessage({ type: 'hud-force-refresh' }, '*');
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&state.settingsOpen){
      e.preventDefault();e.stopImmediatePropagation()
      document.getElementById('popClose')?.click()
      document.querySelector('.quickSettings')?.focus({preventScroll:true})
    }
  },true)

    const sidebar=document.getElementById('mainSeg')
    if(false){
      const key=document.createElement('button')
      key.type='button';key.id='edgeSidebar';key.setAttribute('aria-haspopup','dialog')
      key.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" fill="none" aria-hidden="true"><path d="M3 6h6m4 0h8M3 12h11m4 0h3M3 18h3m4 0h11"/><circle cx="11" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/></svg>插件设置'
      key.onclick=e=>{
        e.stopPropagation()
        const nav=document.querySelector('.oNav[aria-expanded=true]')
        if(nav)nav.click()
        openEdgePreferences()
      }
      sidebar.append(key)
    }
  document.getElementById('settingsBtn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    const pop = document.getElementById('settingsPopover');
    state.settingsOpen = !state.settingsOpen;
    pop.hidden = !state.settingsOpen;
    if (state.settingsOpen) {
      renderSettingsPopover();
      transport.send({ type: 'getDesktopStatus' });
      requestDispatchRouting();
    }
  });
  document.getElementById('openWideBtn')?.addEventListener('click', () => transport.send({ type: 'openWide' }));
  document.getElementById('hudchatRetryBtn')?.addEventListener('click', () => transport.send({ type: 'openWide' }));
  document.getElementById('replayResetBtn')?.addEventListener('click', () => {
    pauseReplay();
    if (state.view === 'flow') renderFlow();
  });

  mountCamera()
  // Canvas pan / zoom
  let lastZoomWheel=-Infinity;
  const cv = document.getElementById('canvasViewport');
  // WebKit uses GestureEvent on an actual Mac trackpad; Chromium supplies
  // ctrl+wheel. Keep zoom anchored to the fingers and one history entry.
  let pinch=null
  cv?.addEventListener('gesturestart',e=>{
    if(e.target.closest('input,textarea,.otRows,.canvas-controls,pre,table'))return
    e.preventDefault()
    const r=cv.getBoundingClientRect()
    pinch={scale:e.scale||1,x:Number.isFinite(e.clientX)?e.clientX-r.left:r.width/2,y:Number.isFinite(e.clientY)?e.clientY-r.top:r.height/2,first:true}
  },{passive:false})
  cv?.addEventListener('gesturechange',e=>{
    if(!pinch||!Number.isFinite(e.scale)||e.scale<=0)return
    e.preventDefault()
    zoomCanvas(e.scale/pinch.scale,pinch.x,pinch.y,pinch.first)
    pinch.scale=e.scale;pinch.first=false
  },{passive:false})
  cv?.addEventListener('gestureend',e=>{if(pinch)e.preventDefault();pinch=null},{passive:false})
  window.addEventListener('blur',()=>{pinch=null})
  cv?.addEventListener('wheel', (e) => {
    if(e.target.closest('input,textarea,select,.otRows,pre,table,[contenteditable=true]'))return
    if(pinch){e.preventDefault();return}
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) {
      const rect = cv.getBoundingClientRect();
      const ox = e.clientX - rect.left, oy = e.clientY - rect.top;
      const now=performance.now();
      zoomCanvas(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.008),ox,oy,now-lastZoomWheel>220);
      lastZoomWheel=now;return;
    } else {
      state.manualCanvas=true;
      state.tx -= e.deltaX; state.ty -= e.deltaY;
    }
    applyCanvasTransform(false);
  }, { passive: false });
  cv?.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.flow-node') || e.target.closest('.canvas-controls')) return;
    state.manualCanvas=true;
    state.isPanning = true; state.panStartX = e.clientX; state.panStartY = e.clientY; state.panTx = state.tx; state.panTy = state.ty;
    cv.classList.add('is-panning'); cv.setPointerCapture(e.pointerId);
  });
  cv?.addEventListener('pointermove', (e) => {
    if (!state.isPanning) return;
    state.tx = state.panTx + (e.clientX - state.panStartX); state.ty = state.panTy + (e.clientY - state.panStartY);
    applyCanvasTransform(false);
  });
  function stopPan(){
    state.isPanning=false;cv.classList.remove('is-panning');
    if(state.deferredPan&&state.view==='flow')renderFlow();
    state.deferredPan=false;
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(event,stopPan);
  document.getElementById('zoomInBtn').onclick=()=>zoomCanvas(1.18);
  document.getElementById('zoomOutBtn').onclick=()=>zoomCanvas(1/1.18);
  document.getElementById('fitViewBtn').onclick=fitCanvasToView;
  document.getElementById('readableBtn').onclick=()=>resetReadable();
  document.getElementById('undoView').onclick=undoCanvas;
  document.getElementById('foldDone').onclick=()=>{
    saveCanvas();state.foldDone=!state.foldDone;renderCanvasFlow(projectedGraph());resetReadable(false);
  };
  cv.addEventListener('focusin',e=>{
    const p=atlas?.pos.get(e.target.dataset.id);
    if(!p||!e.target.matches(':focus-visible'))return;
    const y=p.y*state.scale+state.ty,x=p.x*state.scale+state.tx;
    // Preserve manual zoom and partially visible cards. Only scroll a
    // keyboard destination into reach if its centre is outside the viewport.
    const midX=x+p.w*state.scale/2,midY=y+p.h*state.scale/2;
    if(midX<0||midX>cv.clientWidth||midY<0||midY>cv.clientHeight){
      saveCanvas();state.manualCanvas=true;
      if(midX<0||midX>cv.clientWidth)state.tx+=cv.clientWidth/2-midX;
      if(midY<0||midY>cv.clientHeight)state.ty+=cv.clientHeight/2-midY;
      applyCanvasTransform();
    }
  });
  document.getElementById('cflowWrap').addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.target.closest('.otBtn'))return;
    const move={ArrowUp:[0,56],ArrowDown:[0,-56],ArrowLeft:[56,0],ArrowRight:[-56,0]}[e.key];
    if(e.key==='Escape'&&!document.getElementById('inspector').hidden)closeInspector();
    else if(e.key==='Escape')undoCanvas();
    else if(move&&cv.contains(e.target)){
      state.manualCanvas=true;state.tx+=move[0];state.ty+=move[1];applyCanvasTransform();
    }else if(e.key==='0'||e.key==='Home')resetReadable();
    else if(e.key==='f'||e.key==='F')fitCanvasToView();
    else if(['+','=','-'].includes(e.key))zoomCanvas(e.key==='-'?1/1.18:1.18);
    else if(e.key==='Enter'&&e.target.dataset.id){
      e.target.click();document.getElementById('inspCloseBtn')?.focus({preventScroll:true});
    }else return;
    e.preventDefault();
  });

  window.addEventListener('message', (ev) => {
    const msg = ev.data;
    if (!msg || typeof msg !== 'object') return;
    if (ev.source!==document.getElementById('hudchatFrame')?.contentWindow || state.view!=='hudchat') return;
    if(msg.type==='hud-message-flow'&&ev.origin===location.origin){messageOpen(msg);return}
    if (msg.type === 'hudchat-active-task'){
      studio?.sendLocation(msg.id);
      autoOpened=true;
      if (typeof msg.id !== 'string' || !msg.id) return;
      state.scopeChosen = true;
      localGoal=/^task:local-[a-f0-9]{32}$/.test(msg.id)?msg.id:'';
      state.selectedSession=msg.isTask ? '' : msg.id;
      const matches=state.data?.tasks?.filter(t=>msg.isTask?t.id===msg.id:t.sources?.includes(msg.id));
      const id=msg.isTask&&validFlowTask(msg.id)?msg.id:matches?.length===1 ? matches[0].id : 'live';
      if(id!==state.scope) {state.scopeRev=0;state.scope=id;state.activeGraph=null;state._didFitCanvas=false;transport.send({type:'setScope',scope:id});}
      mountGoals();
    }else if (msg.type === 'hudchat-open-flow') {
      pushPosition();
      if (validFlowTask(msg.id)) {
        messageFocus=null;state.manualCanvas=false;state._didFitCanvas=false;
        state.scopeChosen = true;
        state.selectedSession = '';
        state.scopeRev = 0;
        state.activeGraph = null;
        state.scope = msg.id;
        transport.send({ type: 'setScope', scope: msg.id });
      }
      setView('flow');
    } else if (msg.type === 'hudchat-theme') {
      state.theme = msg.dark ? 'dark' : 'light';
      safeSet('hud_v3_theme', state.theme);
      applyPrefs();
    } else if (msg.type === 'hudchat-motion') {
      if (!['on','off','auto'].includes(msg.motion) || state.motion === msg.motion) return;
      state.motion = msg.motion;
      safeSet('hud_v3_motion', state.motion);
      transport.send({type:'updatePref',patch:{motion:state.motion}});
      applyPrefs();
    } else if (msg.type === 'hudchat-copy') {
      navigator.clipboard?.writeText(msg.text || '').catch(() => {});
    }
  });

  document.addEventListener('click', (e) => {
    const pop = document.getElementById('settingsPopover');
    if (state.settingsOpen && pop && !e.composedPath().includes(pop) && !e.composedPath().some(el=>el.matches?.('#settingsBtn,.quickSettings,.folioTool[aria-label="外观与通道"]'))) {
      state.settingsOpen = false; pop.hidden = true;
    }
  });

  let resizeFrame=0,lastNarrow;
  window.addEventListener('resize', () => {
    if(resizeFrame)return;
    resizeFrame=requestAnimationFrame(()=>{
      resizeFrame=0;updateSegThumb();scheduleMeter();if(movie){movie.reframe?.();return}
      if(state.view!=='flow')return;
      const narrow=(document.getElementById('vflowStage')?.clientWidth||innerWidth)<=640;
      if(state.flowLayout==='vertical'&&narrow===lastNarrow)renderVerticalEdges();
      else renderFlow();
      lastNarrow=narrow;
    });
  });

  sysDarkMQ?.addEventListener?.('change', ()=>{applyPrefs();paintActive()});
  reducedMQ?.addEventListener?.('change', applyPrefs);
  if (navigator.getBattery) {
    navigator.getBattery().then((bat) => {
      const sync = () => { state.powerAC = bat.charging===true && state.data?.onAC===true; applyPrefs(); };
      sync(); bat.addEventListener('chargingchange', sync);
    }).catch(() => {});
  }

  // Each transition is a projection of a stored event. No synthetic progress.
  function phaseOf(e) {
    if(e.waitsForUser)return ['attention','待你决定'];
    const s=e.state;
    if(['uncertain','unknown','cancelled','held','failed','refused','blocked','waiting'].includes(s))
      return ['attention',e.stateLabel||'待核对'];
    if(s==='verified'||s==='approved_result')return ['done','已验收'];
    if(e.replyVerified)return ['record','已核对回信'];
    if(s==='completed')return ['done','已完成'];
    if(['started','running','working'].includes(s))return ['running',s==='started'?'已启动':'执行中'];
    return ['record',({queued:'已入队',sent:'已发出',dispatched:'已派发',delivered:'已送达',received:'已收到',
      accepted:'已接单',draft:'已回稿',replied:'已回复',answered:'已处理',kept:'已留存'})[s]||e.stateLabel||'待核对'];
  }
  function exchangeRail(e) {
    const seen=[];
    for(const ev of [...(e.events||[]),e]){
      const [kind,label]=phaseOf(ev);
      if(seen.at(-1)?.label!==label)seen.push({kind,label});
    }
    return '<div class="studio-rail" aria-label="已记录的状态">'+seen.slice(-8).map(({kind,label})=>'<span class="'+kind+'">'+esc(label)+'</span>').join('<i aria-hidden="true">›</i>')+'</div>';
  }
  // Positions depend on relationships and stable IDs, never simulated work.
  const orbitCamera=new Map();
  function switchMap(next){
    if(movie&&next!==state.flowLayout)pauseReplay()
    if(next!==state.flowLayout)filmScope=''
    if(state.flowLayout!==next)resetRoutes()
    orbitCamera.set(state.flowLayout,{scale:state.scale,tx:state.tx,ty:state.ty,manualCanvas:state.manualCanvas,_didFitCanvas:state._didFitCanvas,scope:state.scope});
    const saved=orbitCamera.get(next);
    if(saved&&saved.scope===state.scope)Object.assign(state,saved);
    else Object.assign(state,{manualCanvas:false,_didFitCanvas:false,scale:1,tx:0,ty:0});
    state.flowLayout=next;state.cameraHistory=[];safeSet('hud-layout',next);
    applyCanvasTransform(false);
  }
  function orbitMap(g,width,base){
    const all=[...base.pos.values()];
    if(!all.length)return base;
    const by=new Map(all.map(x=>[x.n.id,x])),children=new Map(),parents=new Set();
    for(const e of base.edges){
      if(e.kind==='reply'&&!by.get(e.to)?.n.parentIds?.includes(e.from))continue;
      parents.add(e.to);
      if(!children.has(e.from))children.set(e.from,[]);
      children.get(e.from).push(e.to);
    }
    const focus=by.get('alma:'+state.data?.currentThreadId);
    const central=(focus&&!parents.has(focus.n.id)?focus:null)||all.find(v=>!parents.has(v.n.id)&&children.has(v.n.id))||all.find(v=>!parents.has(v.n.id))||all[0];
    const pos=new Map(), rings=[],used=new Set([central.n.id]);
    let frontier=[central.n.id], radius=0;
    while(used.size<all.length){
      const layer=[];
      for(const id of frontier)for(const k of children.get(id)||[]){
        if(by.has(k)&&!used.has(k)){layer.push(k);used.add(k)}
      }
      if(!layer.length)for(const k of by.keys())if(!used.has(k)){layer.push(k);used.add(k)}
      frontier=layer;
      layer.sort((a,b)=>(by.get(a).n.leadNo||0)-(by.get(b).n.leadNo||0)||a.localeCompare(b));
      let at=0;
      while(at<layer.length){
        radius+=228;
        const ids=layer.slice(at,at+Math.floor(2*Math.PI*radius/228));
        at+=ids.length;rings.push({ids,radius});
      }
    }
    const cx=Math.max(width/2,radius+122),cy=radius+84;
    const put=(id,x,y,root=false)=>pos.set(id,{...by.get(id),x:x-88,y:y-48,w:176,h:96,root});
    put(central.n.id,cx,cy,true);
    for(const ring of rings)ring.ids.forEach((id,i)=>{
      const a=2*Math.PI*i/ring.ids.length-Math.PI/2;
      put(id,cx+ring.radius*Math.cos(a),cy+ring.radius*Math.sin(a));
    });
    return {...base,width:cx*2,height:cy*2,pos,rings,cx,cy};
  }
  function orbitPath(a,b,reply){
    const x=a.x+a.w/2,y=a.y+a.h/2,dx=b.x+b.w/2-x,dy=b.y+b.h/2-y;
    const k=1/Math.max(Math.abs(dx)/(a.w/2+4),Math.abs(dy)/(a.h/2+4));
    const m=(reply?28:12)/Math.hypot(dx,dy);
    return 'M'+(x+dx*k)+' '+(y+dy*k)+' Q'+(x+dx/2-dy*m)+' '+(y+dy/2+dx*m)+' '+(x+dx*(1-k))+' '+(y+dy*(1-k));
  }
  function installNavigator(){
    const $=id=>document.getElementById(id), create=(tag,p,text,cls)=>{
      const el=document.createElement(tag);if(cls)el.className=cls;
      el.textContent=text||'';p.appendChild(el);return el;
    };
    const titles={workboard:'工作板',hudchat:'会话',flow:'思维流',tree:'时间树',stats:'用量统计',legion:'军团',goals:'目标工作簿'};
    const opener=create('button',document.querySelector('.topbar-left'),'⌘ K','hq-launch');
    opener.title='工作台目录 · ⌘ K';opener.setAttribute('aria-label','工作台目录');
    const dialog=create('dialog',document.body,'','hq-nav');
    dialog.setAttribute('aria-label','工作台目录');
    const top=create('div',dialog,'','hq-row');
    create('strong',top,'工作台目录');
    const close=create('button',top,'关闭  Esc');close.onclick=()=>dialog.close();
    const search=create('input',dialog);search.placeholder='搜索功能、模型、任务和成果';search.type='search';
    const list=create('div',dialog,'','hq-list');
    const read=key=>{try{return JSON.parse(safeGet(key,'[]')).filter(v=>views.includes(v))}catch{return []}};
    const pins=read('hud.pins'),recent=read('hud.recent'),places=new Map();
    let keys=[],index=0;
    function choose(v){
      if(dialog.open)dialog.close();
      if(v===state.view)return;
      pushPosition();
      setView(v);
    }
    function draw(){
      list.replaceChildren();keys=[];index=0;
      const q=search.value.trim().toLowerCase();
      const pick=(title,detail,action,v)=>{
        if(!String(title+' '+detail).toLowerCase().includes(q)||keys.length>=50)return;
        const row=create('div',list,'','hq-row');
        const btn=create('button',row,'','hq-dest');keys.push(btn);
        create('b',btn,title);create('small',btn,detail);
        btn.onclick=()=>{dialog.close();action()};
        if(v){
          const star=create('button',row,pins.includes(v)?'★':'☆');
          star.setAttribute('aria-label','固定 '+title);star.setAttribute('aria-pressed',String(pins.includes(v)));
          star.onclick=()=>{const i=pins.indexOf(v);if(i<0)pins.unshift(v);else pins.splice(i,1);safeSet('hud.pins',JSON.stringify(pins));draw();search.focus()};
        }
      };
      const g=currentGraph();
      const details={workboard:'单聊与群聊实时状态',flow:g.nodes.length+' 个节点',tree:(state.data?.exchanges||[]).length+' 条互发记录',hudchat:(state.data?.tasks||[]).length+' 个任务组',stats:fmtCompact(g.totalTokens||0)+' tok',legion:'成员与分工',goals:'目标、约束与验收'};
      for(const v of new Set([...pins,...recent,...views]))pick(titles[v],(recent.includes(v)?'最近 · ':'')+details[v]+' · ⌥'+(views.indexOf(v)+1),()=>choose(v),v);
      pick('星轨视图','按任务关系展开',()=>{choose('flow');$('layout-orbit')?.click()});
      for(const n of g.nodes.slice(0,300)){
        pick(briefIdentity(n),[n.actionTitle,n.statusLabel].filter(Boolean).join(' · '),()=>{pushPosition();studio.jumpMember(n.id)});
        if(n.artifact&&n.artifact!=='—')pick('关联 · '+n.artifact,briefIdentity(n),()=>{pushPosition();jumpToTree(n.id)});
      }
      for(const t of state.data?.tasks||[])pick(t.title||t.id,'任务组',()=>jumpToHudChat({taskId:t.id}));
      if(!keys.length)create('p',list,'没有匹配记录');
      keys[0]?.classList.add('current');
    }
    function show(){if(dialog.open){dialog.close();return}search.value='';draw();dialog.showModal();search.focus()}
    opener.onclick=show;search.oninput=draw;
    dialog.onclose=()=>{list.replaceChildren();keys=[];opener.focus({preventScroll:true})};
    search.onkeydown=e=>{
      if(e.isComposing||!keys.length)return;
      if(e.key==='Enter'){e.preventDefault();keys[index].click();return}
      if(!['ArrowUp','ArrowDown'].includes(e.key))return;
      e.preventDefault();keys[index].classList.remove('current');
      index=(index+(e.key==='ArrowDown'?1:-1)+keys.length)%keys.length;
      keys[index].classList.add('current');keys[index].scrollIntoView({block:'nearest'});
    };
    document.addEventListener('keydown',e=>{
      if(e.defaultPrevented||e.isComposing||e.repeat)return;
      if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();show();return}
      if(dialog.open||e.target.closest?.('input,textarea,select,[contenteditable]'))return;
      if(e.altKey&&/^Digit[1-5]$/.test(e.code)){e.preventDefault();choose(views[Number(e.code.slice(-1))-1])}
      if(e.key==='Escape'&&!dialog.open&&returns.length&&!state.replaying&&!state.settingsOpen&&!state.selectedId)$('navBack').click();
    });
    function leave(v){
      const panel=$('pane-'+state.view);
      if(panel)places.set(state.view,[...panel.querySelectorAll('[id]')].filter(el=>el.scrollTop||el.scrollLeft).slice(0,12).map(el=>[el.id,el.scrollTop,el.scrollLeft]));
      const i=recent.indexOf(v);if(i>=0)recent.splice(i,1);recent.unshift(v);recent.length=Math.min(3,recent.length);safeSet('hud.recent',JSON.stringify(recent));
    }
    let transition;
    function enter(v,restore){
      const pane=$('pane-'+v);if(!pane)return;
      transition?.cancel();transition=null;
      if(restore)for(const [id,y,x] of places.get(v)||[]){const el=$(id);if(el&&pane.contains(el)){el.scrollTop=y;el.scrollLeft=x}}
      if(effectivePower()==='ac'&&!document.hidden&&document.body.dataset.focus==='focus'&&pane.animate)
        transition=pane.animate([{opacity:.58,transform:'translateY(5px) scale(.993)'},{opacity:1,transform:'none'}],{duration:210,easing:'cubic-bezier(.2,.76,.24,1)'});
    }
    return {show,leave,enter,stop(){transition?.cancel();transition=null}};
  }

  function initStudio(){
    const $=id=>document.getElementById(id), flow=$('pane-flow'), scroll=$('treeScroll');
    const active=()=>!document.hidden&&document.body.dataset.focus==='focus';
    const motion=()=>active()&&effectivePower()==='ac';
    const selector='.vnode[data-id],#nodeLayer .branch[data-id]';
    let hover='',pinned='',graph,sketch='',timer,tipTimer,unread=0,treeKey='',baseline=null,phaseKey='',lastEvent='',audio;
    const make=(tag,cls,where)=>{const x=document.createElement(tag);x.className=cls;where.appendChild(x);return x};
    const banner=make('div','studio-banner',flow);banner.hidden=true;
    const hint=make('button','studio-guide',document.body);hint.hidden=true;
    const news=make('button','studio-news',scroll.parentElement);news.hidden=true;
    const dust=make('div','studio-dust',flow.querySelector('.flow-body'));dust.setAttribute('aria-hidden','true');
    document.body.classList.toggle('studio-mini',!!BOOT.mini);
    let sound=safeGet('hud_sound','off')==='on', ambience=safeGet('hud_ambience','on')!=='off';
    const tips={workboard:'头像下方可查看计时与用量',flow:'悬停看上下游 · 单击展开 · 双击回到会话',tree:'展开分支看细节 · 有新进展时点提示定位',hudchat:'选择会话阅读 · 可从思维流返回原文',stats:'选择模型，查看用量变化',goals:'展开目标查看进度和验收条件',legion:'选择一位成员，查看职责'};
    function learn(v){
      clearTimeout(tipTimer);hint.hidden=true;
      if(!v||safeGet('studio_seen_'+v,'')||BOOT.mini)return;
      hint.textContent=tips[v]+'  ×';hint.hidden=false;
      const finish=()=>{safeSet('studio_seen_'+v,'1');hint.hidden=true};
      hint.onclick=finish;tipTimer=setTimeout(finish,5800);
    }
    function chime(){
      if(window.atelierTouch||!sound||!motion()||audio?.state!=='running')return;
      const tone=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
      tone.frequency.value=620;gain.gain.value=.018;gain.gain.exponentialRampToValueAtTime(.0001,t+.1);
      tone.connect(gain);gain.connect(audio.destination);tone.start();tone.stop(t+.11);
    }
    function refresh(){
      const go=motion()&&state.view==='flow';
      if(!go){
        navigatorHUD?.stop();clearTimeout(timer);hover='';paint();
        flow.querySelectorAll('.hq-seed').forEach(x=>x.remove());
        flow.querySelectorAll('[data-moving]').forEach(x=>{x.getAnimations?.().forEach(a=>a.cancel());delete x.dataset.moving});
      }
      if(!active()&&audio?.state==='running')void audio.suspend().catch(()=>{});
      if(active()&&sound&&motion()&&audio?.state==='suspended')void audio.resume().catch(()=>{});
      document.body.classList.toggle('studio-still',!motion());
      const svg=$('vflowEdgeLayer');
      if(go&&state.flowLayout==='vertical')svg?.unpauseAnimations?.();else svg?.pauseAnimations?.();
      const empty=go&&ambience&&graph&&!graph.nodes.length&&!state.replaying;
      if(empty&&!dust.childNodes.length){
        for(let i=0;i<20;i++){const p=make('i','',dust);p.style.cssText='left:'+(25+i*2.55)+'%;top:'+(34+Math.sin(i*.42)*5)+'%;animation-delay:'+(-i*.29)+'s'}
      }else if(!empty&&dust.childNodes.length)dust.replaceChildren();
      if(!active()&&movie){holdCinema(true)}else if(!active()&&state.replaying){clearTimeout(state.replayTimer);state.replayTimer=null;toggle.textContent='继续'}
      if(!go)flow.querySelectorAll('.studio-arrive,.studio-transfer').forEach(x=>x.classList.remove('studio-arrive','studio-transfer'));
    }
    function paint(){
      const id=hover||pinned;
      const host=state.flowLayout==='vertical'?$('vflowStage'):$('canvasWorld');
      if(!host)return;
      const nodes=host.querySelectorAll(selector);
      const hit=id&&[...nodes].some(el=>el.dataset.id===id);
      const up=new Set(),down=new Set();
      for(const e of host.querySelectorAll('.edge-group[data-from],.route[data-from]')){
        const {from,to}=e.dataset;
        if(hit&&to===id)up.add(from);
        if(hit&&from===id)down.add(to);
        e.classList.toggle('studio-up',!!hit&&to===id);e.classList.toggle('studio-down',!!hit&&from===id);
        e.classList.toggle('studio-away',!!hit&&from!==id&&to!==id);
      }
      for(const el of nodes){
        const k=el.dataset.id;
        el.classList.toggle('studio-hot',!!hit&&k===id);
        el.classList.toggle('studio-up',up.has(k));el.classList.toggle('studio-down',down.has(k));
        el.classList.toggle('studio-away',!!hit&&k!==id&&!up.has(k)&&!down.has(k));
      }
      const n=hit&&graph?.nodes.find(n=>n.id===id);
      if(n)hint.hidden=true;
      banner.hidden=!n;
      if(n)banner.textContent=[briefIdentity(n),n.statusLabel,n.durationLabel,'上游 '+up.size+' · 下游 '+down.size,n.actionTitle].filter(Boolean).join('  ·  ');
    }
    function clear(){hover=pinned='';clearTimeout(timer);paint()}
    function preview(el,delay){
      clearTimeout(timer);
      if(!el){hover='';paint();return}
      timer=setTimeout(()=>{if(el.isConnected){hover=el.dataset.id;paint()}},delay);
    }
    for(const [type,enter] of [['pointerover',true],['pointerout',false],['focusin',true],['focusout',false]]){
      flow.addEventListener(type,e=>{
        const el=e.target.closest(selector);if(!el||el.contains(e.relatedTarget))return;
        if(!movie)preview(enter?el:null,type==='focusin'?0:140);
      });
    }
    flow.addEventListener('click',e=>{
      const el=e.target.closest(selector);
      if(el&&!e.target.closest('.vnode-expand,.otBtn,.otRows')){pinned=el.dataset.id;paint();hint.hidden=true}
      else if(e.target.id==='inspCloseBtn'||e.target.closest('#inspCloseBtn')||e.target.id==='canvasViewport')clear();
    });
    function locate(id){
      const n=graph?.nodes.find(x=>x.id===id);if(!n)return;
      jumpToHudChat({sessionId:n.sessionId||n.id,taskId:n.taskId||'',eventId:n.eventId||''});
    }
    flow.addEventListener('dblclick',e=>{const el=e.target.closest(selector);if(el&&!e.target.closest('.vnode-expand,.otBtn,.otRows'))locate(el.dataset.id)});
    flow.addEventListener('keydown',e=>{
      const el=e.target.closest(selector);
      if(e.key==='Escape'){clear();if(state.replaying){pauseReplay();renderFlow()}return}
      if(!el||e.target.closest('.vnode-expand'))return;
      if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();locate(el.dataset.id);return}
      if(!['ArrowDown','ArrowUp','ArrowRight','ArrowLeft'].includes(e.key))return;
      const id=el.dataset.id, forward=['ArrowDown','ArrowRight'].includes(e.key);
      const cards=[...el.parentElement.closest('#canvasWorld,#vflowStage').querySelectorAll(selector)];
      const edge=graph.edges.find(x=>forward?x.from===id:x.to===id);
      const dest=cards.find(x=>x.dataset.id===(forward?edge?.to:edge?.from))||cards[cards.indexOf(el)+(forward?1:-1)];
      if(dest){
        e.preventDefault();e.stopPropagation();(dest.querySelector('.vnode-head')||dest).focus({preventScroll:true});
        if(state.flowLayout!=='vertical')focusCanvasStage('',dest.dataset.id);
        else dest.scrollIntoView({block:'nearest',behavior:motion()?'smooth':'instant'});
      }
    },true);
    const slider=make('input','studio-scrub',$('replayHud'));
    slider.type='range';slider.min='1';slider.setAttribute('aria-label','浏览回放步骤');
    const toggle=make('button','studio-play',$('replayHud'));toggle.textContent='暂停';
    let resume;
    toggle.onclick=()=>{
      if(movie){holdCinema(!movie.paused);return}
      if(!state.replaying)return;
      if(state.replayTimer!==null){clearTimeout(state.replayTimer);state.replayTimer=null;toggle.textContent='继续'}
      else {toggle.textContent='暂停';resume?.()}
    };
    slider.oninput=()=>{
      if(movie){movie.seek(Number(slider.value));return}
      clearTimeout(state.replayTimer);state.replayTimer=null;state.replayStep=Number(slider.value);
      toggle.textContent='继续';resume?.(true);
    };
    function frame(tick,max){resume=tick;slider.max=String(max);slider.value=String(state.replayStep)}
    function graphUpdate(g){
      if(!g.nodes.length)pinned=hover='';
      const k=state.scope+'|'+state.flowLayout;
      if(sketch!==k)graph=null;
      if(sketch!==k){clear();sketch=k;phaseKey='';lastEvent=''}
      const previous=sketch===k?graph:null;
      graph=g;
      const focus=g.nodes.find(n=>n.status==='blocked'||n.status==='waiting')||g.nodes.find(n=>n.status==='running');
      flow.style.setProperty('--hq-active',focus?mapTint(focus):'var(--accent)');
      if(previous&&motion()&&!state.replaying){
        const old=new Map(previous.nodes.map(n=>[n.id,n]));
        let budget=3;
        for(const n of g.nodes){
          const pre=old.get(n.id);if(!pre||!budget||pre.status===n.status)continue;
          const node=flow.querySelector((state.flowLayout==='vertical'?'.vnode':'.branch')+'[data-id="'+CSS.escape(n.id)+'"]');
          if(!node||node.querySelector('.hq-seed'))continue;
          budget--;node.classList.add('studio-arrive');
          const target=node.querySelector('.vnode-head')||node;
          for(let j=0;j<6;j++){
            const dot=make('i','hq-seed',target);dot.setAttribute('aria-hidden','true');
            dot.style.setProperty('--x',Math.cos(j*Math.PI/3)*65+'px');dot.style.setProperty('--y',Math.sin(j*Math.PI/3)*34+'px');
            dot.style.animationDirection=isDoneStatus(n.status)?'normal':'reverse';
            dot.onanimationend=dot.onanimationcancel=()=>dot.remove();
          }
        }
      }
      const ex=(state.data?.exchanges||[]).find(x=>state.scope==='live'||x.taskId===state.scope);
      const signature=ex&&[ex.id,ex.state,ex.replyVerified,ex.answered,ex.waitsForUser].join('|');
      if(!state.replaying&&signature&&phaseKey!==signature){
        if(phaseKey&&motion()){
          const ids=[ex.from?.sessionId,ex.to?.sessionId];
          if(ids.every(Boolean))for(const edge of flow.querySelectorAll('g[data-from]')){
            if(edge.dataset.from===ids[0]&&edge.dataset.to===ids[1])edge.classList.add('studio-transfer');
          }
          for(const el of flow.querySelectorAll(selector)){
            if(ids.includes(el.dataset.id))el.classList.add('studio-arrive');
          }
          if(ex.replyVerified||ex.waitsForUser)chime();
        }
        phaseKey=signature;
      }
      if(ex&&!state.replaying){
        const label=phaseOf(ex)[1];
        const info=[ex.from?.shortModel||ex.from?.modelName,ex.to?.shortModel||ex.to?.modelName].filter(Boolean).join(' → ');
        const msg=info+' · '+label;
        if(lastEvent!==msg){eventBtn.textContent=msg;lastEvent=msg}
        eventBtn.onclick=()=>{pushPosition();jumpToTree('ex:'+ex.id)};
      }
      eventBtn.hidden=!ex||state.replaying;
      refresh();paint();
    }
    const eventBtn=make('button','studio-event',flow);eventBtn.hidden=true;eventBtn.setAttribute('aria-live','polite');
    flow.insertBefore(eventBtn,$('replayHud'));
    flow.addEventListener('animationend',e=>{if(e.animationName==='studio-arrive'||e.animationName==='studio-transfer')e.target.classList.remove(e.animationName)});
    function reset(){unread=0;news.hidden=true}
    function tree(items,key,live){
      const next=new Map(items.slice(0,512).map(i=>[i.id,i.stateGroup+'|'+(i.ex?.state||i.node?.statusLabel||'')]));
      if(treeKey!==key||!live||!baseline||scroll.scrollTop<=5)reset();
      else{
        let latest=null;
        for(const i of items.slice(0,512)){
          if((baseline.has(i.id)&&baseline.get(i.id)!==next.get(i.id))||(!baseline.has(i.id)&&i.tsMs>lastTime)){
            unread++;if(!latest||i.tsMs>latest.tsMs)latest=i;
          }
        }
        if(latest){
          news.hidden=false;news.textContent=unread+' 条新进展';
          news.onclick=()=>{reset();pushPosition();jumpToTree(latest.id)};
        }
      }
      baseline=next;treeKey=key;lastTime=items.reduce((v,x)=>Math.max(v,x.tsMs||0),0);
    }
    let lastTime=0;
    scroll.addEventListener('scroll',()=>{if(scroll.scrollTop<=5)reset()},{passive:true});
    function prefs(pop){
      const box=pop.querySelector('[data-pmo]')?.closest('.pop-section');if(!box)return;
      for(const [name,key,get,set] of [
        ['空闲光点','hud_ambience',()=>ambience,v=>ambience=v],
        ['操作音','hud_sound',()=>window.atelierTouch?.enabled??sound,v=>{sound=v;window.atelierTouch?.set(v)}]
      ]){
        const btn=make('button','studio-option',box);
        const sync=()=>{btn.textContent=name+' · '+(get()?'开启':'关闭');btn.setAttribute('aria-pressed',String(get()))};
        sync();btn.onclick=()=>{
          set(!get());safeSet(key,get()?'on':'off');sync();refresh();
          if(key==='hud_sound'&&sound&&!window.atelierTouch&&motion()&&window.AudioContext){
            audio ||= new AudioContext();audio.resume().then(chime).catch(()=>{});
          }else if(!sound&&audio){audio.close().catch(()=>{});audio=null}
        };
      }
    }
    window.addEventListener('pagehide',()=>{clearTimeout(timer);clearTimeout(tipTimer);audio?.close().catch(()=>{});audio=null});
    const share=!embedded&&typeof BroadcastChannel==='function' && BOOT.mode==='http' && BOOT.token
        ? new BroadcastChannel('hud-location-'+BOOT.token.slice(-16)) : null;
    const link=make('button','studio-link',document.body);link.hidden=true;
    let lastId='';
    function sendLocation(id){
      if(!share||!id||typeof id!=='string'||id.length>110)return;
      lastId=id;link.hidden=true;share.postMessage({id,mini:!!BOOT.mini});
    }
    if(share)share.onmessage=({data})=>{
      if(data?.dock && !BOOT.mini && !data.id){setView('flow');return}
      if(!data||typeof data.id!=='string'||data.id===lastId||data.mini===!!BOOT.mini)return;
      if(!/^[a-zA-Z0-9:_-]{1,110}$/.test(data.id))return;
      const id=data.id;
      link.textContent=BOOT.mini?'查看主窗所选':'查看小窗所选';link.hidden=false;
      link.onclick=()=>{link.hidden=true;lastId=id;jumpToHudChat(id.startsWith('task:')?{taskId:id}:{sessionId:id})};
    };
    window.addEventListener('pagehide',()=>share?.close());
    if(BOOT.mini&&share){
      const dock=make('button','hq-dock',document.querySelector('.topbar-right'));dock.textContent='联看';dock.title='同步当前定位并查看思维流';
      dock.onclick=()=>{if(lastId)sendLocation(lastId);if(share)share.postMessage({dock:true,mini:true,id:lastId});setView('flow')};
    }
    function jumpMember(id){
      state.scope='live';state.activeGraph=state.data?.graph||null;state.statusFilter='all';state.filterModelKey=null;
      setView('flow');
      const n=graph?.nodes.find(x=>x.id===id||x.sessionId===id);
      if(!n)return;
      state.selectedId=pinned=n.id;state.foldDone=false;renderFlow();
      if(state.flowLayout!=='vertical'){focusCanvasStage('',n.id);renderInspector(n.id)}
      else flow.querySelector('.vnode[data-id="'+CSS.escape(n.id)+'"]')?.scrollIntoView({block:'center',behavior:motion()?'smooth':'instant'});
    }
    learn(state.view);
    return {graphUpdate,paint,refresh,tree,prefs,frame,clear,sendLocation,jumpMember,view(v){clear();learn(v);refresh()},start(){toggle.textContent='暂停'}};
  }

  studio=initStudio();navigatorHUD=installNavigator();
  // Expose minimal read-only debug hook for Playwright verification
  window.__HUD_DEBUG__ = { setView, getState: () => ({ view: state.view, power: effectivePower(), statsAgent: state.statsAgent, hasStats: Boolean(state.statsData), graphNodes: currentGraph().nodes.length }) };

function hudDial(button,select,enabled){
 const names=['星图','网格','日历','索引']
 const wheel=document.createElement('span'),label=document.createElement('span')
 wheel.className='qh-wheel';label.className='qh-name'
 wheel.setAttribute('aria-hidden','true')
 wheel.innerHTML='<i></i><i></i><i></i><i></i>'
 button.classList.add('qh-dial')
 button.replaceChildren(wheel,label)
 button.type='button'
 button.title='单击打开或收起四视图 · 左右拖动切换 · 方向键选择'
 button.setAttribute('aria-label','四视图')
 button.setAttribute('aria-haspopup','dialog')
 // Show destinations only while dragging. No room or remote request until release.
 const strip=document.createElement('div')
 strip.className='qh-preview';strip.hidden=true;strip.setAttribute('aria-hidden','true')
 const drawings=[
  'M6 7l4 4m4-1 3-4m-3 8 4 3M10 14l-3 4M4 4a1.6 1.6 0 1 0 .01 0M19 2a1.6 1.6 0 1 0 .01 0M6 18a1.6 1.6 0 1 0 .01 0M20 17a1.6 1.6 0 1 0 .01 0M12 9a3 3 0 1 0 .01 0',
  'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  'M4 6h16v14H4zM4 10h16M8 4v4M16 4v4M8 14h1M12 14h1M16 14h1M8 17h1',
  'M4 6h1M9 6h11M4 12h1M9 12h11M4 18h1M9 18h11'
 ]
 const slots=names.map((name,i)=>{
   const slot=document.createElement('span')
   slot.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+drawings[i]+'"/></svg>'
   slot.append(name);strip.append(slot);return slot
 })
 function preview(i){
   if(strip.hidden){
     if(!strip.isConnected)document.body.append(strip)
     strip.hidden=false
     const r=button.getBoundingClientRect(),z=strip.currentCSSZoom||1
     strip.style.left=Math.max(6,Math.min(innerWidth/z-strip.offsetWidth-6,(r.left+r.width/2)/z-strip.offsetWidth/2))+'px'
     strip.style.top=(r.bottom/z+6+strip.offsetHeight<innerHeight/z?r.bottom/z+6:Math.max(4,r.top/z-strip.offsetHeight-6))+'px'
     if(allowed())strip.animate([{opacity:0,transform:'translateY(-4px)'},{opacity:1,transform:'none'}],{duration:145,easing:'ease-out'})
   }
   slots.forEach((s,k)=>s.classList.toggle('target',k===i))
 }
 let n=0,angle=0,drag=null,ignore=false
 const allowed=()=>enabled()&&document.body.dataset.power==='ac'&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 function turn(degrees){
  const prior=getComputedStyle(wheel).transform
  wheel.getAnimations().forEach(a=>a.cancel())
  const target='rotate('+degrees+'deg)'
  wheel.style.transform=target
  if(!allowed())return
  const matrix=new DOMMatrix(prior==='none'?undefined:prior)
  let from=Math.atan2(matrix.b,matrix.a)*180/Math.PI
  from+=360*Math.round((degrees-from)/360)
  const delta=degrees-from,dir=Math.sign(delta)||1
  if(Math.abs(delta)<5)from=degrees-dir*34
  const frame=x=>'rotate('+x+'deg)'
  wheel.animate([{transform:frame(from)},{transform:frame(degrees+dir*10),offset:.62},{transform:frame(degrees-dir*3),offset:.84},{transform:target}],{duration:440,easing:'cubic-bezier(.23,.72,.27,1)'})
  Array.from(wheel.children).forEach((el,k)=>el.animate([{transform:'scale(1)'},{transform:'scale(.76) translateY('+(k<2?'-2px':'2px')+')'},{transform:'scale(1)'}],{duration:290,delay:k<2?0:55,easing:'ease-out'}))
 }
 function sync(i,open,animate=true){
  const next=Number.isInteger(i)&&i>=0&&i<4?i:n
  let d=next-n;if(d>2)d-=4;if(d< -2)d+=4
  n=next;angle+=90*d
  if(animate)turn(angle);else wheel.style.transform='rotate('+angle+'deg)'
  button.setAttribute('aria-expanded',String(open))
  button.dataset.mode=String(n)
  label.textContent='四视图'
 }
 sync(0,false,false)
 button.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return
  ignore=false;drag={x:e.clientX,y:e.clientY,id:e.pointerId,index:n,amount:0}
  button.setPointerCapture(e.pointerId)
 })
 button.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=drag.y-e.clientY
  const distance=Math.abs(dx)>=Math.abs(dy)?dx:dy
  if(Math.abs(distance)<7&&!drag.moved)return
  drag.moved=true;drag.amount=Math.max(-3,Math.min(3,Math.round(distance/28)))
  preview((drag.index+drag.amount+4)%4)
  label.textContent=names[(drag.index+drag.amount+4)%4]
  if(allowed()){wheel.getAnimations().forEach(a=>a.cancel());wheel.style.transform='rotate('+(angle+Math.max(-270,Math.min(270,distance*3.2)))+'deg)'}
 })
 button.addEventListener('pointerup',e=>{
  if(drag?.id!==e.pointerId)return
  const last=drag;drag=null;strip.hidden=true
  if(!last.moved)return
  ignore=true;setTimeout(()=>ignore=false,350)
  label.textContent='四视图'
  if(last.amount)select((last.index+last.amount+4)%4)
  else turn(angle)
 })
 function stop(){strip.hidden=true;if(drag){drag=null;label.textContent='四视图';turn(angle)}}
 button.addEventListener('pointercancel',stop)
 document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||!drag)return
  e.preventDefault();e.stopPropagation();stop();ignore=true
 },true)
 button.addEventListener('lostpointercapture',stop)
 button.addEventListener('keydown',e=>{
  const delta={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[e.key]
  if(delta){e.preventDefault();e.stopPropagation();select((n+delta+4)%4)}
 })
 button.addEventListener('click',e=>{
  if(ignore&&e.detail){e.preventDefault();e.stopImmediatePropagation();ignore=false;return}
  turn(angle+90);angle+=90
 },true)
 return sync
}

  const dial=document.createElement('button')
  dial.id='qh-quick'
  document.querySelector('.topbar-left')?.prepend(dial)
  const frame=document.getElementById('hudchatFrame')
  let queued=null,delay=0,seq=0,mode=0
  function post(){
    if(!queued||state.view!=='hudchat'||!state.hudchatLoaded||!state.baseOrigin)return
    frame.contentWindow?.postMessage(queued,state.baseOrigin)
  }
  function quick(target){
    if(state.view!=='hudchat')setView('hudchat')
    queued={type:'qh-open-views',target,seq:++seq,frameKey}
    clearTimeout(delay)
    post()
    delay=setTimeout(()=>{if(queued){post();queued=null}},4500)
  }
  const syncDial=hudDial(dial,quick,()=>document.body.classList.contains('st2'))
  dial.onclick=()=>quick(null)
  let lastWheel=-Infinity
  dial.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey)return
    const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY
    if(!delta)return
    e.preventDefault()
    const now=performance.now()
    if(now-lastWheel>180)quick((mode+(delta>0?1:3))%4)
    lastWheel=now
  },{passive:false})
  dial.title='四视图 · 点开、滚动或拖动切换星图、网格、日历、索引'
  dial.addEventListener('pointerup',()=>{if(queued)document.querySelector('.oNav[aria-expanded=true]')?.click()})

  window.addEventListener('message',e=>{
   if(e.source!==frame.contentWindow||e.origin!==state.baseOrigin)return
   if(e.data?.type==='qh-ready'){post();return}
   if(e.data?.type!=='qh-views-state')return
   if(queued&&e.data.seq===queued.seq){queued=null;clearTimeout(delay)}
   const next=e.data.mode,changed=mode!==next
   mode=next;syncDial(next,!!e.data.open,changed)
  })
  frame.addEventListener('load',()=>requestAnimationFrame(post))
  document.getElementById('mainSeg').addEventListener('click',()=>{
    if(state.view!=='hudchat'){queued=null;syncDial(mode,false,false)}
  })

  if(embedded){
    const modes=['vertical','canvas','orbit']
    const initial=boardURL.get('boardView')
    const scope=boardURL.get('boardScope')
    if(modes.includes(initial))state.flowLayout=initial
    state.scopeChosen=true
    if(validFlowTask(scope))state.scope=scope
    window.addEventListener('message',event=>{
      if(event.source!==parent||event.data?.type!=='board-layout')return
      const next=event.data.layout
      if(!modes.includes(next))return
      if(state.view!=='flow')setView('flow')
      if(state.flowLayout!==next)document.getElementById('layout-'+next)?.click()
    })
  }
  observeInputs();
  syncChatVisibility();
  renderAll();
  if (transport.isPanel) window.alma.onMessage(onMessage);
  transport.send({ type: 'ready' });
  requestAnimationFrame(updateSegThumb);
})();
/* ALMA-STUDIO-2:BEGIN */
/* Keep event IDs, replay cursors, ingest, and original native data intact. */
;(()=>{
 const find=id=>document.getElementById(id)
 function ready(){
  const header=find('mainSeg')
  if(!header||document.getElementById('studio2-toggle'))return
  let on=true;try{on=hudPrefRead('studio-v2-live')!=='off'}catch{}
  const control=document.createElement('button')
  control.type='button';control.id='studio2-toggle';control.title='Studio 2.1 · 切换原版和增强过渡'
  function apply(){document.body.classList.toggle('st2',on);control.textContent=on?'4.0':'原版';control.setAttribute('aria-pressed',String(on))}
  control.onclick=()=>{on=!on;apply();try{localStorage.setItem('studio-v2-live',on?'on':'off')}catch{}}
  document.querySelector('.topbar-right')?.prepend(control);apply()

 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready()
})()

/* ALMA-STUDIO-2:END */

/* Folio · toolbar shared by the host and the local reader. Always use the
   original actions. The rail occupies the header only, never the text. */
;(()=>{
 const init=()=>{
 const doc=document,body=doc.body,group=!!window.__HUDCHAT_SHIM__,q=s=>doc.querySelector(s)
 const head=q(group?'main>header':'.topbar'),host=group?head:q('.topbar-right')
 if(!host||q('.foldKey')||body.classList.contains('mini'))return
 body.classList.add('foldReady','folio')
 body.dataset.folio='2026.12.28-r4'
 const make=(p,t,c,s='')=>{const a=doc.createElement(t);a.className=c;a.textContent=s;p.append(a);return a}
 const canMove=()=>!doc.hidden&&body.dataset.power==='ac'&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&(group?read('studio-v2-live')!=='off':body.classList.contains('st2'))
 function read(k){try{return localStorage.getItem(k)}catch{}}
 function save(k,s){try{localStorage.setItem(k,s)}catch{}}
 const glyph={
  tools:'M4 10h4l10-5v14L8 14H4a2 2 0 0 1 0-4ZM8 14l2 6H7l-2-6M21 10v4',
  plus:'M4 10a6 6 0 1 0 12 0 6 6 0 1 0-12 0m11 5 5 5M7 10h6m-3-3v6',
  minus:'M4 10a6 6 0 1 0 12 0 6 6 0 1 0-12 0m11 5 5 5M7 10h6',
  fit:'M3 5v14M21 5v14M6 12h12m-9-3-3 3 3 3m6-6 3 3-3 3',
  pin:'M8 3h8m-7 0v6l-4 5v1h14v-1l-4-5V3m-3 12v6',
  find:'M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0m12 5 6 6',
  file:'M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 10h18',
  compare:'M9 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4m6 0h4a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-4M12 3v18M6 9h3m6 5h3',
  clock:'M4 7V3m0 4h4M4 7a9 9 0 1 1-1 8m9-8v5l4 2',
  more:'M4 11.9v.2M12 11.9v.2M20 11.9v.2',
  side:'M3 5h18v14H3zM9 5v14',
  sync:'M4 5v5h5M20 19v-5h-5M4 10a8 8 0 0 1 15-2M20 14a8 8 0 0 1-15 2',
  settings:'M3 7h3m6 0h9M3 17h9m6 0h3M6 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0m6 10a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  window:'M10 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5M14 3h7v7m0-7L10 14',
  text:'M4 5h16v4M12 5v14M9 19h6',message:'M4 4h16v13H9l-5 4zM8 9h8m-8 4h5',sun:'M7 12a5 5 0 1 0 10 0 5 5 0 1 0-10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1'
 }
 const icon=k=>'<svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" stroke-width="'+(k==='more'?3.5:1.65)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+glyph[k]+'"/></svg>'
 const key=make(host,'button','foldKey'),rail=make(body,'div','folioRail'),extra=make(body,'div','foldTools folioExtra'),tip=make(body,'div','folioTip')
 const label=group?'阅读工具':'更多工具'
 const pref='folio-pin-'+(group?'reader':'app')
 let pinned=read(pref)==='yes',opened=false,soft=false,animation=null,returnTo=null,timer=0,lastY=0,frame=0,focusKey
 const safe=()=>!body.matches('.locked,.protected')
 let parentDoc=null
 if(group&&parent!==window)try{
   if(parent.location.origin===location.origin&&parent.document.getElementById('hudchatFrame')?.contentWindow===window){
     parentDoc=parent.document;parentDoc.body.classList.add('folioNested');body.classList.add('folioEmbedded')
     addEventListener('pagehide',()=>parentDoc.body.classList.remove('folioNested'),{once:true})
   }
 }catch{}
 const hint=(b,text)=>{b.setAttribute('aria-label',text);b.title=text;b.type='button'}
 hint(key,label);key.innerHTML=icon('tools');key.setAttribute('aria-expanded','false')
 key.setAttribute('aria-controls','folio-tools')
 rail.id='folio-tools';rail.hidden=extra.hidden=tip.hidden=true
 rail.setAttribute('role','toolbar');rail.setAttribute('aria-label',label)
 extra.setAttribute('role','group');extra.setAttribute('aria-label','更多工具')
 const hideTip=()=>{clearTimeout(timer);tip.hidden=true}
 function showTip(b){
   hideTip();timer=setTimeout(()=>{
    if(!b.isConnected||!b.offsetWidth)return
    tip.textContent=b.title;tip.hidden=false;let r=b.getBoundingClientRect()
    tip.style.top=(r.bottom+7)+'px';tip.style.left=Math.max(5,Math.min(innerWidth-tip.offsetWidth-5,r.left+(r.width-tip.offsetWidth)/2))+'px'
   },260)
 }
 function anchor(){
  const rect=key.getBoundingClientRect();if(!rect.width)return
  const z=key.currentCSSZoom||1,k={left:rect.left/z,right:rect.right/z,top:rect.top/z,bottom:rect.bottom/z,height:rect.height/z}
  const width=innerWidth/z,height=innerHeight/z
  const right=Math.max(4,width-k.left+4)
  rail.style.right=right+'px';rail.style.top=Math.max(2,k.top+(k.height-36)/2)+'px'
  rail.style.maxWidth=Math.max(56,width-right-Math.max(4,head.getBoundingClientRect().left/z+4))+'px'
  head.style.setProperty('--fr-space',(rail.offsetWidth+4)+'px')
  extra.style.right=Math.max(6,width-k.right)+'px'
  extra.style.top=(k.bottom+7)+'px';extra.style.maxHeight=Math.max(100,height-k.bottom-15)+'px'
 }
 function move(open){
  // Reveal the rail from the fixed round key without stretching its glyphs.
  // Capture the current mask before reversing a gesture in flight.
  const old=animation&&getComputedStyle(rail)
  const from=old?{opacity:old.opacity,clipPath:old.clipPath}:null
  animation?.cancel();animation=null
  rail.hidden=false;rail.inert=!open;rail.style.pointerEvents=open?'':'none'
  if(!canMove()||!rail.animate){rail.hidden=!open;return}
  const rest={opacity:1,clipPath:'inset(0 0 0 0 round 18px)'}
  const fold={opacity:0,clipPath:'inset(3px 0 3px calc(100% - 30px) round 18px)'}
  const a=animation=rail.animate(open?[from||fold,rest]:[from||rest,fold],
    {duration:open?315:190,easing:open?'cubic-bezier(.18,.78,.22,1)':'cubic-bezier(.4,0,.75,.4)'})
  a.onfinish=()=>{if(animation===a){rail.hidden=!open;animation=null}}
 }
 function dismiss(){hideTip();extra.hidden=true;focusKey?.setAttribute('aria-expanded','false')}
 function close(force=false,scroll=false){
  dismiss();if(!opened||pinned&&!force)return
  soft=scroll;opened=false;key.setAttribute('aria-expanded','false');body.classList.remove('folioOpen');move(false)
 }
 const getActions=()=>{
  const actions=[]
  const add=(name,sign,fn,primary=0)=>actions.push({name,sign,fn,primary})
  const link=(name,sign,sel,primary=0,root=doc)=>{
   const b=root?.querySelector(sel)
   if(b&&!b.disabled&&!b.hidden)add(name,sign,()=>b.click(),primary)
  }
  if(group){
   link('查找','find','#find',1)
   const font=d=>{let px=parseFloat(getComputedStyle(body).getPropertyValue('--reading-size'))||15.5
     if(typeof call==='function')call('font',String(d?px+d:15.5))
     else window.setDesktopText?.(d?px+d:15.5)
   }
   add('缩小字号','minus',()=>font(-1),3);add('放大字号','plus',()=>font(1),3)
   add(body.classList.contains('folioWide')?'舒适宽度':'适合窗口','fit',()=>{let on=body.classList.toggle('folioWide');save('folio-width',on?'wide':'book');window.folioLocate?.();if(opened)build()},4)
   link('文件','file','#documents',2)
   link('反驳对照','compare','#heading .lensOpen',1)
   link('45 秒回放','clock','#heading .lensOpen + .lensOpen',2)
   link('一起讨论','message','#round-open')
   link('对话','message','#dialog');link('群聊','message','#team');link('思维流','window','#hudFlowJump')
   link('四视图','side','header .st2-trigger.qh-dial')
   link('成员与来源','side','#taskMenu');link('交接','file','#handover')
   if(q('#models button'))add(body.classList.contains('filterUp')?'收起筛选':'成员筛选','settings',()=>body.classList.toggle('filterUp'))
   link('移动到项目','file','#heading .hud-project')
   link('迷你窗口','window','#mini-launch');link('用量','clock','#usage')
   add('恢复字号','text',()=>font(0))
   for(const b of doc.querySelectorAll('header .st2-trigger:not(.qh-dial)'))if(!b.hidden)add(b.title||b.textContent||'研读','text',()=>b.click())
   if(!parentDoc)link('切换明暗','sun','#theme')
  }
  const app=group?parentDoc:doc
  if(app){
   const quick=(n,i,s)=>link(n,i,s,group?0:1,app)
   quick('目录与搜索','find','.hq-launch');quick('同步','sync','#refreshBtn');quick('外观与通道','settings','#settingsBtn');quick('独立窗口','window','#openWideBtn')
   link('建立主目标','plus','.wb-empty .wb-summary',0,app)
   link(app.body.classList.contains('st2')?'原版动效':'增强动效','sun','#studio2-toggle',0,app)
   link('用量速览','clock','#topRatePill',0,app)
   for(const b of app.querySelectorAll('#mainSeg .seg-btn'))if(!b.offsetWidth&&!body.hasAttribute('data-olio'))add(b.querySelector('.seg-full')?.textContent||b.textContent,'side',()=>b.click())
  }
  return actions
 }
 function build(){
   dismiss();rail.replaceChildren();extra.replaceChildren()
   const avail=(key.getBoundingClientRect().left-head.getBoundingClientRect().left)/(key.currentCSSZoom||1)
   const count=Math.max(0,Math.floor((avail-(group?158:284))/33))
   const list=getActions().filter(x=>x.name!=='外观与通道'),shown=[]
   function tool(parent,name,sign,fn){
    const b=make(parent,'button','folioTool');b.innerHTML=icon(sign);hint(b,name)
    if(parent===extra)make(b,'span','',name)
    else {b.onpointerenter=b.onfocus=()=>showTip(b);b.onpointerleave=b.onblur=hideTip}
    b.onclick=fn;return b
   }
   // Keep the original action and permission checks. Group only overflow items.
   const parts=['阅读','讨论与资料','视图与窗口','工作台']
   const section=a=>{
     if(['minus','fit','text'].includes(a.sign)||a.name==='放大字号'||a.name==='查找')return 0
     if(['message','file','compare'].includes(a.sign)||['45 秒回放','成员与来源','成员筛选','收起筛选'].includes(a.name))return 1
     if(['side','window'].includes(a.sign))return 2
     return 3
   }
   const inlineActions=list.filter(a=>shown.includes(a))
   function place(a,inline){
     const b=tool(inline?rail:extra,a.name,a.sign,()=>{dismiss();if(!pinned&&!['plus','minus','fit','text'].includes(a.sign))close();if(safe())a.fn()})
     if(inline&&['minus','compare'].includes(a.sign))b.classList.add('folioSplit')
   }
   inlineActions.forEach(a=>place(a,true))
   parts.forEach((title,i)=>{
     const row=list.filter(a=>!shown.includes(a)&&section(a)===i)
     if(!row.length)return
     make(extra,'div','frToolTitle',title)
     row.forEach(a=>place(a,false))
   })
   focusKey=tool(rail,'更多工具','more',event=>{
     hideTip();extra.hidden=!extra.hidden;focusKey.setAttribute('aria-expanded',String(!extra.hidden))
     if(!extra.hidden){
       extra.scrollTop=0
       if(!group&&!event.detail)extra.querySelector('button')?.focus({preventScroll:true})
       if(group&&canMove())extra.animate([{opacity:0,clipPath:'inset(0 0 calc(100% - 30px) calc(100% - 40px) round 16px)'},{opacity:1,clipPath:'inset(0 round 18px)'}],{duration:240,easing:'cubic-bezier(.18,.8,.24,1)'})
     }
   })
   extra.id='folio-more';focusKey.setAttribute('aria-controls',extra.id)
   focusKey.setAttribute('aria-expanded','false')
   const pin=tool(rail,pinned?'取消固定':'固定工具栏','pin',()=>{
    pinned=!pinned;save(pref,pinned?'yes':'no');pin.setAttribute('aria-pressed',String(pinned));hint(pin,pinned?'取消固定':'固定工具栏');hideTip()
   })
   pin.classList.add('folioSplit');pin.setAttribute('aria-pressed',String(pinned))
 }
 function open(focus=false){
   if(!safe()||!key.offsetWidth)return
   soft=false;opened=true;body.classList.add('folioOpen');key.setAttribute('aria-expanded','true')
   build();move(true);anchor()
   if(!group&&focusKey&&extra.hidden)focusKey.click();if(focus)extra.querySelector('button')?.focus({preventScroll:true})
 }
 if(!group){
    pinned=false;rail.style.setProperty('display','none','important')
    const gear=make(host,'button','quickSettings')
    hint(gear,'外观与通道');gear.innerHTML=icon('settings')
    gear.onclick=e=>{e.stopPropagation();if(safe())q('#settingsBtn')?.click()}
    gear.setAttribute('aria-controls','settingsPopover')
    gear.setAttribute('aria-expanded','false')
    const settings=q('#settingsPopover')
    if(settings)new MutationObserver(()=>gear.setAttribute('aria-expanded',String(!settings.hidden))).observe(settings,{attributes:true,attributeFilter:['hidden']})
    host.insertBefore(gear,key)
    gear.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M9 4l1-2h4l1 2 2 1 2-.3 2 3.5-1 2v3.6l1 2-2 3.5-2-.3-2 1-1 2h-4l-1-2-2-1-2 .3-2-3.5 1-2v-3.6l-1-2 2-3.5 2 .3z"/></svg>'
    key.innerHTML=icon('more')
 }
 const inside=e=>[key,rail,extra].some(n=>n.contains(e.target))
 key.onclick=e=>{if(opened){close(true);soft=false}else open(e.detail===0)}
 key.onpointerenter=key.onfocus=()=>{if(!opened)showTip(key)};key.onpointerleave=key.onblur=hideTip
 doc.addEventListener('pointerdown',e=>{if(!inside(e)){soft=false;close()}},true)
 doc.addEventListener('keydown',e=>{
  if(opened&&e.key==='Escape'&&!q('dialog[open]')&&!e.target.closest('input,textarea,[contenteditable=true]')){
   e.preventDefault();e.stopImmediatePropagation()
   close(true);key.focus({preventScroll:true})
  }else if(opened&&!extra.hidden&&extra.contains(e.target)&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key)){
   const buttons=[...extra.querySelectorAll('button')],at=buttons.indexOf(e.target)
   const next={Home:0,End:buttons.length-1,ArrowLeft:at-1,ArrowRight:at+1,ArrowUp:at-2,ArrowDown:at+2}[e.key]
   e.preventDefault();e.stopPropagation()
   buttons[Math.max(0,Math.min(buttons.length-1,next))]?.focus()
  }else if(opened&&rail.contains(e.target)&&['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
   const buttons=[...rail.querySelectorAll('button')],at=buttons.indexOf(e.target),n=buttons.length
   e.preventDefault();buttons[e.key==='Home'?0:e.key==='End'?n-1:(at+n+(e.key==='ArrowLeft'?-1:1))%n]?.focus({preventScroll:true})
  }
 },true)
 if(group){
   const sc=q('#scroll')
   body.classList.toggle('folioWide',read('folio-width')==='wide')
   sc?.addEventListener('scroll',()=>{
    hideTip();if(frame)return
    frame=requestAnimationFrame(()=>{frame=0;let top=sc.scrollTop,delta=top-lastY
     if(Math.abs(delta)<9&&top>0)return
     lastY=top
     if(!pinned&&opened&&delta>8&&!rail.matches(':focus-within:has(:focus-visible)'))close(false,true)
     else if(soft&&delta<0&&safe()&&!q('dialog[open]'))open()
    })
   },{passive:true})
   const quick=make(host,'button','quickRead','对照');host.insertBefore(quick,key);hint(quick,'反驳对照')
   quick.onclick=()=>q('#heading .lensOpen')?.click()
   let previous=null
   const sync=()=>{let a=q('#heading .lensOpen');quick.hidden=!a
    if(previous!==a){previous=a;if(opened){build();anchor()}}
    if(!q('#models button'))body.classList.remove('filterUp')
   }
   new MutationObserver(sync).observe(q('#heading'),{childList:true,subtree:true});sync()
   if(parentDoc)parentDoc.addEventListener('pointerdown',()=>close(),true)
 }else{
   doc.addEventListener('scroll',e=>{
    const el=e.target
    if(!el.matches?.('.view-pane,.hg-panel,.pane-scroll,.tree-list,.flow-scroll,.stats-scroll'))return
    let d=el.scrollTop-lastY;lastY=el.scrollTop
    if(d>8)close(false,true);else if(soft&&d< -8)open()
   },true)
 }
 new MutationObserver(()=>{if(!safe()||!key.offsetWidth){close(true);soft=false}else if(opened){anchor()}}).observe(body,{attributes:true,attributeFilter:['class','data-view']})
 addEventListener('resize',()=>{if(opened){build();anchor()}})
 addEventListener('blur',()=>close())
 if(pinned)requestAnimationFrame(()=>open())
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init()
})()


/* Olio / local appearance. Do not replace the host's controls or message DOM. */
;(()=>{
let ready=false
function mount(){
 if(ready)return
 const d=document,b=d.body,group=!!window.__HUDCHAT_SHIM__,q=s=>d.querySelector(s)
 if(!b||b.classList.contains('mini')||!q('.foldKey'))return
 ready=true
 let parentHost=null
 try{if(group&&parent!==window&&parent.document.querySelector('.app-shell'))parentHost=parent.document.body}catch{}
 const read=k=>{try{return localStorage.getItem('olio2-'+k)}catch{}}
 const put=(k,v)=>{try{localStorage.setItem('olio2-'+k,v)}catch{}}
 const hostTheme=()=>Array.isArray(window.__olioHost)&&window.__olioHost.length===3
 let mode=read('mode')||'oil',pic=Number(read('pic'))||0,depth=Number(read('depth'))||49
 const make=(tag,cls,label)=>{const e=d.createElement(tag);e.className=cls;if(tag==='button')e.type='button';if(label)e.textContent=label;return e}
 const key=make('button','olioDrop'),menu=make('section','olioMenu')
 key.title='工作台外观';key.setAttribute('aria-label',key.title);key.setAttribute('aria-expanded','false')
 key.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="4"/><circle cx="9" cy="9" r="1.4"/><path d="m4 17 5-4 3 2 4-5 5 6"/></svg>'
 if(!parentHost){
  if(group)q('.foldKey').before(key)
  else q('.topbar-right').before(key)
  menu.hidden=true;menu.setAttribute('aria-label','工作台外观');b.append(menu)
 }
 if(!group){
  const bar=q('.topbar'),nav=q('#mainSeg'),left=q('.topbar-left')
  const btn=make('button','oNav'),caption=make('span','oCaption'),deck=make('div','oBacking')
  const paths=['M4 5h16v12H9l-5 4Z','M3 12h6l3-8 3 16 2-8h4','M3 4h18v16H3zM8 8v8m4-8v5m4-5v7','M5 5v14m0-7h15m-8-7v7m7 0v7','M4 20V9m8 11V4m8 16v-7','M20 12a8 8 0 1 1-8-8m0 8 9-9m-4 0v4h4']
  const svg=p=>'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" stroke-width="1.55" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="'+p+'"/></svg>'
  btn.innerHTML=svg('M5 3.5h3.5Q10 3.5 10 5v3.5Q10 10 8.5 10H5Q3.5 10 3.5 8.5V5Q3.5 3.5 5 3.5ZM15.5 3.5H19q1.5 0 1.5 1.5v3.5Q20.5 10 19 10h-3.5Q14 10 14 8.5V5q0-1.5 1.5-1.5ZM5 14h3.5q1.5 0 1.5 1.5V19q0 1.5-1.5 1.5H5q-1.5 0-1.5-1.5v-3.5Q3.5 14 5 14ZM15.5 14H19q1.5 0 1.5 1.5V19q0 1.5-1.5 1.5h-3.5Q14 20.5 14 19v-3.5q0-1.5 1.5-1.5Z')
  caption.addEventListener('click',()=>btn.click())
  btn.title='工作台侧栏 · 四视图与页面';btn.setAttribute('aria-label',btn.title);btn.setAttribute('aria-controls','mainSeg')
  bar.prepend(btn,deck);nav.after(caption);const pinned=bar.querySelector('#liveBoardKey');if(pinned)caption.after(pinned)
  let opened=false,closing=[]
  const tiny=()=>innerHeight/(bar.currentCSSZoom||1)<420
  function reveal(show,keyboard=false){
    for(const z of closing)z.cancel()
    closing=[]
    const leave=opened&&!show&&b.hasAttribute('data-olio')&&fx()
    opened=show
    if(leave){
      for(const node of [deck,nav,left]){
        const z=node.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateX(-11px) scale(.975)'}],{duration:158,easing:'cubic-bezier(.36,0,.84,.47)',fill:'forwards'})
        closing.push(z)
      }
      closing[0].onfinish=()=>{if(!opened){b.classList.remove('oOpen');for(const z of closing)z.cancel();closing=[]}}
    }else b.classList.toggle('oOpen',show)
    btn.setAttribute('aria-expanded',String(show))
    if(show&&keyboard)nav.querySelector('.is-active')?.focus({preventScroll:true})
    if(!show&&keyboard)btn.focus({preventScroll:true})
  }
  function sync(){
    const now=nav.querySelector('.seg-btn.is-active')||nav.querySelector('.seg-btn')
    caption.textContent=now?.querySelector('.seg-full')?.textContent||'工作台'
    for(const [i,n] of [...nav.querySelectorAll('.seg-btn')].entries()){
      if(!n.querySelector('svg'))n.insertAdjacentHTML('afterbegin',svg(paths[i%paths.length]))
    }
    if(!b.hasAttribute('data-olio')&&opened)reveal(false)
  }
  sync();reveal(false)
  new MutationObserver(sync).observe(b,{attributes:true,attributeFilter:['data-view','data-olio']})
  btn.onclick=e=>{reveal(!opened,!e.detail)}
  nav.addEventListener('click',e=>{if(e.target.closest('button')&&opened){sync();reveal(false,!e.detail)}})
  nav.addEventListener('keydown',e=>{
   if(!opened||!['ArrowDown','ArrowUp'].includes(e.key))return
   const xs=[...nav.querySelectorAll('button:not(:disabled)')].filter(n=>n.offsetWidth)
   e.stopImmediatePropagation();e.preventDefault();xs[(xs.indexOf(e.target)+(e.key==='ArrowUp'?-1:1)+xs.length)%xs.length]?.focus()
  },true)
  d.addEventListener('keydown',e=>{if(opened&&e.key==='Escape'&&!q('.qh-preview:not([hidden])')){e.preventDefault();e.stopImmediatePropagation();reveal(false,true)}},true)
  d.addEventListener('pointerdown',e=>{if(opened&&!e.target.closest('.oNav,.oBacking,#mainSeg,.topbar-left,.qh-preview'))reveal(false)},true)
  left.addEventListener('click',e=>{if(opened&&e.target.closest('button'))reveal(false)})
  window.addEventListener('blur',()=>{if(opened)reveal(false)})
  function fx(){return b.classList.contains('st2')&&b.dataset.power==='ac'&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&!d.hidden}
  let anims=[]
  const update=()=>{
   for(const x of anims)x.cancel()
   anims=[]
   if(!fx()||!b.hasAttribute('data-olio'))return
   if(opened){
     for(const n of [deck,left,nav])anims.push(n.animate([{opacity:0,transform:'translateX(-12px) scale(.97)'},{opacity:1,transform:'none'}],{duration:tiny()?165:265,easing:'cubic-bezier(.18,.82,.19,1)'}))
   }else anims.push(btn.animate([{transform:'scale(.91)'},{transform:'none'}],{duration:160}))
  }
  new MutationObserver(update).observe(btn,{attributes:true,attributeFilter:['aria-expanded']})
 }
 if(parentHost){
  const handle=make('button','oFocus')
  handle.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.65"><path d="M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5M8 10h8m-8 4h6"/></svg>'
  q('#heading').after(handle)
  let prior=false
  function focus(on){
    if(on&&!parentHost.classList.contains('oRead')){
     prior=!b.classList.contains('noside')
     if(prior)q('#collapse')?.click()
    }
    if(!on&&prior&&parentHost.classList.contains('oRead')&&b.classList.contains('noside'))q('#collapse')?.click()
    parentHost.classList.toggle('oRead',on);b.classList.toggle('oReading',on)
    handle.title=on?'退出专注阅读':'专注阅读'
    handle.setAttribute('aria-label',handle.title);handle.setAttribute('aria-pressed',on)
    if(on&&b.dataset.power==='ac'&&readMotion()&&!matchMedia('(prefers-reduced-motion:reduce)').matches)handle.animate([{transform:'scale(.84)'},{transform:'scale(1.08)'},{transform:'none'}],{duration:230})
  }
  function readMotion(){try{return hudPrefRead('studio-v2-live')!=='off'}catch{return false}}
  focus(false)
  handle.onclick=()=>focus(!parentHost.classList.contains('oRead'))
  d.addEventListener('keydown',e=>{if(!e.defaultPrevented&&e.key==='Escape'&&parentHost.classList.contains('oRead')&&!b.classList.contains('folioOpen')&&!q('dialog[open]')&&!e.target.closest('textarea,input,[contenteditable=true]'))focus(false)})
  addEventListener('pagehide',()=>parentHost.classList.remove('oRead'),{once:true})
 }
 // Use one weight, one optical box and one hit target. Keep the real actions.
 const stamps=[
 ['.oFocus','M4 9V6a2 2 0 0 1 2-2h3m6 0h3a2 2 0 0 1 2 2v3m0 6v3a2 2 0 0 1-2 2h-3m-6 0H6a2 2 0 0 1-2-2v-3'],
 ['.quickRead','M5.8 4.5h12.4A2.8 2.8 0 0 1 21 7.3v9.4a2.8 2.8 0 0 1-2.8 2.8H5.8A2.8 2.8 0 0 1 3 16.7V7.3a2.8 2.8 0 0 1 2.8-2.8ZM12 4.5v15M6.4 9.5h2.3m-2.3 4h2.3m6.6-4h2.3m-2.3 4h2.3'],
 ['.foldKey','M4 12h1m6 0h1m6 0h1'],
 ['#collapse','M5.5 4.5h13A2.5 2.5 0 0 1 21 7v10a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17V7a2.5 2.5 0 0 1 2.5-2.5ZM9 5v14M6 8.5h.2m-.2 3.5h.2']
 ]
 for(const [sel,path] of stamps){
   const x=q(sel);if(!x)continue
   const base=x.innerHTML
   const stamp='<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>'
   const updateMark=()=>{x.innerHTML=b.hasAttribute('data-olio')?stamp:base}
   updateMark();new MutationObserver(updateMark).observe(b,{attributes:true,attributeFilter:['data-olio']})
 }
 let prev,active=false
 function syncChildTheme(){
  try{
   const doc=q('#hudchatFrame')?.contentDocument,child=doc?.body
   if(!child)return
   child.toggleAttribute('data-own-paper',!!own)
   if(b.dataset.folioHost){
    child.dataset.folioHost=b.dataset.folioHost
    for(const n of ['paper','card','ink','accent','quiet'])child.style.setProperty('--folio-'+n,b.style.getPropertyValue('--folio-'+n))
   }
   const mapped=[mode,pic,depth]
   child.dispatchEvent(new doc.defaultView.CustomEvent('atelier-paper-sync',{detail:mapped}))
  }catch{}
 }
 if(!group)q('#hudchatFrame')?.addEventListener('load',syncChildTheme)
 function sendStyle(data){
  const frame=q('#hudchatFrame')
  if(group||!frame?.src)return
  const url=new URL(frame.src)
  if(!/^#hudView=[0-9a-f]{32}$/.test(url.hash))return
  frame.contentWindow?.postMessage({...data,frameKey:url.hash.slice(9)},url.origin)
 }
 if(!group)q('#hudchatFrame')?.addEventListener('load',()=>sendStyle({olioStyle:[mode,pic,depth]}))

 const stamp=()=>JSON.stringify([window.__olioHost?.slice(0,2),window.__folioPaper])
 let own=hostTheme()&&read('anchor')===stamp()&&read('local')==='yes'
 function pin(enable){
  own=enable&&hostTheme()
  put('local',own?'yes':'no');put('anchor',stamp())
  try{if(own)localStorage.setItem('atelier.localLook','1');else localStorage.removeItem('atelier.localLook')}catch{}
 }
 if(!group)window.addEventListener('atelier-choose',e=>{
  const v=e.detail
  if(v==='host'&&hostTheme())pin(false)
  else if(/^art[0-8]$/.test(v)&&cards.querySelector('[data-pic="'+v.slice(-1)+'"]')){
   mode='oil';pic=+v.slice(-1);pin(true);put('mode',mode);put('pic',pic)
  }else if(['linen','mist','tide','silver','dusk'].includes(v)){mode='original';pin(true);put('mode',mode)}
  else return
  apply()
 })
 window.addEventListener('olio-host',()=>{
  if(!hostTheme())return
  if(read('anchor')!==stamp())pin(false)
  else own=read('local')==='yes'
  if(own){mode=read('mode')||'original';pic=Number(read('pic'))||0}
  apply()
 })
 function apply(){
  if(hostTheme()&&!own){
   const [oil,art,frost]=window.__olioHost
   mode=oil?'oil':'original';pic=art;depth=frost
   d.documentElement.classList.toggle('olioHost',oil);key.hidden=true;key.style.setProperty('display','none','important')
   if(!oil){range.value=depth;val.textContent=depth+'%'}
  }
  if(!group){b.toggleAttribute('data-own-paper',!!own);if(hostTheme())d.documentElement.classList.toggle('olioHost',mode==='oil')}
  const on=mode==='oil',sc=q('#scroll'),edge=sc?.getBoundingClientRect().top
  const line=sc&&[...sc.querySelectorAll('article.msg .prose>*,article.msg .meta')].find(el=>el.getBoundingClientRect().bottom>edge+2)
  const y=line?.getBoundingClientRect().top
  b.style.setProperty('--o-depth',Math.min(87,Math.max(37,depth))/100)
  if(on)b.dataset.olio=String(pic);else{delete b.dataset.olio;parentHost?.classList.remove('oRead');b.classList.remove('oReading')}
  if(!group)b.dispatchEvent(new Event('olio-appearance'))
  else b.dispatchEvent(new Event('olio-reader'))
  if(parentHost)b.classList.add('olioInner')
  if(group&&on!==active&&!b.matches('.locked,.protected')){
   if(on){prev=b.classList.contains('noside');b.classList.add('noside')}
   else if(prev!=null)b.classList.toggle('noside',prev)
  }
  active=on
  if(line?.isConnected)sc.scrollTop+=line.getBoundingClientRect().top-y
  sendStyle({olioStyle:[mode,pic,depth]})
  if(!group)syncChildTheme()
  for(const el of menu.querySelectorAll('[data-mode]'))el.setAttribute('aria-pressed',el.dataset.mode===mode)
  for(const el of menu.querySelectorAll('[data-pic]'))el.setAttribute('aria-pressed',on&&Number(el.dataset.pic)===pic)
  requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')))
 }
 function close(focus){menu.hidden=true;key.setAttribute('aria-expanded','false');if(focus)(key.offsetWidth?key:q('.quickSettings')||key).focus({preventScroll:true})}
 function set(k,v){put(k,v);apply()}
 const line=make('div','oChoice')
 for(const [id,label] of [['oil','暮景'],['original','原主题']]){
  const x=make('button','',label);x.dataset.mode=id;x.onclick=()=>{mode=id;set('mode',mode)};line.append(x)
 }
 const cards=make('div','oArt')
 ;['雨后暮光','卡茨基尔','乔治湖','安第斯','山醒之前','麦浪与柏','水城晨光','林间观月','莫奈的日落'].forEach((name,i)=>{
  const x=make('button','',name);x.dataset.pic=i;x.onclick=()=>{pic=i;mode='oil';put('mode',mode);set('pic',i)};cards.append(x)
 })
 const depthLabel=make('label','oRange','正文玻璃'),val=make('output','',depth+'%'),range=make('input','')
 range.type='range';range.min=37;range.max=87;range.value=depth
 range.oninput=()=>{depth=Number(range.value);val.textContent=depth+'%';b.style.setProperty('--o-depth',depth/100);sendStyle({olioDepth:depth})}
 range.onchange=()=>set('depth',depth)
 depthLabel.append(range,val);menu.append(line,cards,depthLabel)
 key.onclick=()=>{
  if(!menu.hidden)return close(true)
  menu.hidden=false;key.setAttribute('aria-expanded','true')
  const anchor=key.offsetWidth?key:q('.quickSettings')||key,rect=anchor.getBoundingClientRect(),z=anchor.currentCSSZoom||1
  menu.style.right=Math.max(6,(innerWidth-rect.right)/z)+'px';menu.style.top=(rect.bottom/z+7)+'px'
  if(b.dataset.power==='ac'&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&(group?hudPrefRead('studio-v2-live')!=='off':b.classList.contains('st2')))
   menu.animate([{opacity:.1,transform:'translateY(-6px) scale(.95)',clipPath:'inset(0 0 83% 65% round 18px)'},{opacity:1,transform:'none',clipPath:'inset(0 round 18px)'}],{duration:285,easing:'cubic-bezier(.18,.78,.22,1)'})
  line.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})
 }
 d.addEventListener('pointerdown',e=>{if(!menu.hidden&&!key.contains(e.target)&&!menu.contains(e.target))close(false)},true)
 d.addEventListener('keydown',e=>{if(!menu.hidden&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close(true)}},true)
 window.addEventListener('blur',()=>{if(!menu.hidden)close(false)})
 if(parentHost)window.addEventListener('message',e=>{
  if(e.source!==parent||e.origin!==location.origin)return
  if(Array.isArray(e.data?.olioStyle)){[mode,pic,depth]=e.data.olioStyle;apply()}
  if(Number.isFinite(e.data?.olioDepth))b.style.setProperty('--o-depth',e.data.olioDepth/100)
 })
 window.addEventListener('storage',e=>{if(e.key?.startsWith('olio2-')){mode=read('mode')||'oil';pic=Number(read('pic'))||0;depth=Number(read('depth'))||49;range.value=depth;val.textContent=depth+'%';apply()}})
 q('#hudchatFrame')?.addEventListener('load',()=>{if(hostTheme())apply()})
 apply()
}
function start(){mount();if(!ready){setTimeout(mount,100);setTimeout(mount,500)}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start()
})()

;(()=>{
function setup(){
 const doc=document,b=doc.body,bar=doc.querySelector('.topbar'),sub=doc.getElementById('flowSubbar')
 if(!bar||!sub||b.classList.contains('mini'))return
 const place=doc.createComment('Flow controls');sub.before(place)
 const key=doc.createElement('button')
 key.type='button';key.id='flowFilterKey';key.title='筛选与时间回溯';key.setAttribute('aria-label',key.title);key.setAttribute('aria-controls','flowFilterSheet')
 key.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3.5 6h17M6.5 12h11M10 18h4"/></svg>'
 const motion=()=>b.dataset.power==='ac'&&b.classList.contains('st2')&&!doc.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 const panel=()=>sub.querySelector('.map-filters')
 let open=false,anim=null
 function sync(){
  const sheet=panel()
  if(!sheet)return
  sheet.id='flowFilterSheet';sheet.setAttribute('role','group');sheet.setAttribute('aria-label',key.title)
  const active=!!(sub.querySelector('#mapModel')?.value||sub.querySelector('#mapStatus')?.value&&sub.querySelector('#mapStatus').value!=='all')
  key.classList.toggle('hasFilter',active)
  key.title=active?'筛选与时间回溯 · 已筛选':'筛选与时间回溯'
  key.setAttribute('aria-expanded',String(open));sub.classList.toggle('filterOpen',open)
 }
 function show(on,focus=false){
  const sheet=panel();if(!on&&!open)return
  const leave=open&&!on&&sheet&&motion()
  anim?.cancel();open=!!(on&&sheet);sync()
  if(leave){
   sub.classList.add('filterOpen');sheet.inert=true
   const z=sheet.animate([{opacity:1,clipPath:'inset(0 round 17px)'},{opacity:0,clipPath:'inset(0 75% 90% 0 round 17px)',transform:'translateY(-7px) scale(.94)'}],{duration:165,easing:'cubic-bezier(.42,0,.77,.27)'})
   anim=z;z.onfinish=()=>{sheet.inert=false;if(!open)sub.classList.remove('filterOpen')}
  }else if(sheet)sheet.inert=false
  if(open){
    if(motion())anim=sheet.animate([{opacity:.1,transform:'translateY(-5px) scale(.96)',clipPath:'inset(0 64% 83% 0 round 16px)'},{opacity:1,transform:'none',clipPath:'inset(0 round 17px)'}],{duration:230,easing:'cubic-bezier(.2,.8,.2,1)'})
    if(focus)sheet.querySelector('select')?.focus({preventScroll:true})
  }else if(focus)key.focus({preventScroll:true})
 }
 function position(){
  const oil=b.hasAttribute('data-olio'),want=oil&&b.dataset.view==='flow'
  if(!want&&open)show(false)
  if(oil&&sub.parentElement!==bar){
   const target=bar.querySelector('.olioDrop')||bar.querySelector('.topbar-right')
   target.before(key,sub)
  }else if(!oil&&sub.parentElement===bar){key.remove();place.after(sub)}
  key.hidden=!want;sync()
 }
 key.onclick=e=>show(!open,!e.detail)
 sub.addEventListener('click',e=>{if(!open)return;if(e.target.closest('#timeLensBtn'))show(false);else if(!e.target.closest('.map-filters'))show(false)},true)
 sub.addEventListener('change',e=>{if(e.target.id==='mapStage')show(false,true);queueMicrotask(sync)},true)
 doc.addEventListener('pointerdown',e=>{if(open&&!key.contains(e.target)&&!panel()?.contains(e.target))show(false)},true)
 doc.addEventListener('keydown',e=>{if(open&&e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();show(false,true)}},true)
 doc.addEventListener('focusin',e=>{if(open&&!key.contains(e.target)&&!panel()?.contains(e.target))show(false)},true)
 window.addEventListener('blur',()=>{if(open)show(false)})
 new MutationObserver(sync).observe(sub,{childList:true})
 new MutationObserver(position).observe(b,{attributes:true,attributeFilter:['data-olio','data-view']})
 position()
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup,{once:true});else setup()
})()

;(()=>{
const d=document,b=d.body
const animate=()=>!d.hidden&&b.dataset.power==='ac'&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&(b.classList.contains('st2')||b.classList.contains('studio')&&hudPrefRead('studio-v2-live')!=='off')
const ease='cubic-bezier(.16,.81,.22,1)'
const fx=(el,frames,ms=290)=>animate()&&el?.animate(frames,{duration:ms,easing:ease})
const svg=(s)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+s+'</svg>'
const clock=svg('<circle cx="12" cy="12" r="9"/><path d="M12 3v1m9 8h-1m-8 9v-1m-9-8h1"/><path class="sHand" d="M12 7v5l3 2"/>')
function init(){
 const root=d.getElementById('flowSubbar'),top=d.querySelector('.topbar')
 const btn=d.querySelector('#flowFilterKey')
 if(!root||!btn||!top)return
 btn.innerHTML=svg('<path d="M3 5h18l-7 8v5l-4 2v-7Z"/>')
 let current=null
 function closeList(focus){
  if(!current)return
  const {key,items}=current;current=null;items.remove();key.setAttribute('aria-expanded','false')
  if(focus&&key.isConnected)key.focus({preventScroll:true})
 }
 function picker(sel,key){
  if(current?.key===key){closeList(true);return}
  closeList(false)
  const items=d.createElement('div')
  items.className='sOptions';items.setAttribute('role','listbox');items.setAttribute('aria-label',sel.getAttribute('aria-label')||'选择')
  for(const [i,opt] of [...sel.options].entries()){
   const v=d.createElement('button');v.type='button';v.setAttribute('role','option')
   v.setAttribute('aria-selected',String(i===sel.selectedIndex));v.textContent=opt.text;v.disabled=opt.disabled;v.tabIndex=-1
   v.onclick=()=>{closeList(true);if(i!==sel.selectedIndex){sel.selectedIndex=i;sel.dispatchEvent(new Event('change',{bubbles:true}));mount();const newer=d.getElementById(sel.id)?.nextElementSibling;if(newer?.matches('.sPicker')&&newer.offsetWidth)newer.focus({preventScroll:true})}}
   items.append(v)
  }
  const sheet=sel.closest('.map-filters')
  if(sheet)sheet.append(items);else root.append(items)
  current={key,items};key.setAttribute('aria-expanded','true')
  if(!sheet){
    const z=key.currentCSSZoom||1
    items.style.left=Math.max(0,Math.min(top.clientWidth-items.offsetWidth,(key.getBoundingClientRect().left-top.getBoundingClientRect().left)/z))+'px'
  }
  const now=items.querySelector('[aria-selected=true]')||items.firstElementChild
  now?.focus({preventScroll:true});now?.scrollIntoView({block:'nearest'})
  fx(items,[{opacity:.25,clipPath:'inset(0 0 93% 0 round 13px)'},{opacity:1,clipPath:'inset(0 round 12px)'}],235)
  items.onkeydown=e=>{
    const all=[...items.querySelectorAll('button:not(:disabled)')],i=all.indexOf(d.activeElement)
    let j={Home:0,End:all.length-1,ArrowDown:i+1,ArrowUp:i-1}[e.key]
    if(j==null&&e.key.length===1&&e.key!==' ')j=all.findIndex(x=>x.textContent.toLowerCase().startsWith(e.key.toLowerCase()))
    if(j!=null){e.preventDefault();e.stopPropagation();all[(j+all.length)%all.length]?.focus()}
  }
 }
 function mount(){
  if(current&&!current.key.isConnected)closeList(false)
  for(const sel of root.querySelectorAll('select')){
   let key=sel.nextElementSibling
   if(!key?.matches('.sPicker')){
    key=d.createElement('button');key.type='button';key.className='sPicker'
    key.dataset.for=sel.id;key.setAttribute('aria-haspopup','listbox');key.setAttribute('aria-expanded','false')
    key.innerHTML='<span></span>'+svg('<path d="M12 5v14M5 12h14"/>')
    sel.after(key);key.onclick=()=>picker(sel,key)
    key.onkeydown=e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();picker(sel,key)}}
   }
   const title=sel.selectedOptions[0]?.text||sel.getAttribute('aria-label')
   key.firstChild.textContent=title;key.title=sel.getAttribute('aria-label')+' · '+title;key.setAttribute('aria-label',key.title)
   key.disabled=sel.disabled
  }
  const dial=d.getElementById('timeLensBtn')
  if(dial&&!dial.querySelector('svg'))dial.insertAdjacentHTML('afterbegin',clock)
  const status=d.querySelector('#mapStatus'),model=d.querySelector('#mapModel')
  const active=[status?.value!=='all'&&status?.selectedOptions[0]?.text,model?.value].filter(Boolean)
  btn.title=active.length?'已筛选 · '+active.join(' · '):'筛选与时间回溯'
  btn.setAttribute('aria-label',btn.title)
 }
 let oldPos
 root.addEventListener('click',e=>{
  const el=e.target.closest('[data-layout]')
  if(el){const a=root.querySelector('.layout-switch .is-active');if(a&&a!==el)oldPos=a.getBoundingClientRect()}
 },true)
 function glide(){
  const active=root.querySelector('.layout-switch .is-active')
  if(!oldPos||!active)return
  const old=oldPos;oldPos=null
  if(!animate())return
  const r=active.getBoundingClientRect(),z=active.currentCSSZoom||1
  active.classList.add('sGlide')
  const pill=d.createElement('span');pill.className='sGlider';active.prepend(pill)
  const dx=(old.x-r.x)/z
  const a=fx(pill,[{transform:'translateX('+dx+'px)'},{transform:'translateX('+(-Math.sign(dx)*1.8)+'px)',offset:.81},{transform:'none'}],335)
  const clean=()=>{pill.remove();active.classList.remove('sGlide')}
  if(a)a.onfinish=a.oncancel=clean;else clean()
 }
 new MutationObserver(()=>{mount();glide()}).observe(root,{childList:true})
 new MutationObserver(()=>{if(btn.getAttribute('aria-expanded')==='false'&&current?.key.closest('.map-filters'))closeList(false)}).observe(btn,{attributes:true,attributeFilter:['aria-expanded']})
 root.addEventListener('change',()=>queueMicrotask(mount))
 d.addEventListener('pointerdown',e=>{if(current&&!current.key.contains(e.target)&&!current.items.contains(e.target))closeList(false)},true)
 d.addEventListener('focusin',e=>{if(current&&!current.key.contains(e.target)&&!current.items.contains(e.target))closeList(false)},true)
 window.addEventListener('keydown',e=>{if(current&&e.key==='Escape'){e.stopImmediatePropagation();e.preventDefault();closeList(true)}},true)
 window.addEventListener('blur',()=>closeList(false))
 new MutationObserver(()=>closeList(false)).observe(b,{attributes:true,attributeFilter:['data-olio','data-view']})
 mount()
}
if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',init,{once:true});else init()
})()

;(()=>{function bindMotion(){
 const b=document.body
 const fx=()=>!document.hidden&&b.hasAttribute('data-olio')&&b.dataset.power==='ac'&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&(b.classList.contains('st2')||b.classList.contains('studio')&&hudPrefRead('studio-v2-live')!=='off')
 const nav=document.querySelector('.oNav')
 if(nav)new MutationObserver(()=>{
   if(!fx()||nav.getAttribute('aria-expanded')!=='true')return
   const panel=document.querySelector('.oBacking')
   panel?.animate([{clipPath:'inset(0 86% 3% 0 round 22px)'},{clipPath:'inset(0 round 18px)'}],{duration:315,easing:'cubic-bezier(.16,.84,.22,1)'})
   document.querySelectorAll('#mainSeg .seg-btn').forEach((n,i)=>{
    for(const a of n.getAnimations())if(a.id==='olio-deck')a.cancel()
    n.animate([{transform:'perspective(620px) translate3d(-9px,-5px,-24px) rotateY(-9deg)',opacity:0},{transform:'none',opacity:1}],{id:'olio-deck',delay:32+i*22,duration:260,fill:'backwards',easing:'cubic-bezier(.18,.8,.19,1)'})
   })
 }).observe(nav,{attributes:true,attributeFilter:['aria-expanded']})
 document.addEventListener('click',e=>{
  if(!fx())return
  const tile=e.target.closest('.oArt button,.frJump,.frGo,.jump-link-btn,.msc-detail-hint,.vnode-expand-hint')
  if(tile)tile.animate([{scale:'.94',translate:'0 2px'},{scale:'1.012',translate:'0 -1px',offset:.65},{scale:'1',translate:'none'}],{duration:240,easing:'ease-out'})
  if(e.target.closest('.olioDrop'))requestAnimationFrame(()=>{document.querySelectorAll('.olioMenu:not([hidden]) .oArt button').forEach((n,i)=>n.animate([{opacity:0,transform:'perspective(620px) translateY(9px) rotateX(12deg)'},{opacity:1,transform:'none'}],{duration:310,delay:65+i*30,fill:'backwards',easing:'cubic-bezier(.16,.78,.26,1)'}))})
 },true)
} if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",bindMotion,{once:true});else bindMotion()
})()

;(()=>{
 const saved=new WeakMap(),playing=new WeakMap()
 let origin=null
 const enabled=()=>document.body.dataset.power==='ac'&&!document.hidden&&!document.body.matches('.locked,.protected,.studio-still,.still')&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&hudPrefRead('studio-v2-live')!=='off'
 const selector='dialog,#settingsPopover,#inspector,#dispatchBackdrop,.folioExtra,.olioMenu,.otRows'
 window.addEventListener('hud-fly-from',e=>{origin=e.detail});
 const anchor=e=>{const b=e.target.closest?.('button,[role=button],.vnode,.odTask');if(!b)return;const r=b.getBoundingClientRect();if(r.width){origin={x:r.left+r.width/2,y:r.top+r.height/2,at:Date.now()};try{if(parent!==window&&window.frameElement){const q=window.frameElement.getBoundingClientRect();parent.dispatchEvent(new parent.CustomEvent('hud-fly-from',{detail:{x:origin.x+q.left,y:origin.y+q.top,at:origin.at}}))}}catch{}}}
 document.addEventListener('click',anchor,true)
 document.addEventListener('pointerdown',anchor,true)
 function fly(n,open,done){
   const prior=playing.get(n)
   if(prior&&prior.anim.playState==='running'){
     if(prior.open!==open){prior.open=open;prior.done=done;prior.anim.reverse()}
     return
   }
   let p=open?origin:saved.get(n)
   if(!p||!enabled()||open&&Date.now()-p.at>1400){done?.();return}
   const r=n.getBoundingClientRect()
   if(!r.width||!r.height){done?.();return}
   if(open)saved.set(n,p)
   const z=n.currentCSSZoom||1,dx=(p.x-r.left-r.width/2)/z,dy=(p.y-r.top-r.height/2)/z
   const poses=Array.from({length:25},(_,j)=>{
    const q=j/24,h=1-.96*q*q,edge=[]
    for(let k=0;k<=16;k++){
      const t=k/16,v=dy>0?t:1-t,b=v*v*(3-2*v),d=Math.min(1,q*(.85+1.3*b)+.25*q*q)
      edge.push([49*d*d*(3-2*d),100*t])
    }
    const cut=edge.map(([x,y])=>x+'% '+y+'%').concat(edge.reverse().map(([x,y])=>(100-x)+'% '+y+'%'))
    return {translate:dx*q*q+'px '+dy*q*q+'px',scale:'1 '+h,transformOrigin:'50% 50%',clipPath:'polygon('+cut.join(',')+')',opacity:Math.min(1,(1-q)*7)}
   })
   const anim=n.animate(poses,{duration:open?395:315,direction:open?'reverse':'normal',easing:'cubic-bezier(.37,.06,.22,1)'})
   const entry={anim,open,done};playing.set(n,entry)
   anim.onfinish=()=>{playing.delete(n);entry.done?.()}
 }
 const watched=new WeakSet()
 function watch(n){
   if(watched.has(n))return;watched.add(n)
   if(n.tagName==='DIALOG'){
     n.addEventListener('cancel',e=>{if(e.defaultPrevented||!enabled())return;e.preventDefault();shut()})
     const close=n.close.bind(n)
     function shut(...args){if(n.open&&n.isConnected&&enabled()&&saved.has(n))fly(n,false,()=>close(...args));else close(...args)}
     n.close=shut
   }
 }
 function change(n){
   if(!n.isConnected||!n.matches(selector))return
   watch(n)
   const isDialog=n.tagName==='DIALOG'
   if(isDialog&&!n.open)return
   if(!n.hidden){n.style.removeProperty('--hg-return');n.classList.remove('hgReturning');fly(n,true)}
   else if(!isDialog&&enabled()&&saved.has(n)){
     n.classList.add('hgReturning')
     fly(n,false,()=>{n.classList.remove('hgReturning');saved.delete(n)})
   }
 }
 const style=document.createElement('style')
 style.textContent='body .hgReturning[hidden]:is(#settingsPopover,#inspector,#dispatchBackdrop,.folioExtra,.olioMenu,.otRows){display:block!important;pointer-events:none!important}body .hgReturning#dispatchBackdrop[hidden]{display:flex!important}'
 document.head.append(style)
 new MutationObserver(list=>{
   const changed=new Set()
   for(const m of list)if(m.type==='attributes')changed.add(m.target);else for(const n of m.addedNodes)if(n.nodeType===1&&n.matches(selector))changed.add(n)
   changed.forEach(change)
 }).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['open','hidden']})
})()

// Trackpad navigation is local to this document. No monitor or global input.
;(()=>{
 if(window.__almaPadV2)return
 window.__almaPadV2=true
 let dx=0,dy=0,last=-Infinity,axis='',committed=false,origin=null,finish=0
 const visible=n=>n&&!n.disabled&&!n.hidden&&n.getClientRects().length&&!n.closest('[hidden],[inert],[aria-hidden="true"]')
 const protectedArea='input,textarea,select,[contenteditable]:not([contenteditable="false"]),[role=textbox],[role=slider],pre,code,table,.code-frame,.canvas-viewport,.canvas-world,.canvas-controls,.vflowStage,.ovStage,video,audio,iframe,canvas,.otRows,[data-no-swipe]'
 function blocked(el){
   if(!el||!el.isConnected||el.closest(protectedArea)||document.body.matches('.locked,.protected,.covered,.shielded,.oOpen,.folioOpen')||document.querySelector('dialog[open],.privacy-shield:not([hidden]),[aria-modal=true]:not([hidden]),#settingsPopover:not([hidden]),#inspector:not([hidden]),.qh-preview:not([hidden])'))return true
   if(!getSelection()?.isCollapsed||document.activeElement?.matches('textarea,input,[contenteditable=true]'))return true
   for(let n=el;n&&n!==document.body;n=n.parentElement){
     if(n.scrollWidth>n.clientWidth+2&&/^(scroll|auto|overlay)$/.test(getComputedStyle(n).overflowX))return true
   }
   return false
 }
 function adjacent(nodes,sign,active){
   const a=[...nodes].filter(visible),i=a.findIndex(active)
   return i<0?null:a[i+sign]
 }
 const isActive=n=>n.matches('.on,.is-active,.is-selected,[aria-selected=true],[aria-pressed=true],[aria-current=page]')
 function target(el,dir){
   const within=el.closest('.ovTabs,[role=tablist],.tabs')
   if(within){
     const tab=adjacent(within.querySelectorAll('button'),dir,isActive)
     if(tab)return tab
     return null
   }
   if(el.closest('.statistics-window')){
     const tabs=document.querySelectorAll('.statistics-toolbar [role=tab]')
     return adjacent(tabs,dir,isActive)
   }
   if(el.closest('.apple-app'))return adjacent(document.querySelectorAll('.apple-sidebar nav button.apple-navigation'),dir,isActive)
   if(el.closest('#meter,#models,.ovShell,aside:not(#inspector),.floating-popover,[role=menu]'))return null
   const nav=document.getElementById('mainSeg')
   if(nav){
     if(new URLSearchParams(location.search).has('boardView'))return null
     const back=document.getElementById('navBack')
     if(dir<0&&visible(back)&&!el.closest('.topbar'))return back
     const pages=[...nav.querySelectorAll('button.seg-btn[data-view]')].filter(n=>!n.hidden&&!n.disabled)
     const i=pages.findIndex(n=>n.dataset.view===document.body.dataset.view)
     return i<0?null:pages[i+dir]
   }
   if(el.closest('main')&&document.getElementById('scroll')){
     const back=document.getElementById('back')
     if(dir<0&&visible(back))return back
     const tab=adjacent(document.querySelectorAll('header .tabs button'),dir,isActive)
     if(tab)return tab
     const side=document.getElementById('collapse')
     if(visible(side)&&((dir<0)===document.body.classList.contains('noside')))return side
   }
   return null
 }
 function settle(){
   if(committed||axis!=='x'||blocked(origin))return
   const threshold=Math.min(120,Math.max(68,innerWidth*.18))
   if(Math.abs(dx)<threshold||Math.abs(dx)<Math.abs(dy)*1.65)return
   const next=target(origin,Math.sign(dx))
   if(!next||next.disabled)return
   committed=true
   if(next.closest('.statistics-toolbar'))window.dispatchEvent(new CustomEvent('alma-stat-swipe',{detail:Math.sign(dx)}))
   else if(next.matches('[data-slot="tabs-trigger"]'))next.focus({preventScroll:true})
   else next.click()
 }
 function reset(){clearTimeout(finish);origin=null;committed=false;axis='';dx=dy=0;last=-Infinity}
 document.addEventListener('wheel',e=>{
   const t=performance.now()
   if(t-last>240){reset();origin=e.target}
   last=t
   if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.defaultPrevented||e.deltaMode===2){axis='native';clearTimeout(finish);return}
   if(committed||axis==='native')return
   const k=e.deltaMode===1?14:1
   dx+=e.deltaX*k;dy+=e.deltaY*k
   if(!axis){
     if(Math.max(Math.abs(dx),Math.abs(dy))<8)return
     axis=Math.abs(dx)>1.75*Math.abs(dy)&&!blocked(origin)?'x':'native'
   }
   if(axis!=='x')return
   if(Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>25){axis='native';clearTimeout(finish);return}
   // A brief quiet period permits reversing an unfinished swipe. The longer
   // lock absorbs the tail of a single inertial gesture.
   clearTimeout(finish)
   finish=setTimeout(settle,82)
 },{passive:true})
 document.addEventListener('visibilitychange',reset)
 window.addEventListener('blur',reset)
 document.addEventListener('pointerdown',reset,true)
 document.addEventListener('keydown',reset,true)
})()

/* ATELIER_601 */
;(() => {
  'use strict';
  const d=document, body=d.body, find=(s,root=d)=>root.querySelector(s);
  const nav=find('#mainSeg'),frame=find('#hudchatFrame');
  if(!nav||!frame||find('#at6-key')||window.__HUD_BOOT__?.edge||window.__HUD_BOOT__?.mini)return;
  const paths={
    hudchat:'M4 4h16v12H9l-5 4zM8 8h8M8 12h5',
    flow:'M2 13h4l3-9 5 16 3-9h5',
    tree:'M5 3v18M5 8h10m-10 8h7M15 8a2 2 0 1 0 4 0 2 2 0 1 0-4 0M12 16a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
    workboard:'M3 4h18v16H3zM9 4v16m6-16v16M5.5 8h1m5 4h1m5-4h1',
    stats:'M3 20h18M6 15V9m6 6V4m6 11v-3',
    legion:'M6 4h12l3 5-9 12L3 9zM3 9h18M9 9l3 12 3-12',
    goals:'M20 11a8 8 0 1 1-7-7M12 12l9-9M17 3v4h4',
    mark:'M6 3h12v18l-6-4-6 4z', close:'M6 6l12 12M18 6L6 18',
    desk:'M3 6h18v12H3zM10 6v12M6.5 10v4M14 10h4m-4 4h2',
    back:'M9 5l-6 6 6 6M3 11h11a6 6 0 0 1 6 6v2'
  };
  function icon(id){
    const ns='http://www.w3.org/2000/svg',svg=d.createElementNS(ns,'svg'),p=d.createElementNS(ns,'path');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.classList.add('at6-ink');
    p.setAttribute('d',paths[id]||paths.desk);svg.append(p);return svg;
  }
  function make(tag,cls,text,doc=d){
    const e=doc.createElement(tag);e.className=cls;if(text)e.textContent=text;return e;
  }
  function button(label,fn,id,doc=d){
    const e=make('button','at6-action',null,doc);e.type='button';e.title=label;e.setAttribute('aria-label',label);
    if(id)e.append(icon(id));else e.textContent=label;
    e.addEventListener('click',fn);return e;
  }
  const views=Array.from(nav.querySelectorAll('button[data-view]')).map(el=>{
    const title=(find('.seg-full',el)||el).textContent.trim(),id=el.dataset.view;
    if(!find('svg',el))el.prepend(icon(id));
    return {el,id,title};
  });
  const key=button('工作台 · 决定书签与阅读',openDesk,'desk');
  key.append(make('span','at6-key-name','工作台'));key.id='at6-key';key.setAttribute('aria-haspopup','dialog');key.setAttribute('aria-keyshortcuts','Alt+Shift+K');
  const bar=find('.topbar')||nav.parentElement;
  if(views.some(v=>v.id==='legion')&&find('.topbar-right',bar))find('.topbar-right',bar).prepend(key);else
  bar.insertBefore(key,find('.topbar-right',bar)?.parentElement===bar?find('.topbar-right',bar):null);
  const pane=make('dialog','at6-desk');pane.id='at6-desk';pane.setAttribute('aria-label','工作台');
  body.append(pane);
  const head=make('div','at6-head'),lead=make('div','at6-lead');
  lead.append(make('small','','ATELIER   /   06'),make('h2','','工作台'));
  head.append(lead,button('关闭工作台',()=>pane.close(),'close'));
  // A single small landscape, like the engraved endpaper of a book.
  head.insertAdjacentHTML('beforeend','<svg viewBox="0 0 180 75" aria-hidden="true"><circle cx="119" cy="27" r="11"/><g fill="none" stroke="currentColor" stroke-width="1.1"><path d="M1 65Q17 63 34 55T68 41Q85 39 106 52T177 68"/><path d="M29 68Q59 65 95 46T148 46L169 54M47 73Q81 68 107 56T157 55M76 74Q101 71 122 62T172 62" opacity=".66"/><path d="M45 25q5-1 7 3 3-5 9-5M69 16q4 0 6 2 3-4 7-4"/></g></svg>');
  const search=make('input','at6-find');search.type='search';search.placeholder='查找视图';search.autocomplete='off';
  search.setAttribute('aria-label','查找视图');search.autofocus=true;
  const grid=make('div','at6-grid'),no=make('p','at6-muted','没有匹配的视图，清除搜索即可返回。');
  const list=make('section','at6-list'),choice=make('div','at6-choices');
  pane.append(head,search,grid,no,make('h3','','阅读方式'),choice,list,make('footer','','⇧ ⌥ K　工作台　　 Esc　收起'));
  const pins=new Map(),returns=new Map(),weakIds=new WeakMap();
  let serial=0,read='standard',returnFocus,lastDoc,frameObserver,refreshFrame=0,saved,signal;
  const protectedUI=doc=>!doc?.body||doc.body.matches('.protected,.locked,.covered,.shielded,[inert]');
  function chat(){
    try{
      const doc=frame.contentDocument;
      if(protectedUI(d)||protectedUI(doc)||!find('#scroll',doc)||!find('#body',doc))return null;
      return doc;
    }catch{return null}
  }
  function room(doc){
    if(doc.defaultView && 'atelierCurrentRoom' in doc.defaultView)return doc.defaultView.atelierCurrentRoom;
    const row=find('#threads .row.on[data-id]',doc);
    return row?.dataset.id||'';
  }
  function idOf(el){
    const m=el.message;
    const stable=el.dataset.event||m?.mid||el.dataset.ref||m?.sharedID;
    if(stable)return 'm:'+stable;
    if(!weakIds.has(el))weakIds.set(el,'n:'+(++serial));
    return weakIds.get(el);
  }
  const msgs=doc=>Array.from(doc.querySelectorAll('#body article.msg')).filter(el=>!el.hidden&&!el.message?.privateNote);
  const getPin=(doc,k)=>msgs(doc).find(m=>idOf(m)===k&&m.getClientRects().length);
  function markSet(r){if(!pins.has(r))pins.set(r,new Set());return pins.get(r)}
  function anchor(doc){
    const scroll=find('#scroll',doc),y=scroll.getBoundingClientRect().top;
    const m=msgs(doc).find(el=>el.getBoundingClientRect().bottom>y+5&&el.getClientRects().length);
    if(!m)return null;
    const parts=Array.from(m.querySelectorAll('.prose p,.prose li,.prose pre'));
    const pos=parts.findIndex(el=>el.getBoundingClientRect().bottom>y+5);
    return {r:room(doc),k:idOf(m),pos,offset:(parts[pos]||m).getBoundingClientRect().top-y};
  }
  function restore(doc,a){
    if(!doc||!a||doc!==chat()||!a.r||room(doc)!==a.r)return false;
    const m=getPin(doc,a.k);if(!m)return false;
    const el=m.querySelectorAll('.prose p,.prose li,.prose pre')[a.pos]||m;
    const sc=find('#scroll',doc);
    sc.scrollTop+=el.getBoundingClientRect().top-sc.getBoundingClientRect().top-a.offset;return true;
  }
  function mode(value){
    const doc=chat(),before=doc&&anchor(doc);
    read=value;body.dataset.at6=read;
    for(const el of choice.children)el.setAttribute('aria-pressed',String(el.dataset.mode===read));
    if(doc){doc.body.dataset.at6=read;restore(doc,before)}
  }
  for(const [value,label] of [['standard','日常'],['book','精读'],['compact','紧凑']]){
    const el=button(label,()=>mode(value));el.dataset.mode=value;choice.append(el);
  }
  function fill(){
    grid.replaceChildren();const text=search.value.trim().toLowerCase();
    for(const {el,title,id} of views){
      if(!el.isConnected||el.disabled||el.hidden||!(title+' '+id).toLowerCase().includes(text))continue;
      const row=button(title,()=>{pane.close();if(body.dataset.view!==id)el.click()},id);
      row.append(make('span','',title));row.setAttribute('aria-current',String(body.dataset.view===id));grid.append(row);
    }
    no.hidden=!!grid.children.length;
  }
  function announce(text){
    clearTimeout(signal);notice.textContent=text;notice.hidden=false;signal=setTimeout(()=>notice.hidden=true,2600);
  }
  const notice=make('div','at6-note');notice.setAttribute('role','status');notice.hidden=true;body.append(notice);
  const paired=new Set();let pairRoom='',wide=false;
  function unpair(){
    wide=false;paired.clear();pane.classList.remove('at6-wide');
  }
  function renderPins(){
    list.replaceChildren(make('h3','','决定书签'));
    const doc=chat(),r=doc&&room(doc),active=body.dataset.view==='hudchat'&&r;
    if(!active||pairRoom!==r){unpair();pairRoom=r||''}
    if(!active){list.append(make('p','at6-muted','打开会话，在需要记住的发言旁点书签。'));return}
    const set=markSet(r);
    list.append(make('p','at6-muted',set.size?'仅本窗口 · 刷新即清除':'点发言旁的书签，标出改变决定的那句话。仅本窗口，刷新即清除。'));
    for(const id of paired)if(!set.has(id)||!getPin(doc,id))paired.delete(id);
    if(paired.size!==2)wide=false;
    pane.classList.toggle('at6-wide',wide);
    if(set.size>1){
      const top=make('div','at6-compare');
      top.append(make('small','',wide?'并排读 · 选择正文回到会话':'选两条对读　'+paired.size+'/2'));
      const compare=button(wide?'返回列表':'对读',()=>{wide=!wide;renderPins();find('.at6-compare button',list).focus()});
      compare.disabled=paired.size!==2;top.append(compare);list.append(top);
    }
    const pages=make('div','at6-pages');list.append(pages);
    let n=0;
    for(const k of [...set].reverse()){
      if(wide&&!paired.has(k))continue;
      const msg=getPin(doc,k),row=make('div','at6-line');
      const jump=button('定位决定 '+(++n),()=>{
        if(doc!==chat()||room(doc)!==r||!set.has(k))return renderPins();
        const dest=getPin(doc,k);if(!dest)return renderPins();
        const a=anchor(doc);if(a)returns.set(r,a);
        pane.close();dest.scrollIntoView({block:'center',behavior:'instant'});
        dest.classList.add('at6-land');setTimeout(()=>dest.classList.remove('at6-land'),1500);
        find('.at6-pin',dest)?.focus({preventScroll:true});sync();
      });
      jump.replaceChildren(make('small','',msg?[find('.meta b',msg)?.textContent,find('time',msg)?.textContent].filter(Boolean).join(' · ')||'决定 '+n:'原文尚未载入'),
        make('span','',msg?(find('.prose',msg)?.textContent||'查看原消息').trim().slice(0,54):'请先载入更早的消息，或移除此书签'));
      jump.disabled=!msg;
      if(wide){
        jump.lastChild.textContent=(find('.prose',msg)?.innerText||'请回到原文查看附件').trim();
        jump.prepend(make('small','',n===1?'A   /   01':'B   /   02'));
      }else if(set.size>1 && msg){
        const pick=button('对读第 '+n+' 条',()=>{
          if(paired.has(k))paired.delete(k);else if(paired.size<2)paired.add(k);
          renderPins();find('[aria-label="'+pick.getAttribute('aria-label')+'"]',list)?.focus({preventScroll:true});
        });
        pick.textContent=paired.has(k)?'✓':'+';
        pick.setAttribute('aria-pressed',String(paired.has(k)));
        pick.disabled=!paired.has(k)&&paired.size===2;row.append(pick);
      }
      row.append(jump);
      if(!wide)row.append(button('移除书签',()=>{set.delete(k);sync()},'close'));
      pages.append(row);
    }
    if(set.size&&!wide)list.append(button('清空本会话书签',()=>{set.clear();unpair();sync()}));
  }
  function sync(){
    const doc=chat(),r=doc&&room(doc);
    if(r){
      doc.body.dataset.at6=read;
      const set=markSet(r);
      for(const el of msgs(doc)){
        const meta=find('.meta',el);if(!meta)continue;
        let pin=find('.at6-pin',meta);
        if(!pin){
          pin=button('标为决定',e=>{
            e.stopPropagation();if(doc!==chat()||!room(doc)||!el.isConnected)return;
            const k=idOf(el),marks=markSet(room(doc));
            if(marks.has(k)){marks.delete(k);announce('已移除书签')}else{marks.add(k);announce('已标为决定 · 工作台中查看')}
            sync();
          },'mark',doc);pin.classList.add('at6-pin');meta.append(pin);
        }
        const on=set.has(idOf(el));pin.setAttribute('aria-pressed',String(on));pin.title=on?'移除决定书签':'标为决定';pin.setAttribute('aria-label',pin.title);
      }
    }
    const visible=r&&body.dataset.view==='hudchat';
    key.classList.toggle('at6-has',!!(visible&&pins.get(r)?.size));back.hidden=!(visible&&returns.has(r));
    if(pane.open)renderPins();
  }
  const back=button('回到刚才',()=>{
    const doc=chat(),r=doc&&room(doc);if(!r)return;
    if(!restore(doc,returns.get(r)))announce('原位置未载入');
    returns.delete(r);sync();
  },'back');back.append('回到刚才');back.id='at6-back';back.hidden=true;body.append(back);
  function openDesk(){
    if(protectedUI(d)||pane.open)return;
    returnFocus=d.activeElement;search.value='';pane.showModal();fill();renderPins();search.focus();
  }
  pane.addEventListener('close',()=>{unpair();list.replaceChildren();(returnFocus?.isConnected?returnFocus:key).focus({preventScroll:true})});
  pane.addEventListener('click',e=>{if(e.target===pane&&e.clientX<pane.getBoundingClientRect().left)pane.close()});
  pane.addEventListener('keydown',e=>{
    e.stopPropagation();
    if(e.key==='Escape'){e.preventDefault();pane.close()}
    if(e.target===search&&e.key==='Enter'&&!e.isComposing)grid.firstElementChild?.click();
  });
  search.oninput=fill;
  function hot(e){
    if(!e.defaultPrevented&&!e.isComposing&&e.altKey&&e.shiftKey&&!e.ctrlKey&&!e.metaKey&&e.code==='KeyK'&&!e.target.closest('input,textarea,[contenteditable=true]')){
      e.preventDefault();openDesk();
    }
  }
  function queue(){
    if(!refreshFrame)refreshFrame=requestAnimationFrame(()=>{refreshFrame=0;sync()});
  }
  function bind(){
    let doc;try{doc=frame.contentDocument}catch{return}if(!doc?.body||doc===lastDoc)return;
    lastDoc=doc;frameObserver?.disconnect();doc.addEventListener('keydown',hot);
    frameObserver=new MutationObserver(changes=>{
      if(changes.some(c=>c.target===doc.body||c.target.closest?.('#threads')||c.target.id==='body'||[...c.addedNodes].some(n=>n.matches?.('article.msg')||n.querySelector?.('article.msg')))){
        if(pane.open&&(protectedUI(doc)||room(doc)!==pairRoom)){list.replaceChildren();unpair()}queue();
      }
    });
    frameObserver.observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','data-id']});sync();
  }
  let view=body.dataset.view;
  new MutationObserver(()=>{
    if(protectedUI(d)&&pane.open)pane.close();
    if(view!==body.dataset.view){
      view=body.dataset.view;
      if(view==='hudchat'&&saved){const a=saved;saved=null;requestAnimationFrame(()=>restore(chat(),a))}
      for(const item of views)item.el.setAttribute('aria-current',String(item.id===view));
      queue();
    }
    if(protectedUI(d))queue();
  }).observe(body,{attributes:true,attributeFilter:['data-view','class']});
  nav.addEventListener('click',e=>{if(view==='hudchat'&&chat()&&e.target.closest('button[data-view]'))saved=anchor(chat())},true);
  d.addEventListener('keydown',hot);frame.addEventListener('load',bind);
  mode(read);bind();
  for(const item of views)item.el.setAttribute('aria-current',String(item.id===view));
})();


/* Atelier • first visit. No focus changes in embedded, mini or private views. */
;(()=>{
 if(!document.body||window!==top||window.__HUD_BOOT__?.mini||window.__HUD_BOOT__?.edge||window.__HUD_BOOT__?.embedded)return
 const key='atelier.welcome.602',q=s=>document.querySelector(s),b=document.body
 const blocked=()=>b.matches('.locked,.protected,.covered,.shielded,.mini,.studio-mini')
 const get=k=>{try{return localStorage.getItem(k)}catch{return null}}
 const prior=()=>get(key)||get('hud_v3_palette')||get('olio2-mode')||get('olio2-pic')||get('hud_v3_theme')||
  ['hudchat','workboard','goals','stats','tree'].some(id=>get('studio_seen_'+id))
 const existing=prior()
 const dialog=document.createElement('dialog')
 dialog.id='atelierStart';dialog.setAttribute('aria-labelledby','startTitle')
 const save=()=>{try{localStorage.setItem(key,'seen')}catch{}}
 let page=0,origin,point
 function quit(){
  save();dialog.close()
  if(origin?.isConnected&&origin.offsetWidth)origin.focus({preventScroll:true})
 }
 dialog.addEventListener('cancel',e=>{e.preventDefault();quit()})
 function button(text,fn,cls=''){
  const el=document.createElement('button');el.type='button';el.className=cls;el.textContent=text;el.onclick=fn;return el
 }
 function visible(s){
  return [...document.querySelectorAll(s)].find(n=>{
   const r=n.getBoundingClientRect()
   return r.width&&r.height&&r.bottom>0&&r.right>0&&r.x<innerWidth&&r.y<innerHeight&&getComputedStyle(n).visibility!=='hidden'
  })
 }
 function place(){
  if(!dialog.open)return
  const el=point&&visible(point)
  dialog.style.removeProperty('top');dialog.style.removeProperty('bottom')
  dialog.classList.toggle('aim',!!el)
  if(!el)return
  const r=el.getBoundingClientRect()
  dialog.style.setProperty('--gx',r.x+'px');dialog.style.setProperty('--gy',r.y+'px')
  dialog.style.setProperty('--gw',r.width+'px');dialog.style.setProperty('--gh',r.height+'px')
  if(r.bottom+dialog.offsetHeight+32<innerHeight)dialog.style.top=r.bottom+16+'px'
  else if(r.top>dialog.offsetHeight+32)dialog.style.bottom=innerHeight-r.top+16+'px'
 }
 const atlas=()=>!!q('#uPage')&&!q('#at6-key')
 function draw(){
  const steps=atlas()?[
   ['#uPage,.oNav','先找到要读的那一页','点顶栏的圆钮展开阅读、任务和回顾。打开四视图，选星图看会话，点亮点回到正文。'],
   ['#uMore,.oNav','去工作板看谁在忙','从工作台菜单进入工作板。点成员卡看任务，在工作板切换原版和专辑。卡片上的字会告诉你任务是否结束。'],
   ['#uMore,[title="外观与通道"]','随时换回自己的颜色','打开更多操作，选「新手导览」可重选外观。也可以在完整工作台按 Shift + Alt + /。']
  ]:[
   ['#at6-key,.oNav','从这里打开工作台','点工作台，或按 Shift + Alt + K。选「目标」看任务，选「会话」回到正文。四视图可以按关系、日期或关键词找会话。'],
   ['#at6-key','把两条意见放在一起','在会话里点两条消息旁的书签，打开工作台，依次点两个加号和「对读」。点正文回原句。书签只保留到本窗口刷新或关闭。'],
   ['[title="外观与通道"],#at6-key','随时回来','从「外观与通道」重开新手导览，或按 Shift + Alt + /。要收起当前面板，按 Esc。']
  ]
  const [target,title,detail]=steps[page-1]||['','选一套工作台外观','暮景 · 雨后暮光　点一幅画或一种纸色试用。']
  point=target
  dialog.innerHTML='<div class="agTop"><span>Alma × HUD</span><small></small></div><h2 id="startTitle" tabindex="-1"></h2><p></p><div class="agSw"></div><footer></footer>'
  const at=s=>dialog.querySelector(s)
  at('small').textContent=(page+1)+' / 4';at('h2').textContent=title;at('p').textContent=detail
  if(!page){
   const holder=at('.agSw'),current=b.dataset.olio
   const add=(name,color,choice,active)=>{
    const item=button(name,()=>{


     window.dispatchEvent(new CustomEvent('atelier-choose',{detail:choice}))
     for(const child of holder.querySelectorAll('button'))child.setAttribute('aria-pressed',String(child===item))
     at('p').textContent='已选「'+name+'」。可继续换色，或进入导览。'
    })
    item.dataset.kind=choice.startsWith('art')?'art':choice;item.setAttribute('aria-pressed',String(active))
    item.style.setProperty('--sample',color);;(choice.startsWith('art')?artRow:holder).append(item)
   }
   const artRow=document.createElement('div');artRow.className='artRow';holder.append(artRow)
   const hosted=Array.isArray(window.__olioHost)

   const free=(!hosted||!!get('atelier.localLook'))
   const arts=['雨后暮光','卡茨基尔','乔治湖','安第斯','山醒之前','麦浪与柏','水城晨光','林间观月','莫奈的日落']
   ;[...document.querySelectorAll('.oArt [data-pic]')].slice(0,9).forEach((e,i)=>{
    const col=['#454959,#c38767','#588386,#e1c38a','#466689,#a9c7cf','#416759,#c4ab70','#2c4954,#d5ba91'][i]
    add(arts[i],i===4?'var(--scene4)':getComputedStyle(e).getPropertyValue('--o-art')||'linear-gradient(130deg,'+col+')','art'+i,free&&String(i)===current)
   })
   ;['linen','mist','tide','silver','dusk'].forEach((id,i)=>{
    const col=['#ceb79a,#fff5de','#8ba5c9,#ecf4ff','#5c9b91,#d7eee3','#9ca5af,#edf0f0','#697887,#eccfa7'][i]
    add(['亚麻','雾蓝','潮汐','银灰','暮色'][i],'linear-gradient(135deg,'+col+')',id,free&&current===undefined&&b.dataset.palette===id)
   })
   if(current!=='0'||!artRow.children.length)at('p').textContent='点色样即时预览，随时可以重选。'
   if(hosted)add('跟随 Alma 外观','#e7dccb','host',!get('atelier.localLook'))
  }
  const foot=at('footer')
  foot.append(button(page?'上一步':'跳过导览',()=>{if(page){page--;draw()}else quit()}))
  if(page&&page<3)foot.append(button('跳过',quit))
  foot.append(button(page===3?'开始使用':page?'下一步':'看看怎么用',()=>{if(page===3)return quit();page++;draw()},'agNext'))
  dialog.scrollTop=0
  if(dialog.open){at('h2').focus({preventScroll:true});place()}
 }
 function open(first=false){
  if(blocked()||dialog.open||document.querySelector('dialog[open]'))return
  // The first swatch and the actual reader must start on the same painting.
  // A manual replay is read-only until the visitor chooses another swatch.
  if(first&&!existing&&!prior()&&q('.oArt [data-pic="0"]')){
   window.dispatchEvent(new CustomEvent('atelier-choose',{detail:'art0'}))
  }
  if(!dialog.isConnected)b.append(dialog)
  page=0;origin=document.activeElement;draw();dialog.showModal();place()
 }
 window.addEventListener('atelier-help',()=>setTimeout(()=>open(false),100))
 window.addEventListener('resize',place)
 window.addEventListener('keydown',e=>{
  if(e.shiftKey&&e.altKey&&e.code==='Slash'&&!e.metaKey&&!e.ctrlKey&&!e.target.closest('input,textarea,[contenteditable]')){e.preventDefault();open()}
  if(dialog.open&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();quit()}
 },true)
 new MutationObserver(()=>{if(dialog.open&&blocked())dialog.close()}).observe(b,{attributes:true,attributeFilter:['class']})
 if(!existing&&!document.body.matches('.locked,.protected,.covered,.shielded')){
  const show=()=>{if(!document.hidden&&!blocked()&&!prior()&&!document.activeElement?.matches('input,textarea,[contenteditable]'))open(true)}
  if(document.hidden)document.addEventListener('visibilitychange',show,{once:true});else setTimeout(show,900)
 }
})()

;(()=>{
 const available=()=>window===top&&window.__atelierNative&&!document.hidden&&!document.body.matches('.locked,.protected,.covered,.shielded')
 const view=id=>document.querySelector('#mainSeg button[data-view="'+id+'"]')?.click()
 function desk(){
  if(!available())return
  const mode=window.__deskStart
  if(!['read','work'].includes(mode))return
  delete window.__deskStart
  view(mode==='read'?'hudchat':'workboard')
 }
 window.addEventListener('atelier-desk',desk)
 document.addEventListener('visibilitychange',desk)
 window.addEventListener('atelier-nav',e=>{
  if(!available()||typeof e.detail!=='string')return
  if(e.detail==='tools'){document.querySelector('#settingsBtn')?.click();return}
  const group=/^drop:(talk|task|look):/.exec(e.detail)?.[1]
  if(group)view({talk:'hudchat',task:'goals',look:'tree'}[group])
 })
 desk()
})()

/* Unified Atelier */
;(()=>{
 'use strict'
 let ctx,enabled=false,volume=.21,last=-1000,serial=0
 const sounds=new Set(),bound=new WeakSet(),blocked='.locked,.protected,.covered,.shielded,[inert]'
 try{
  enabled=localStorage.getItem('hud_sound')==='on'&&!['alma.touch','hud_sound'].some(k=>localStorage.getItem(k)==='off')
  volume=Math.min(.55,Math.max(.05,Number(localStorage.getItem('alma.level'))||volume))
 }catch{}
 function stamp(k,v){try{localStorage.setItem(k,v)}catch{}}
 function stop(){for(const s of sounds){try{s.stop()}catch{}}sounds.clear()}
 // Each gesture uses one buffer. Noise through damped resonators, no samples or network.
 // Centre frequency, grain width, decay in ms, spacing between contacts.
 const timbres={
  glass:[2540,.09,56,[0]],pin:[2130,.12,48,[0,24]],unpin:[1260,.23,46,[0,17]],
  page:[1380,.76,95,[0,27]],back:[970,.64,80,[0,20]],open:[1680,.32,67,[0,33]],
  close:[1100,.28,56,[0,18]],fan:[1780,.69,78,[0,24,55]],fold:[1090,.61,62,[0,18,30]],
  orbit:[1860,.075,106,[0,43]],grid:[2280,.19,46,[0,18,37]],date:[1310,.42,60,[0,30]],
  list:[1510,.28,48,[0,15]],note:[2580,.74,72,[0,32,48]],send:[1340,.46,93,[0,40]],
  move:[1670,.45,50,[0]],tick:[1630,.14,41,[0]],sync:[1320,.21,67,[0,39]],
  search:[2100,.1,78,[0]],board:[980,.24,64,[0,26]],tree:[1480,.2,48,[0,24,44]],
  flow:[1170,.48,85,[0,42]],stats:[1940,.13,54,[0,25]],goals:[1620,.19,68,[0,35]],
  home:[1020,.34,81,[0,31]],hudchat:[1440,.56,75,[0,26]],settings:[1660,.12,42,[0,13]]
 }
// Non-musical contact sounds. Each layer is [delay, resonance, bandwidth,
// attack, tail, texture, energy, sweep]. No audio files or background loop.
const olioContact = [
 [[0,1760,.18,1,48,'drop',.74,-.32],[24,2810,.24,1,36,'drop',.32,-.16],[3,760,.62,5,82,'air',.2,0]],
 [[0,680,.19,.6,53,'wood',1,-.09],[11,1190,.38,.5,27,'wood',.39,-.19],[18,455,.34,3,50,'air',.27,0]],
 [[0,830,.45,5,95,'wave',.82,.32],[30,1380,.24,7,91,'wave',.48,-.16]],
 [[0,2190,.16,.3,38,'stone',.91,-.12],[5,1320,.13,.6,44,'stone',.54,.03],[36,1100,.5,2,58,'air',.22,-.19]],
 [[0,530,.67,7,113,'air',.86,.27],[15,1530,.25,4,80,'drop',.36,.19]],
 [[0,2140,.53,2,58,'straw',.85,.21],[9,1290,.49,3,68,'straw',.66,.14],[34,2430,.63,1,52,'straw',.41,-.35]],
 [[0,1190,.16,1,51,'wood',.76,-.12],[9,630,.48,4,84,'wave',.74,.47],[38,2070,.14,2,58,'drop',.3,-.24]],
 [[0,414,.21,2,56,'felt',1,-.13],[3,874,.6,4,46,'felt',.38,-.22],[25,1860,.55,5,47,'air',.11,-.1]],
 [[0,1090,.52,4,90,'brush',.95,-.48],[12,1880,.22,7,102,'brush',.45,-.36],[54,572,.28,6,87,'wave',.44,.19]]
]
function paintContact(a,rate,theme,kind,hz,ms,hits,change,random){
 const reverse=['close','fold','back','unpin'].includes(kind)
 const light=['tick','move','glass','settings','list'].includes(kind)
 const speed=(light?.63:reverse?.78:1)*Math.min(1.12,.68+ms/230)
 const lift=Math.pow(hz/1540,.42)*change*(reverse?.81:1)
 const layers=olioContact[theme]
 for(let i=0;i<layers.length;i++){
  const [delay,center,width,rise,tail,type,weight,bend]=layers[i]
  const start=Math.floor((delay*speed+(i&&hits.length>1?hits[Math.min(i,hits.length-1)]*.36:0))*rate/1000)
  const length=Math.min(a.length-start,Math.ceil(tail*speed*rate/1000))
  const base=center*lift, decay=Math.exp(-Math.PI*base*width/rate)
  let x=0,y=0,grain=0,ph=0
  for(let n=0;n<length;n++){
   const u=n/length,t=1000*n/rate
   const f=base*(1+bend*(reverse?1-u:u))
   ph+=2*Math.PI*f/rate
   if(n%Math.max(1,Math.round(rate*.0023))===0)grain=random()
   let input=random()
   if(type==='wood'||type==='stone')input+=(n===0?3:0)
   if(type==='brush'||type==='straw')input*=.49+.51*grain
   const z=(1-decay)*input+2*decay*Math.cos(2*Math.PI*f/rate)*x-decay*decay*y
   y=x;x=z
   const hard=type==='stone'||type==='wood'
   const env=Math.min(1,t/rise)*(1-u)**2*Math.exp(-(hard?5:type==='felt'?4:1.55)*u)
   const ripple=type==='wave'?(.72-.28*Math.cos(3*Math.PI*u)):1
   const tap=type==='drop'?.25*Math.sin(ph)*Math.exp(-7*u):0
   a[n+start]+=weight*env*ripple*(z+tap)
  }
 }
}

 function play(kind='glass',key='',selection=document.body.dataset.olio){
   const theme=/^[0-8]$/.test(selection)?Number(selection):-1
   if(document.querySelector('.privacy-shield:not([hidden])'))return
  if(!enabled||document.hidden||document.body.matches(blocked))return
  try{
   const C=window.AudioContext||window.webkitAudioContext
   if(!C)return
   ctx??=new C()
   if(ctx.state!=='running')ctx.resume().catch(()=>{})
   const now=performance.now(),gap=now-last;last=now
   const [hz,width,ms,hits]=timbres[kind]||timbres.glass
   let code=7
   for(const c of key)code=Math.imul(code,31)+c.charCodeAt(0)|0
   let seed=code^Math.imul(++serial,1597334677)
   function random(){seed=Math.imul(seed,1664525)+1013904223|0;return seed/2147483648}
   const rate=ctx.sampleRate,change=.925+(code&255)*.00059+random()*.033
   const dur=ms*(1+random()*.055),buf=ctx.createBuffer(1,Math.ceil((theme<0?dur+hits.at(-1):196)*rate/1000),rate),a=buf.getChannelData(0)
   const down=['close','fold','back','unpin'].includes(kind)
   if(theme>=0)paintContact(a,rate,theme,kind,hz,ms,hits,change,random);else hits.forEach((start,i)=>{
    const offset=Math.floor(start*rate/1000),len=Math.floor(dur*rate/1000)
    const f=hz*change*(down?1-i*.14:1+i*.12),r=Math.exp(-Math.PI*f*width/rate)
    const k=2*r*Math.cos(Math.PI*2*f/rate)
    let x=0,y=0
    for(let j=0;j<len;j++){
     const u=j/len,n=random()*(1-r)+k*x-r*r*y
     y=x;x=n
     const edge=width>.4?8:1.2,attack=Math.min(1,j*1000/rate/edge)
     a[j+offset]+=n*attack*Math.exp(-(width>.4?3.9:6)*u)*(1-u)*(1-i*.17)
    }
   })
   let peak=.001;for(const x of a)peak=Math.max(peak,Math.abs(x))
   let rms=0
   if(theme>=0) {for(const x of a)rms+=x*x;rms=Math.sqrt(rms/a.length)}
   const gain=theme>=0?volume*Math.min(.65/peak,.072/Math.max(.0001,rms))*(gap<90?.23:gap<185?.50:1)*(['move','tick','glass'].includes(kind)?.68:1):volume*(gap<90?.25:gap<185?.52:1)*(width>.4?.54:.76)/peak
   for(let i=0;i<a.length;i++)a[i]*=gain
   if(sounds.size>=4){const old=sounds.values().next().value;old.stop();sounds.delete(old)}
   const source=ctx.createBufferSource();source.buffer=buf;source.connect(ctx.destination)
   source.onended=()=>{sounds.delete(source);source.disconnect()};sounds.add(source);source.start()
  }catch{}
 }
 function voice(n){
  const on=n.matches('[aria-expanded=true],[aria-pressed=true],.active,.is-active,:checked')||n.matches('summary')&&n.parentNode.open
  if(n.dataset.sfx)return n.dataset.sfx
  if(n.matches('.odToggle,.aStackKey'))return on?'fold':'fan'
  if(n.matches('.uTools .uBtn'))return on?'list':'grid'
  if(n.matches('.at6-pin'))return on?'unpin':'pin'
  if(n.matches('.aLay,.st2-fan,.st2-day button:not(.st2-item)'))return on||n.closest('.spread')?'fold':'fan'
  if(n.matches('.uQuick [data-mode]'))return ['orbit','grid','date','list'][n.dataset.mode]
  if(n.matches('summary,[aria-haspopup],#uMore,#uPage,#uFlow,.foldKey,#collapse'))return on?'close':'open'
  const k=[n.id,n.dataset.view,n.dataset.to,n.dataset.action,n.dataset.icon,n.className].join(' ')
  for(const [re,v] of [[/close|hide|dismiss|shrink|veil/i,'close'],[/back|prev|undo|return/i,'back'],[/send|submit/i,'send'],[/orbit|star/i,'orbit'],[/date|calendar/i,'date'],[/deck|cards|stack/i,'fan'],[/grid|canvas/i,'grid'],[/workboard|wbJump|board/i,'board'],[/vertical|list/i,'list'],[/pin|bookmark|save/i,on?'unpin':'pin'],[/search|find/i,'search'],[/pen|draft|note/i,'note'],[/refresh|sync|retry/i,'sync'],[/home|tree|goals|flow|stats|hudchat|settings/i,''],[/next|page|uRow|uCover|st2-item|\brow\b/i,'page']]){
   if(re.test(k))return v||k.match(re)[0].toLowerCase()
  }
  return n.matches('[aria-pressed],[role=switch],input')?on?'move':'tick':'glass'
 }
 function bind(doc){
  if(!doc||bound.has(doc))return
  bound.add(doc)
  function handle(e){
   if(!e.isTrusted||doc.hidden||doc.body.matches(blocked)||doc.querySelector('.privacy-shield:not([hidden])'))return
   const n=(e.composedPath?.()[0]||e.target).closest?.(e.type==='change'?'select,input[type=range],input[type=checkbox],input[type=radio]':'button,summary,[role=button],[role=tab],[role=menuitem],a[href],.row[data-id],.odTask,.sNode,.st2-item')
   if(!n||n.closest('[inert],[disabled],[aria-disabled=true],[hidden],[data-touch=mute]')||n.matches('input,select')&&e.type==='click')return
   const ix=Array.prototype.indexOf.call(n.parentElement?.children||[],n)
   play(voice(n),[n.tagName,n.dataset.icon,n.id,String(n.className),ix,n.selectedIndex,n.closest('.odMember')?.dataset.voice].join('/'),n.dataset.pic??doc.body.dataset.olio??document.body.dataset.olio)
  }
  doc.addEventListener('click',handle,true);doc.addEventListener('change',handle,true)
 }
 bind(document)
 const frame=document.getElementById('hudchatFrame')
 function inner(){try{bind(frame.contentDocument)}catch{}}
 if(frame){frame.addEventListener('load',inner);inner()}
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();ctx?.suspend().catch(()=>{})}})
 function set(on){
  enabled=!!on
  for(const k of ['alma.touch','hud_sound'])stamp(k,enabled?'on':'off')
  if(enabled)play('open');else stop()
  document.querySelectorAll('.studio-option[data-touch=mute]').forEach(n=>{n.textContent='操作音 · '+(enabled?'开启':'关闭');n.setAttribute('aria-pressed',String(enabled))})
 }
 window.atelierTouch={play,get enabled(){return enabled},get volume(){return volume},set,level(v){volume=Math.max(.05,Math.min(.55,v));stamp('alma.level',String(volume))}}
})()
