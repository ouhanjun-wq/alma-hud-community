// Procedural signatures, in a shared 80-unit coordinate system.
function fireOrbit(node,index,name,identified){
 const badge=document.createElement('b'),canvas=document.createElement('canvas')
 canvas.width=canvas.height=192;canvas.setAttribute('aria-hidden','true')
 node.append(canvas,badge)
 badge.textContent=name.replace(/^(桌面|本机)\s*/,'').slice(0,1).toUpperCase()||'·'
 if(identified){
  const asset=['gemini','antigravity','claude','dsh-flash','dot-coordinator','chatgpt'][index]
  const src=window.boardMarks?.[asset]||(window.__HUDCHAT_SHIM__?.token?'/hudchat/icons/'+asset+'.png?token='+encodeURIComponent(window.__HUDCHAT_SHIM__.token):'')
  if(src){const img=new Image();img.alt='';img.onload=()=>badge.replaceChildren(img);img.src=src}
 }
 const g=canvas.getContext('2d'),tau=2*Math.PI,{cos,sin,pow,abs,max,min}=Math
 g.setTransform(2.4,0,0,2.4,96,96)
 g.lineCap=g.lineJoin='round'
 const clamp=t=>min(1,max(0,t)),smooth=t=>clamp(t)**2*(3-2*clamp(t))
 const xy=(a,r)=>[r*cos(a),r*sin(a)]
 let color='',light='',tint='',shine='',mode='',from=.1,target=1,power=0,clock=0,started=0,last=0,raf=0,ratio=0,oldRatio=0,ratioAt=0,seen=true,popped=0
 const card=node.closest('.odMember'),board=node.closest('.orbitDesk'),mq=matchMedia('(prefers-reduced-motion:reduce)')
 const allowed=()=>!document.hidden&&document.body.dataset.power==='ac'&&!mq.matches
 const active=()=>allowed()&&board.dataset.paused!=='1'&&seen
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
  if(animate&&last&&now-last<32){raf=requestAnimationFrame(render);return}
  const dt=last?min(65,now-last):0;last=now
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
 changes.observe(document.body,{attributes:true,attributeFilter:['data-power','data-olio','data-theme']})
 changes.observe(board,{attributes:true,attributeFilter:['data-paused']})
 const removal=new MutationObserver(()=>{if(!node.isConnected)destroy()})
 removal.observe(document.body,{childList:true,subtree:true})
 function destroy(){cancelAnimationFrame(raf);observer.disconnect();changes.disconnect();removal.disconnect();document.removeEventListener('visibilitychange',refresh);mq.removeEventListener('change',refresh)}
 document.addEventListener('visibilitychange',refresh);mq.addEventListener('change',refresh)
 return {set,destroy}
}
// Workbench progress is derived from observable receipts, never elapsed time.
function workbench(rootNode){
 const add=(p,tag,cls,text)=>{const e=document.createElement(tag);e.className=cls;if(text!=null)e.textContent=text;p.append(e);return e}
 const board=add(rootNode,'section','orbitDesk'),header=add(board,'div','odHeader')
 board.setAttribute('aria-label','成员工作板')
 const title=add(header,'strong','','协作进度'),meter=add(header,'span','odTotal')
 meter.setAttribute('role','status')
 const toggle=add(header,'button','odToggle','收起')
 toggle.type='button';toggle.setAttribute('aria-expanded','true')
 const grid=add(board,'div','odGrid'),archive=add(board,'details','odArchive')
 const summary=add(archive,'summary','','已收步骤'),past=add(archive,'div','odPast')
 toggle.onclick=()=>{grid.hidden=!grid.hidden;toggle.textContent=grid.hidden?'展开':'收起';toggle.setAttribute('aria-expanded',String(!grid.hidden))}
 const voices=[
 [/neon|gemini(?!.*carbon)/i,'#70d8eb','#096789','星','2 6','rotate(3deg) translateY(-19px) scale(.83)'],
 [/carbon/i,'#cda6ff','#7141a3','棱','10 4 3 5','perspective(450px) rotateX(-64deg) scale(.9)'],
 [/claude|sonnet|opus/i,'#ffb397','#99422c','绢','27 7','translateX(20px) skewX(-7deg) scaleX(.82)'],
 [/deepseek|flash/i,'#9fc1ff','#315bb3','波','5 4 5 12','scale(1.055) translateY(-3px)'],
 [/豆特|\bdot\b/i,'#f3cb81','#88530c','环','3 3 12 5','scale(.58) rotate(-4deg)'],
 [/codex|gpt|astra/i,'#82dfc4','#146c56','束','17 3 4 5','translateX(-22px) scaleX(.62)']]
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
  node.animate([{opacity:0,transform:drift[idx][0]},{opacity:1,transform:'none'}],{duration:box?780:670,delay,fill:'backwards',easing:ease})
 }
 function leave(node,idx){
  if(!enabled()||!node.animate){node.remove();return}
  const slot=node.offsetTop
  const width=node.offsetWidth
  node.style.cssText='position:absolute;pointer-events:none;left:0;margin:0;top:'+slot+'px;width:'+width+'px;z-index:1'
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
 const enabled=()=>!document.hidden&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&document.body.dataset.power==='ac'&&!grid.hidden
 function update(round,participants){
  const frame=JSON.stringify([round,participants])
  if(previousFrame===frame)return
  previousFrame=frame
  if(lastRound!==round){for(const m of cards.values())m.orbit.destroy();grid.replaceChildren();cards.clear();lastRound=round;lastArchive='';archive.open=false}
  const logs=[],keys=new Set();let total=0,count=0
  participants.forEach((p,i)=>{
   const key=p.id+'-'+i;keys.add(key)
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
    const orbit=fireOrbit(ring,idx,p.name,index>=0)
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
    c={box,list,amount,wave,state,orbit,tasks:new Map()};cards.set(key,c)
   }
   const priorY=new Map([...c.tasks].map(([id,n])=>[id,n.offsetTop]))
   const priorHeight=c.list.getBoundingClientRect().height
   const shape=p.steps.map(x=>x.key+'/'+Number(!!x.done)).join(',')
   const morph=c.shape!==undefined&&shape!==c.shape&&enabled()
   c.shape=shape
   c.box.dataset.active=p.active&&next?'1':'0'
   c.box.dataset.voice=String(idx)
   c.box.dataset.error=/失败|停止|中断|未收到|出错/.test(p.state)?'1':'0'
   c.box.dataset.hold=!p.active&&next?'1':'0'
   c.box.dataset.done=next?'0':'1'
   while(c.amount.children.length<p.steps.length)add(c.amount,'i','')
   while(c.amount.children.length>p.steps.length)c.amount.lastChild.remove()
   Array.from(c.amount.children).forEach((n,j)=>n.dataset.step=p.steps[j].done?'1':p.steps[j]===next?'2':'0')
   c.amount.setAttribute('role','progressbar')
   c.amount.setAttribute('aria-valuenow',done.length)
   c.amount.setAttribute('aria-valuemax',p.steps.length)
   c.amount.setAttribute('aria-label',p.name+' 已收步骤')
   c.box.title=p.name+' · '+(next?p.state:'已收齐，待核验')+' · '+done.length+'/'+p.steps.length
   const pct=100*done.length/p.steps.length
   c.orbit.set(c.box.dataset.error==='1'?'issue':!next?'done':p.active?'run':'hold',pct/100)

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
    el.title=step.name+' · '+step.detail
    el.lastChild.textContent=step.detail
    el.setAttribute('aria-label',number+' '+step.name+' '+step.detail)
   }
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
  for(const [k,c] of cards)if(!keys.has(k)){c.orbit.destroy();leave(c.box,+c.box.dataset.voice,'#e2d8ba');cards.delete(k)}
  title.textContent='协作进度 · '+participants.length+' 位'
  const label=count+' / '+total
  if(meter.textContent!==label)meter.textContent=label
  archive.hidden=false
  if(lastArchive!==JSON.stringify(logs)){
   lastArchive=JSON.stringify(logs);summary.textContent='已收步骤 · '+count
   past.replaceChildren();for(const [name,step,detail] of logs)add(past,'div','',name+'　✓ '+step+' · '+detail)
  }
 }
 return {board,update}
}
function updateNativeDesk(desk,v){
 const posts=(v.posts||[]).filter(x=>!x.private&&!x.privateNote&&!x.outdated&&!x.withdrawn&&x.visibility!=='private')
 const active=v.state==='讨论中'
 const members=v.people.map((p,i)=>{
  const status=v.memberState?.[i]||'等待分工',job=v.plan?.units?.[i],ops=Object.values(v.ops||{}).filter(x=>x.i===i)
  const steps=[{key:0,name:'独立首稿',detail:job?.question||v.plan?.roles?.[i]||'等待分工'},{key:1,name:'交叉复核',detail:v.agenda?.ask?.find(x=>x.i===i)?.question||'各方首稿收齐后开始'}]
  if(ops.some(o=>o.stage===2)||posts.some(x=>x.i===i&&x.stage===2))steps.push({key:2,name:'定向回应',detail:'回答本轮追问'})
  for(const x of steps)x.done=posts.some(o=>o.i===i&&o.stage===x.key)
  return {id:p.id,name:p.name,state:active?status:v.state,active:active&&ops.some(x=>['sent','submitted','waiting'].includes(x.state)),steps}
 })
 if(v.coordinator&&!v.people.some(x=>x.id&&x.id===v.coordinator.id))members.push({id:v.coordinator.id,name:v.coordinator.name||'协调员',state:active?v.memberState?.[-1]||'等待汇合':v.state,active:active&&[-1,3].includes(v.stage),steps:[{key:0,name:'拆分问题',detail:'明确共同目标',done:!!v.plan},{key:1,name:'汇总',detail:'保留不同意见',done:posts.some(p=>p.stage===3)}]})
 desk.update(v.id,members)
}
