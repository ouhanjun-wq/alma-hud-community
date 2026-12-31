// A single document observer releases detached portraits, including
// cards removed as a group when switching layouts or closing a reader.
const hudPortraitCleanup=new Map()
const hudPortraitObserver=new MutationObserver(records=>{
 if(!records.some(r=>r.removedNodes.length))return
 for(const [node,dispose] of hudPortraitCleanup)if(!node.isConnected)dispose()
})
function hudBoardOrbit(node,index,name,identified,state,avatarKey){
 const badge=document.createElement('b'),canvas=document.createElement('canvas')
 canvas.width=canvas.height=192;canvas.setAttribute('aria-hidden','true')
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
 g.setTransform(2.4,0,0,2.4,96,96)
 g.lineCap=g.lineJoin='round'
 const clamp=t=>min(1,max(0,t)),smooth=t=>clamp(t)**2*(3-2*clamp(t))
 const xy=(a,r)=>[r*cos(a),r*sin(a)]
 let color='',light='',tint='',shine='',mode='',from=.1,target=1,power=0,clock=0,started=0,last=0,raf=0,ratio=0,oldRatio=0,ratioAt=0,seen=true,popped=0
 const card=node.closest('.odMember,.miniFace'),board=node.closest('.orbitDesk,#pane-flow'),mq=matchMedia('(prefers-reduced-motion:reduce)')
 const allowed=()=>state.motion!=='off'&&!document.hidden&&document.body.dataset.motionVisible!=='no'&&document.body.dataset.power==='ac'&&!mq.matches
 let enhanced=true
 const active=()=>enhanced&&allowed()&&board.dataset.paused!=='1'&&seen&&
  !(board.matches('[data-album],[data-sleeves]')&&card?.hasAttribute('data-sleeve'))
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
 changes.observe(document.body,{attributes:true,attributeFilter:['data-motion-visible','data-power','data-olio','data-theme','class']})
 changes.observe(board,{attributes:true,attributeFilter:['data-paused','data-album','data-sleeves']})
 if(!hudPortraitCleanup.size)hudPortraitObserver.observe(document.body,{childList:true,subtree:true})
 hudPortraitCleanup.set(node,destroy)
 function destroy(){cancelAnimationFrame(raf);observer.disconnect();changes.disconnect();hudPortraitCleanup.delete(node);if(!hudPortraitCleanup.size)hudPortraitObserver.disconnect();document.removeEventListener('visibilitychange',refresh);mq.removeEventListener('change',refresh)}
 document.addEventListener('visibilitychange',refresh);mq.addEventListener('change',refresh)
 return {set,destroy}
}
function atelierValley(model,host){
  const name=String(model||'').trim().toLowerCase().replace(/(?:\s+#?\d+|#\d+)$/,'')
  function band(n){
    if(/carbon|碳/.test(n))return 'ridge'
    if(/neon|霓虹/.test(n))return 'sun'
    if(/deepseek.*pro/.test(n))return 'inlet'
    if(/gpt[- ]?6\.4|gpt[- ]?6-4/.test(n))return 'fir'
    if(/deepseek|深度求索/.test(n))return 'lake'
    if(/opus/.test(n))return 'clay'
    if(/claude|sonnet|anthropic|克劳德/.test(n))return 'ochre'
    if(/antigravity|gravity/.test(n))return 'ridge'
    if(/gemini|google/.test(n))return 'cloud'
    if(/grok|xai/.test(n))return 'stone'
    if(/豆特|\bdot\b/.test(n))return 'grass'
    if(/terra/.test(n))return 'loam'
    if(/codex|openai|astra|chatgpt|gpt/.test(n))return 'bank'
  }
  const known=band(name)||band(String(host||'').toLowerCase())
  if(known)return known
  if(!name||/unknown|待核实|^alma$/.test(name))return 'stone'
  let h=0;for(const c of name)h=(31*h+c.charCodeAt(0))>>>0
  return ['stone','clay','grass','loam','cloud'][h%5]
}
const hudBoardVoices=[
 [/neon|gemini(?!.*carbon)/i,'#70d8eb','#096789','星','2 6','rotate(3deg) translateY(-19px) scale(.83)'],
 [/carbon/i,'#cda6ff','#7141a3','棱','10 4 3 5','perspective(450px) rotateX(-64deg) scale(.9)'],
 [/claude|sonnet|opus/i,'#ffb397','#99422c','绢','27 7','translateX(20px) skewX(-7deg) scaleX(.82)'],
 [/deepseek|flash/i,'#9fc1ff','#315bb3','波','5 4 5 12','scale(1.055) translateY(-3px)'],
 [/豆特|\bdot\b/i,'#f3cb81','#88530c','环','3 3 12 5','scale(.58) rotate(-4deg)'],
 [/codex|gpt|astra/i,'#82dfc4','#146c56','束','17 3 4 5','translateX(-22px) scaleX(.62)']]
// Size from the reading column, never the screen or the number of providers.
// A single pair of locally served sheets. A sleeve is independent of the theme tint.
const recordKey='atelier.sleeve.v1'
function sleeveId(model,avatar){
 const m=String(model||'').toLowerCase(),a=String(avatar||'').toLowerCase()
 function title(n){
  if(/carbon|碳/.test(n))return 'carbon'
  if(/neon|霓虹/.test(n))return 'neon'
  if(/sonnet/.test(n))return 'sonnet'
  if(/opus/.test(n))return 'opus'
  if(/astra/.test(n))return 'astra'
  if(/terra/.test(n))return 'terra'
  if(/(?:deepseek|深度求索|dsh).*pro/.test(n))return 'pro'
  if(/flash/.test(n))return 'flash'
  if(/gpt[- ]?6[.-]4/.test(n))return 'gpt64'
 }
 return title(m)||title(a)||({bank:'build',cloud:'gemini',ridge:'gravity',sun:'neon',ochre:'prose',clay:'opus',lake:'deep',grass:'dot',stone:'grok',loam:'terra',fir:'gpt64',inlet:'pro'})[atelierValley(m,a)]||'build'
}
function shortTaskHint(raw){
 const text=String(raw||'').replace(/^(群聊|单聊)\s*·\s*/,'').trim()
 const chars=Array.from(text)
 return chars.length>4?chars.slice(0,3).join('')+'…':text
}
function labelSleeve(card,on){
 const label=card.querySelector('.odInfo strong')
 if(!label)return
 const raw=label.title||label.textContent
 const short=raw.replace(/^deepseek:deepseek[- ]/i,'DeepSeek ').replace(/^gpt-(\d+\.\d+)-astra$/i,'GPT-$1 Astra').replace(/^(?:claude|gemini|deepseek)[- ]+(?=sonnet|carbon|neon|flash|opus)/i,'').replace(/^codex[- :]+(?=gpt)/i,'')
 const small=card.closest('[data-jacket=mini],[data-jacket=spine],[data-slim]')
 const text=on?(small?short.replace(/^deepseek[- ]+pro$/i,'DS Pro').replace(/^GPT[- ]+([0-9.]+) Astra$/i,'Astra $1'):short):raw
 if(label.textContent!==text)label.textContent=text
}
function jacket(card){
 if(!card.classList.contains('flowBoardCard'))labelSleeve(card,true)
 let el=card.querySelector('.lpArt')
 if(!el){
  el=document.createElement('span');el.className='lpArt'
  el.setAttribute('aria-hidden','true');card.prepend(el)
 }
 if(el.dataset.print!==card.dataset.sleeve)el.dataset.print=card.dataset.sleeve
}
// Keep the association in memory, not in saved chat history. One deck per cover family.
const pressRuns=new Map(),pressSequence=new Map()
function pickSleeve(card,family,id,version){
 if(card._stamp===id&&card.dataset.sleeve===family)return
 const group=family+'|'+id
 if(!pressRuns.has(group)){
  // Rotate the first draw for different GPT versions, then draw without replacement.
  const model=String(version||'').toLowerCase().match(/gpt[- ]?(\d+)[.-](\d+)/)
  let run=pressSequence.get(family)
  if(!run||!run.length){
   const last=run?.last
   run=[0,1,2,3,4]
   for(let i=4;i>0;i--){let j=Math.floor(Math.random()*(i+1));[run[i],run[j]]=[run[j],run[i]]}
   let first=model&&Math.random()<.4?(+model[2])%5:Math.random()<.48?0:run[4]
   if(last===first)first=run.find(v=>v!==last)
   const slot=run.indexOf(first);[run[slot],run[4]]=[run[4],run[slot]]
   pressSequence.set(family,run)
  }
  const busy=new Set()
  for(const e of card.parentElement?.querySelectorAll('.odMember[data-sleeve="'+family+'"]:not(.odLeaving)')||[]){
   if(e!==card&&e.dataset.cut)busy.add(+e.dataset.cut)
  }
  let idx=run.findLastIndex(x=>!busy.has(x))
  if(idx<0&&busy.size<5){
   const free=[0,1,2,3,4].filter(x=>!busy.has(x)&&x!==run.last)
   if(free.length){run.push(free[Math.floor(Math.random()*free.length)]);idx=run.length-1}
  }
  run.last=run.splice(idx,1)[0]
  if(pressRuns.size>=512)pressRuns.delete(pressRuns.keys().next().value)
  pressRuns.set(group,run.last)
 }
 card._stamp=id;card.dataset.sleeve=family;card.dataset.cut=pressRuns.get(group)
}
function groove(box,p,current,op,clock,live,source){
 const allowed=clock.active&&box.dataset.track==='live'&&!op?.ended&&!source?.replay
 const label=String(p.state||'')
 const signal=!allowed?'':/接收中|正在接收|下载中|receiving|downloading/i.test(label)?'in':
   /发送中|正在发送|上传中|传输中|sending|uploading|transferring/i.test(label)?'out':
   live.output?'stream':''
 if(signal!==(box.dataset.pulse||'')){
  if(signal)box.dataset.pulse=signal
  else delete box.dataset.pulse
 }
 const caption=signal==='in'?'接收中':signal==='out'?'发送中':signal==='stream'?'输出中':''
 if(!signal&&!clock.onAir)return;clock.onAir=!!signal
 const status=box.querySelector('.odState')
 if(status){
  if(caption&&box.querySelector('.lpArt')){
   if(!status.dataset.prior)status.dataset.prior=p.state||status.textContent
   if(status.textContent!==caption)status.textContent=caption
  }else if(status.dataset.prior){
   if(['输出中','接收中','传输中','发送中'].includes(status.textContent))status.textContent=p.state||status.dataset.prior
   delete status.dataset.prior
  }
 }
}
// Use the same preference for every mounted board and the canvas.
function syncSleeves(on){
 for(const button of document.querySelectorAll('.lpSwitch,#flowSleeve'))button.syncSleeve?.(on)
}
function setSleeves(on){
 try{localStorage.setItem(recordKey,on?'on':'off')}catch{}
 syncSleeves(on)
}
window.addEventListener('storage',e=>{if(e.key===recordKey)syncSleeves(e.newValue==='on')})
function recordStyle(board,grid,fit){
 const b=document.createElement('button')
 b.type='button';b.className='lpSwitch'
 board.prepend(b)
 function apply(on){
  board.toggleAttribute('data-album',on)
  b.setAttribute('aria-pressed',String(on));b.textContent=on?'切回原版':'专辑'
  b.title=on?'切换到原版卡片':'切换到专辑卡片';b.setAttribute('aria-label',b.title)
  for(const c of grid.querySelectorAll('.odMember')){if(on)jacket(c);else{c.querySelector('.lpArt')?.remove();labelSleeve(c,false)}}
 }
 b.syncSleeve=on=>{apply(on);fit();board.resyncPrints?.()}
 apply(hudPrefRead(recordKey)==='on')
 b.onclick=()=>{
  const on=!board.hasAttribute('data-album')
  setSleeves(on)
 }
}

function hudFitBoard(board,grid){
 if(board.closest('#pane-workboard,.conversationWorkboard'))recordStyle(board,grid,()=>request())
 let count=0,scheduled=false,prior='',mounted=false
 const pane=board.closest('#pane-workboard')
 const fit=()=>{
   scheduled=false
   if(!board.isConnected){if(mounted){observer.disconnect();guard.disconnect()}return}
   mounted=true
   const width=board.clientWidth
   if(!width)return
   if(!count){grid.style.removeProperty('height');grid.style.backgroundImage='none';prior='';return}
   const lens=board.querySelector(':scope > .ovShell:not([hidden])')
   const compactPane=pane||board.closest('.conversationWorkboard')
   if(compactPane){
    const z=grid.currentCSSZoom||1,zone=compactPane.getBoundingClientRect()
    const top=(grid.getBoundingClientRect().top-zone.top)/z+compactPane.scrollTop
    const free=Math.floor(Math.max(30,(pane?compactPane.clientHeight:innerHeight*.48)-top-12))
    const members=[...grid.children].filter(n=>n.matches('.odMember:not(.odLeaving)'))
    if(!members.length)return
    const n=members.length,gap=n<5?8:n<12?6:4
    const maxCols=Math.max(1,Math.min(n,Math.floor((width+gap)/(115+gap))))
    let cols=Math.min(maxCols,Math.max(1,Math.floor((width+gap)/((board.hasAttribute('data-album')?(n>12?162:184):(n>12?135:175))+gap))))
    if(maxCols>=2&&n>=2)cols=Math.max(2,cols)
    if(n===3||n===4)cols=Math.min(2,maxCols)
    if(n>=7&&maxCols>=3)cols=Math.max(cols,3)
    const slot=c=>Math.floor((free+gap)/Math.ceil(n/c))-gap
    while(cols<maxCols&&slot(cols)<55)cols++
    cols=Math.ceil(n/Math.ceil(n/cols))
    if(board.hasAttribute('data-album')&&n>8&&n%cols===1&&cols<maxCols&&n%(cols+1)!==1&&width/(cols+1)>=160)cols++
    const polygon=n>=3&&n<=6&&n!==4&&maxCols>=2&&free>=(n===3?150:220)
    const hub=n===7&&width>=392&&free>=220
    const form=hub?'hub':polygon?['','','','triangle','','pentagon','hexagon'][n]:n===2&&cols===2?'pair':'rows'
    if(polygon)cols=2
    if(hub)cols=3
    const rows=polygon?(n===3?2:3):hub?3:Math.ceil(n/cols)
    const cap=board.hasAttribute('data-album')?(n<5?158:n<9?148:138):n===1?83:n<=3?74:n<=4?68:n<=6?64:n<=8?60:n<=12?55:48
    const natural=Math.max(28,Math.min(cap,Math.floor((free+gap)/rows)-gap))
    const h=board.hasAttribute('data-album')&&(natural<124||width/cols<157)?Math.min(86,natural):natural
    board.dataset.jacket=h<57?'spine':h<124||width/cols<157?'mini':'full'
    const narrow=width<370
    const cluster=Math.min(width,n===1?320:polygon||hub?536:cols*(n<=4?241:203)+gap*(cols-1))
    const bend=polygon&&n>3?Math.min(72,Math.max(0,(cluster-236)/2),cluster*.135):0
    const w=Math.min(board.hasAttribute('data-album')&&h>=124?h+30:Infinity,Math.floor((cluster-(cols-1)*gap-2*bend)/cols))
    const icon=Math.min(w<151?23:36,Math.max(17,Math.round(h*.46)))
    const pitch=h+((polygon||hub)?Math.min(38,Math.floor((free-h*rows)/(rows-1)),narrow?19:32):gap)
    const center=width*.5
    const height=(rows-1)*pitch+h
    const key=[n,width,w,h,pitch,cols,form,board.hasAttribute('data-album')].join(':')
    if(key===prior&&grid._first===members[0]&&members.every(c=>c._placed))return
    const moved=!!prior&&document.body.dataset.power==='ac'&&!document.hidden&&!document.body.matches('.studio-still,.atelierStill,.unified:not(.uMove)')&&!matchMedia('(prefers-reduced-motion:reduce)').matches
    prior=key;grid._first=members[0]
    const before=members.map(c=>c._placed&&moved?c.getBoundingClientRect():null)
    board.dataset.fit='compact';board.dataset.size=h<41?'line':h<54?'pair':'normal'
    board.dataset.form=form
    board.toggleAttribute('data-slim',w<184)
    board.toggleAttribute('data-no-wave',true)
    for(const [k,v] of Object.entries({'fit-columns':cols,'seat-w':w+'px','seat-h':h+'px','seat-gap':gap+'px','seat-icon':icon+'px','seat-pad':(w<160?5:8)+'px','seat-font':(w<144||h<44?11:w<190?12:13)+'px'}))board.style.setProperty('--'+k,String(v))
    grid.style.setProperty('height',height+'px','important')
    const points=[]
    const step=w+gap
    members.forEach((c,i)=>{
     let row=Math.floor(i/cols),len=Math.min(cols,n-row*cols),x=(i%cols-(len-1)/2)*step
     if(form==='rows'&&board.hasAttribute('data-album')&&cols>=3&&n%cols===1&&rows>1&&i>=n-cols-1){
      const k=i-(n-cols-1), upper=Math.ceil((cols+1)/2)
      row=rows-2+Number(k>=upper)
      len=k<upper?upper:cols+1-upper
      x=((k<upper?k:k-upper)-(len-1)/2)*step
     }
     if(polygon){
      row=n===6?Math.floor(i/2):Math.floor((i+1)/2)
      x=n!==6&&i===0?0:((i+(n===6?0:1))%2?1:-1)*(step/2+(row===1&&n>3?bend:0))
     }
     if(hub){
      row=i<2?0:i<5?1:2
      x=(row===1?i-3:(i%5-.5))*step
     }
     if(board.hasAttribute('data-album'))labelSleeve(c,true)
     const left=Math.round(center+x-w/2),y=row*pitch
     points.push([left+w/2,y+h*.5])
     c.style.setProperty('left',left+'px','important');c.style.setProperty('top',y+'px','important')
     c.style.setProperty('width',w+'px','important');c._placed=true
     c._shift?.cancel()
    })
    if(polygon||hub){
     const path=({triangle:[0,1,2],pentagon:[0,1,3,4,2],hexagon:[0,2,4,5,3,1],hub:[0,2,5,6,4,1]})[form]
     const d=path.map((i,j)=>{
      const [x,y]=points[i],[tx,ty]=points[path[(j+1)%path.length]]
      const dx=tx-x,dy=ty-y
      const trim=Math.min((w*.5+2)/Math.abs(dx),(h*.5+2)/Math.abs(dy))
      if(trim>=.49)return ''
      return 'M'+(x+dx*trim)+' '+(y+dy*trim)+'L'+(tx-dx*trim)+' '+(ty-dy*trim)
     }).join('')
     const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+'"><path d="'+d+'" fill="none" stroke="#b4a589" opacity=".45" stroke-width="1" stroke-dasharray="1 3" stroke-linecap="round"/></svg>'
     grid.style.backgroundImage='url("data:image/svg+xml,'+encodeURIComponent(svg)+'")'
    }else grid.style.backgroundImage='none'
    const after=members.map(c=>c.getBoundingClientRect())
    members.forEach((c,i)=>{
      if(!before[i])return
      const x=(before[i].left-after[i].left)/z,y=(before[i].top-after[i].top)/z
      if(board.hasAttribute('data-album')&&after[i].width&&after[i].height&&before[i].width&&before[i].height){
       const sx=Math.max(.82,Math.min(1.18,before[i].width/after[i].width)),sy=Math.max(.82,Math.min(1.18,before[i].height/after[i].height))
       if(Math.abs(x)+Math.abs(y)<2&&Math.abs(sx-1)+Math.abs(sy-1)<.03)return
       const r=Math.min(sx,sy)
       c._shift=c.animate([{translate:(x+(before[i].width-after[i].width)/z/2)+'px '+(y+(before[i].height-after[i].height)/z/2)+'px',scale:String(r)},{translate:'0px 0px',scale:'1'}],{duration:230,easing:'cubic-bezier(.2,.78,.2,1)'})
       return
      }
      if(Math.abs(x)+Math.abs(y)<1)return
      c._shift=c.animate([{translate:x+'px '+y+'px'},{translate:'0px 0px'}],{duration:248,easing:'cubic-bezier(.22,1,.36,1)'})
    })
    return
   }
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
 if(pane||board.closest('.conversationWorkboard')){
   const membership=new MutationObserver(request)
   membership.observe(grid,{childList:true})
 }
 if(pane)observer.observe(pane)
 // An observer on a persistent page must release a board removed on navigation.
 const guard=new MutationObserver(()=>{if(!board.isConnected){observer.disconnect();guard.disconnect()}})
 guard.observe(pane||board.parentNode||board,{childList:true})
 grid.addEventListener('click',event=>{
  if(pane)return;const task=event.target.closest('.odTask')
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

function createHUDWorkboard(root, state){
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
   return {n,approx,speed,v,output:!!(c.active&&(streaming||(graph?.value>0&&!(usable&&!streaming))))}
 }

 const rate=(n,d)=>n!=null&&d>0?+(1000*n/d).toFixed(1):'—'
 return function sync(rows,s={}){
  clearInterval(timer)
  function paint(){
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
     let watchScope,measure
     function place(){
       if(box.hidden)return
       if(!btn.isConnected||!btn.getClientRects().length){close();return}
       const r=c.box.getBoundingClientRect(),pad=8,z=box.currentCSSZoom||1
       const {width:w,height:h}=box.getBoundingClientRect()
       const x=Math.max(pad,Math.min(innerWidth-w-pad,r.left-12))
       const y=Math.max(pad,Math.min(innerHeight-pad-h,r.bottom+h+10<innerHeight?r.bottom+5:r.top-h-5))
       box.style.setProperty('left',x/z+'px','important')
       box.style.setProperty('top',y/z+'px','important')
     }
     function unmount(){
       watchScope?.abort();measure?.disconnect()
       if(box.matches(':popover-open'))box.hidePopover()
     }
     function mount(){
       if(!box.showPopover)return
       box.setAttribute('popover','manual')
       box.showPopover()
       watchScope=new AbortController()
       const on=(t,k,f)=>t.addEventListener(k,f,{signal:watchScope.signal,capture:true})
       on(document,'pointerdown',e=>{if(!btn.contains(e.target)&&!box.contains(e.target))close()})
       on(document,'keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}})
       on(document,'focusin',e=>{if(!btn.contains(e.target)&&!box.contains(e.target))close()})
       on(document,'visibilitychange',()=>{if(document.hidden)close()})
       on(window,'resize',place)
       on(document,'scroll',e=>{if(!box.contains(e.target))close()})
       measure=new ResizeObserver(place);measure.observe(box);measure.observe(btn)
       place()
     }

     function close(){unmount();if(opened===c.clock){stopRead();c.clock.fast=null;c.clock.baseline=null}clearTimeout(leave);pinned=false;box.hidden=true;btn.setAttribute('aria-expanded','false');btn.setAttribute('aria-pressed','false');if(opened===c.clock)opened=null}
     function show(){clearTimeout(leave);if(opened===c.clock)return
       opened?.close();opened=c.clock
       const rect=c.box.getBoundingClientRect()
       c.box.toggleAttribute('data-tip-up',rect.bottom>innerHeight*.58)
       c.box.toggleAttribute('data-tip-left',rect.right>innerWidth*.68)
       box.hidden=false;btn.setAttribute('aria-expanded','true');latestPaint?.();mount();readOpen()
     }
     c.clock.close=close
     const hideSoon=()=>{clearTimeout(leave);if(!pinned)leave=setTimeout(close,270)}
     btn.onpointerenter=e=>{if(e.pointerType!=='touch'&&!opened?.btn.matches('[aria-pressed=true]'))show()}
     btn.onpointerleave=hideSoon;box.onpointerenter=()=>clearTimeout(leave);box.onpointerleave=hideSoon
     btn.onfocus=()=>{if(btn.matches(':focus-visible'))show()};btn.onblur=e=>{if(!pinned&&!box.contains(e.relatedTarget))hideSoon()}
     btn.onclick=()=>{if(pinned)return close();show();pinned=true;btn.setAttribute('aria-pressed','true')}
     watch.innerHTML='<svg viewBox="0 0 54 54"><circle cx="27" cy="27" r="24" opacity=".26"/><g transform="rotate(-90 27 27)"></g><path d="M27 27L27 11" stroke-width="5"/><circle cx="27" cy="27" r="3" fill="currentColor"/><path d="M12 34A17 17 0 1 1 42 34" stroke-width="2.5" opacity=".62"/></svg>'
     use.className='otUse'
     use.innerHTML='<svg viewBox="0 0 54 16"><path/><g/></svg>'
    }
    const {btn,watch,use,list}=c.clock
    const coord=p.sourceIndex===-1||i>=s.size||p.id&&p.id===s.coord
    const ops=Object.entries(s.ops||{}).filter(([,o])=>o&&!o.private&&!o.privateNote&&o.visibility!=='private'&&!o.withdrawn&&!o.outdated&&(o.i===(p.sourceIndex??i)||coord&&o.i===-1)).sort((a,b)=>a[1].at-b[1].at)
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
    groove(c.box,p,current,op,clock,live,s)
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
  latestPaint=paint;board.resyncPrints=paint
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
 const board=add(rootNode,'section','orbitDesk'),header=add(board,'div','odHeader')
 board.setAttribute('aria-label','成员工作板')
 const title=add(header,'strong','','协作进度'),meter=add(header,'span','odTotal')
 meter.setAttribute('role','status')
 const toggle=add(header,'button','odToggle','收起')
 toggle.type='button';toggle.setAttribute('aria-expanded','true')
 const grid=add(board,'div','odGrid'),archive=add(board,'details','odArchive')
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
 const enabled=()=>!document.body.matches('.still,.studio-still')&&hudPrefRead('studio-v2-live')!=='off'&&state.motion!=='off'&&!document.hidden&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&document.body.dataset.power==='ac'&&!grid.hidden
 const syncClocks=odClocks(board,cards,add);const refreshViews=odLenses(board,header,grid,toggle,add)
 const fitCards=board.closest('.flowDetailBoard')?null:hudFitBoard(board,grid)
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
   const chief=c.box.querySelector('.odInfo strong');chief.title=p.name;chief.textContent=p.name;const priorY=new Map([...c.tasks].map(([id,n])=>[id,n.offsetTop]))
   const priorHeight=c.list.getBoundingClientRect().height
   const shape=p.steps.map(x=>x.key+'/'+Number(!!x.done)).join(',')
   const morph=c.shape!==undefined&&shape!==c.shape&&enabled()
   c.shape=shape
   c.box.dataset.active=p.active&&next?'1':'0'
   c.box.dataset.voice=String(idx)
   const valley=atelierValley(p.name,p.avatarKey);if(c.box.dataset.valley!==valley)c.box.dataset.valley=valley
   const print=sleeveId(p.name,p.avatarKey)
   pickSleeve(c.box,print,p.printId||p.id,p.name)
   const topic=String(next?.detail||p.steps.at(-1)?.detail||p.title||'').replace(/^群聊\s*·\s*/,'').trim()
   const infoBox=chief.parentElement
   if(infoBox.dataset.subject!==topic){
    infoBox.dataset.subject=topic;infoBox.querySelector(".odState").dataset.subject=shortTaskHint(topic)
    infoBox.title=topic?p.name+' · '+topic:p.name
   }
   if(board.hasAttribute('data-album'))jacket(c.box)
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
   c.box.title=p.name+' · '+(next||!p.steps.length?p.state:'已收齐，待核验')+' · '+done.length+'/'+p.steps.length
   const pct=p.steps.length?100*done.length/p.steps.length:0
   c.orbit.set(c.box.dataset.error==='1'?'issue':p.finished&&!p.active&&!/空闲|停止|待核|取消|idle|stopped/.test(p.state)?'done':p.active?'run':'hold',pct/100)

   c.box.toggleAttribute("data-constrained",/受阻|限流|配额/.test(p.state))
   c.box.dataset.track=/失败|受阻|限流|配额|异常|错误|中断|出错/.test(p.state)?'issue':/取消|停止/.test(p.state)?'stop':!p.active&&!/空闲|停止|待核|取消|idle|stopped/.test(p.state)&&(p.finished||/^(已完成|已结束|完成|completed|done)$/.test(p.state))?'done':/等待|暂停|待命|待批|待你|waiting|paused/i.test(p.state)?'hold':!next||/待核|已收/.test(p.state)?'review':p.active?'live':'hold'
   c.state.textContent=next||!p.steps.length?(p.state||'等待中'):'已收齐 · 待核验'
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
 return {board,update}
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
/* The native panel may have an opaque origin. Bind view-only commands to this frame. */
const hudViewKey=parent!==window&&/^#hudView=[0-9a-f]{32}$/.test(location.hash)?location.hash.slice(9):'';
/* ==========================================================================
 * Embedded Original HUDChat Native WebKit Shim v3.0
 * - Maps window.webkit.messageHandlers.hud.postMessage({ op, key }) to /api/hudchat
 * - Render every public room participant regardless of preset.
 * - Upgrades real-time group-chat auto-refresh with scroll anchor preservation
 * - Deduplicates legacy static 7-field shared context using Alma live native context
 * ========================================================================== */
(function () {
  'use strict';

  const SHIM = window.__HUDCHAT_SHIM__ || { token: '', palette: 'linen', theme: 'auto', motion: 'auto', mini: false };
  if(parent===window){try{if(localStorage.getItem('folio-motion')==='off')SHIM.motion='off'}catch{}}
  const TOKEN = SHIM.token || '';
  const tokQ = encodeURIComponent(TOKEN);


  function apiPost(body) {
    return fetch('/api/hudchat?token=' + tokQ, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + TOKEN,
      },
      body: JSON.stringify(body),
    }).then((r) => r.json());
  }

  function apiGet(path) {
    const sep = path.includes('?') ? '&' : '?';
    return fetch(path + sep + 'token=' + tokQ, {
      headers: { Authorization: 'Bearer ' + TOKEN },
    }).then((r) => r.json());
  }

  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  const sysDark = window.matchMedia?.('(prefers-color-scheme: dark)');
  const sysReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  let railAnimation = null;

  document.addEventListener('olio-reader',applyPrefs,true)
  function applyPrefs() {
    if (!document.body) return;
    const { palette = 'linen', theme = 'auto', motion = 'auto', onAC } = SHIM;
    const isDark = document.body.hasAttribute('data-olio') || theme === 'dark' || (theme === 'auto' && (document.body.dataset.folioHost?document.body.dataset.folioHost==='dark':Boolean(sysDark?.matches)));
    const enabled = motion !== 'off';
    const plugged = onAC === true;
    const reduced = Boolean(sysReduced?.matches);
    const enhanced = enabled && plugged && !reduced;
    document.body.dataset.palette = 'linen';
    document.body.dataset.theme = isDark ? 'dark' : 'light';
    document.body.dataset.power = enhanced ? 'ac' : 'battery';
    if (typeof window.theme === 'function') window.theme(isDark);
    else document.body.classList.toggle('dark', isDark);

    window.setDesktopPower?.({
      ac: plugged,
      enabled,
      glass: enhanced,
      reduced,
      size: Number(hudPrefRead('hud-text')) || 15.5,
    });
    if (document.body.classList.contains('mini')) {
      window.setMiniPower?.({ motion: enhanced, glass: enhanced });
    }
    if (!enhanced) {
      railAnimation?.cancel();
      document.getAnimations?.().forEach((animation) => animation.cancel());
    }
  }

  sysDark?.addEventListener?.('change', applyPrefs);
  sysReduced?.addEventListener?.('change', applyPrefs);

  // An independent WebView has no parent to relay power changes. Ask only
  // for the host's existing AC signal. Unknown supply always falls back.
  if (window.top === window && !SHIM.mini) {
    let checking=false, timer=0
    const check=async()=>{
      if(checking||document.hidden)return
      checking=true
      let ac=false
      try{const info=await apiGet('/api/reader-power');ac=info?.onAC===true}catch{}
      checking=false
      if(SHIM.onAC!==ac){SHIM.onAC=ac;applyPrefs()}
      clearTimeout(timer);if(!document.hidden)timer=setTimeout(check,15000)
    }
    document.addEventListener('visibilitychange',()=>{clearTimeout(timer);if(!document.hidden)check()})
    window.addEventListener('pageshow',check)
    window.addEventListener('pagehide',()=>clearTimeout(timer))
  }

  // Intercept original Swift WKScriptMessageHandler bridge BEFORE chat.js executes
  // Keep only a short-lived, same-view read. Never persist discussion bodies.
  const recent=new Map(), pendingLoads=new Map(), roomReads=new Map();
  let warmTimer=0,warmRequest=null,revision=0,epoch=0,visibilityGeneration=0,directoryRead=null;
  const fingerprint=g=>JSON.stringify([g.id,g.ts,g.boardStamp,g.eventStamp,g.sources,g.aliases]);
  const privatePane=()=>!paneActive||document.hidden||document.body?.matches('.locked,.protected');
  const allowsRead=issued=>issued===revision&&!privatePane();
  let selectionGeneration=0,noteWrite=null,regroupWrite=null;
  window.hudRoomSelectionChanged=()=>{selectionGeneration++};
  const writeTicket=()=>({visibility:visibilityGeneration,selection:selectionGeneration,room:current?.id||''});
  const allowsWriteReceipt=t=>!privatePane()&&t.visibility===visibilityGeneration&&t.selection===selectionGeneration&&t.room===(current?.id||'');
  // A sync signal or tab suspension invalidates the outstanding response.
  // Only resume the selected entry if its old body is still locked for loading.
  let resumeOpeningTimer;
  function resumeOpening(){
    clearTimeout(resumeOpeningTimer);
    resumeOpeningTimer=setTimeout(()=>{
      if(privatePane()||typeof current==='undefined'||!current?.id||
         !document.querySelector('#body[inert]')||pendingLoads.has(current.id))return;
      window.webkit.messageHandlers.hud.postMessage({op:'load',key:current.id});
    },140);
  }
  window.addEventListener('hud-history-resume',resumeOpening);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)resumeOpening()});
  function advanceReadGeneration(){
    resumeOpening();
    epoch=Math.max(Date.now(),epoch+1);revision++;
    directoryRead=null;pendingLoads.clear();roomReads.clear();warmRequest=null;preload=null;presentedRoom='';
    window.hudReadGenerationDiscarded?.();
    clearTimeout(warmTimer);
    if(page){
      delete page.snapshot.complete;
      // Keep the visible tail and its button, but invalidate both kinds of
      // history jobs. Old completions cannot append or clear the new job.
      page={...page,request:null,loading:false};
      page.top.textContent='载入更早消息';
    }
  }
  function clearRooms(){advanceReadGeneration();recent.clear()}
  function invalidateVisibility(){visibilityGeneration++;clearRooms()}
  function publicReadError(reason){
    const value=String(reason||'');
    const known=['python read timeout','python read busy; retry','HudChatClient disposed',
      '本机房间读取未确认，请刷新重试。','本机房间读取未确认，请点击刷新重试。',
      '本机阅读已暂停，请开启后刷新。','此次读取已失效，请点击刷新重试。',
      '分组已变动，请重新选择任务。','任务已变化，请刷新重试。','找不到这条任务。',
      '找不到这个来源。','任务编号无效。','会话已变动，请刷新列表。',
      '无法读取这份本机记录，请稍后刷新。','无效的任务预览编号','无效的记录编号'];
    return known.includes(value)?value:'读取本地记录失败，请点击刷新重试。';
  }
  function publicNoteError(reason){
    const value=String(reason||'');
    // These are the existing tasknotes/feedback validation messages, never
    // dynamically interpolated exception text.
    const known=['另一窗口已更新，请刷新后再保存。','未能确认共享，请刷新核对。',
      '未保存，请核对内容或刷新后再试。','内容超长或为空','批注格式错误','任务编号无效',
      '疑似含凭据或个人信息，请移除或改用仅自己可见','疑似包含敏感内容，请改用仅自己可见',
      '含路径、链接或隐私信息。请先改写，或改用仅自己可见','请填写 1 到 4000 字的批注',
      '批注目录不安全','批注号无效','批注回执不能是链接','回执过大','回执校验失败',
      '原发言无法唯一定位，请刷新重试','接收成员已变，请重新打开批注','缺少操作编号',
      '编号不符','批注已被移出共享范围，请重新核对','原会话已变，请刷新','共享文件异常',
      '共享文件已更新或被手改，先核对原件','讨论已经更新，保留批注，核对后再发',
      '共享状态变化，请刷新','文件未同步'];
    return known.includes(value)?value:'未保存或未确认，请刷新核对。';
  }
  window.hudStopWarm=()=>clearTimeout(warmTimer);
  let idleReads=0
  window.hudIdleHead=g=>{
    if(idleReads>=2||!g||g.local||privatePane()||g.id===current?.id||recent.has(g.id)||warmRequest||pendingLoads.has(g.id))return
    idleReads++
    window.hudWarmRoom(g)
  }
  window.hudCheckRooms=list=>{
    for(const [k,v] of recent){
      const record=list.find(g=>g.id===k)
      if(!record||fingerprint(record)!==v.stamp)recent.delete(k)
    }
  };
  function rememberRoom(res,at){
    if(at!==revision||privatePane()||res?.error||!res?.task?.id||res.messages?.some(m=>m.privateNote)||res.context?.local?.length)return
    const k=res.task.id;
    const text=JSON.stringify(res.messages?.length>80?{...res,messages:res.messages.slice(-32),tailOnly:true}:res);
    if(text.length>4000000)return;
    recent.delete(k);
    const entry={stamp:fingerprint(res.task),text,until:Date.now()+12000};
    recent.set(k,entry);
    while(recent.size>5)recent.delete(recent.keys().next().value);
    setTimeout(()=>{if(recent.get(k)===entry)recent.delete(k)},12050);
  }
  // Only in-flight reads for this exact room/shape are shared. An error is
  // terminal for this read: never turn a timeout into a second full scan.
  const roomId=k=>/^task:[a-f0-9]{18}$/.test(k);
  const roomMatches=(t,key)=>t?.id===key||(roomId(t?.id||'')&&t.group===true&&Array.isArray(t.units)&&t.units[0]===t.id.slice(5)&&
    (t.units.includes(key.slice(5))||(Array.isArray(t.aliases)&&t.aliases.includes(key.slice(5)))));

  function roomResult(res,key){
    if(res?.error)return {error:publicReadError(res.error)};
    if(!roomMatches(res?.task,key)||!Array.isArray(res.messages))return {error:'本机房间读取未确认，请点击刷新重试。'};
    return res;
  }
  function roomRequest(key,shape,body){
    const slot=shape+':'+key;
    if(privatePane())return Promise.resolve({error:'本机阅读已暂停，请开启后刷新。'});
    if(roomReads.has(slot))return roomReads.get(slot);
    const issued=revision;
    const request=apiPost(body).then(r=>{
      if(!allowsRead(issued)||roomReads.get(slot)!==request)return {error:'此次读取已失效，请点击刷新重试。'};
      return roomResult(r,key);
    },()=>({error:'读取本地记录失败，请点击刷新重试。'}));
    roomReads.set(slot,request);
    request.finally(()=>{if(roomReads.get(slot)===request)roomReads.delete(slot)});
    return request;
  }
  // Both read shapes carry the same view generation to the server. A
  // renewed full read cannot accidentally join a pre-hide Python promise.
  const roomTag=k=>{
    const g=current?.id===k?current:window.hudWorkspace?.lookup(k)
    const stamp=String(g?.boardStamp||'')+'_'+String(g?.eventStamp||g?.ts||0)
    return stamp.replace(/[^a-zA-Z0-9_-]/g,'').slice(-30)+'_'+epoch.toString(36)
  };
  const fullRoom=(key,op='load')=>roomRequest(key,'full',{op,key:'full:'+key+':'+roomTag(key)});
  // Preview and full responses differ, but share one underlying full read.
  const head=k=>{
    const g=current?.id===k?current:window.hudWorkspace?.lookup(k)
    return roomRequest(k,'head',{op:g?'load':'syncDetail',key:'head:'+k+':'+roomTag(k)})}
  window.hudWarmRoom=g=>{
    clearTimeout(warmTimer);
    if(!g?.id||g.local||privatePane()||g.id===current?.id||recent.has(g.id)||pendingLoads.has(g.id))return
    warmTimer=setTimeout(()=>{
      if(privatePane()||warmRequest||pendingLoads.has(g.id)||g.id===current?.id||recent.has(g.id))return
      const at=revision,task=g.id;
      const item=warmRequest={key:task,request:head(task).catch(()=>null)};
      item.request.then(res=>{
        if(warmRequest!==item)return;
        warmRequest=null;
        if(res?.task&&fingerprint(g)===fingerprint(res.task))rememberRoom(res,at)
      });
    },65);
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)invalidateVisibility()});
  document.addEventListener('click',e=>{if(e.target.closest?.('#privacy'))invalidateVisibility();else if(e.target.closest?.('#refresh'))clearRooms()},true);
  window.addEventListener('pagehide',invalidateVisibility);
  // Keep the first paint small. Fetch the complete record for tools that need it.
  let page=null
  window.hudExtend=(key,snapshot)=>{
    if(current?.id!==key||data!==snapshot)return
    const job=page={key,snapshot,request:null}
    const top=document.createElement('button')
    top.className='hud-older'
    top.textContent='载入更早消息'
    top.onclick=()=>window.hudEarlier()
    const sc=document.getElementById('scroll'),y=sc.scrollTop,h=sc.scrollHeight
    document.querySelector('#body')?.prepend(top)
    sc.scrollTop=y+sc.scrollHeight-h
    job.top=top
    if(window.hudNeedTarget)window.hudFullHistory()
  }
  window.hudEarlier=async()=>{
    const job=page
    if(!job||job.loading||job.request||privatePane()||data!==job.snapshot||current?.id!==job.key)return
    if(!job.snapshot.before)return window.hudFullHistory()
    const issued=revision
    const valid=()=>allowsRead(issued)&&page===job&&data===job.snapshot&&current?.id===job.key
    job.loading=true
    job.top.textContent='正在读取历史…'
    try{
      const chunk=await window.hudLocalRoom({action:'earlier',id:job.key,before:job.snapshot.before})
      if(!valid()||job.request)return
      if(chunk.changed){job.loading=false;return window.hudFullHistory()}
      const sc=document.getElementById('scroll'),old=sc.scrollHeight,y=sc.scrollTop
      const part=document.createDocumentFragment()
      const added=chunk.messages
      for(const m of added){m.uiKey=m.event;bubble(part,m)}
      job.top.after(part)
      data.messages.unshift(...added);team.unshift(...added)
      data.before=chunk.before
      if(!data.before){data.tailOnly=false;job.top.remove();page=null}
      sc.scrollTop=y+sc.scrollHeight-old
    }catch{if(valid())job.top.textContent='点此重试';return}
    finally{if(valid())job.loading=false}
    if(valid())job.top.textContent='载入更早消息'
  }
  window.hudFullHistory=()=>{
    const job=page
    if(!job||current?.id!==job.key||data!==job.snapshot||privatePane())return Promise.resolve(false)
    if(job.request)return job.request
    job.top.textContent='正在读取历史…'
    const k=job.key,issued=revision
    const valid=()=>allowsRead(issued)&&page===job&&current?.id===k&&data===job.snapshot
    job.request=(job.snapshot.complete?Promise.resolve(job.snapshot.complete):
      k.startsWith('task:local-')?window.hudLocalRoom({action:'detail',id:k}):roomId(k)?fullRoom(k):apiPost({op:'load',key:k}))
    .then(full=>{
      if(!valid())return false
      if(full?.task?.id!==k||!full.messages)throw Error()
      const sc=document.querySelector('#scroll'),rect=sc.getBoundingClientRect()
      const first=Array.from(sc.querySelectorAll('.msg')).find(el=>el.getBoundingClientRect().bottom>rect.top)
      const key=first?.message?.uiKey,old=first?.getBoundingClientRect().top
      const pinned=sc.scrollHeight-sc.clientHeight-sc.scrollTop<12
      const oldMode=mode
      preferred=mode
      window.hudRestoreTail=true
      page=null
      try{window.receive(k,full,false)}finally{window.hudRestoreTail=false}
      if(mode===oldMode){
        const node=Array.from(sc.querySelectorAll('.msg')).find(el=>el.message?.uiKey===key)
        if(pinned)sc.scrollTop=sc.scrollHeight
        else if(node)sc.scrollTop+=node.getBoundingClientRect().top-old
      }
      return true
    }).catch(()=>false).finally(()=>{if(valid()){job.request=null;job.top.textContent='载入更早消息'}})
    return job.request
  }
  document.addEventListener('scroll',e=>{
    if(page&&e.target.id==='scroll'&&e.target.scrollTop<100&&page.top.isConnected)window.hudEarlier()
  },true)
  document.addEventListener('click',e=>{
    if(!page||typeof data==='undefined'||page.snapshot!==data)return
    const el=e.target.closest?.('#documents,#handover,#taskMenu,#models button,#team,.reply-ref,.draft-filter')
    if(!el)return
    e.preventDefault();e.stopImmediatePropagation()
    const target=el.id,txt=el.textContent,selector=el.matches('#models button')?'#models button':el.matches('.reply-ref')?'.reply-ref':'.draft-filter'
    window.hudFullHistory().then(ok=>{
      if(!ok)return
      const b=target?document.getElementById(target):[...document.querySelectorAll(selector)].find(n=>n.textContent===txt)
      b?.click()
    })
  },true)

  let preload=null, presentedRoom='';
  const freshReads=new Set();
  window.hudFreshRoom=key=>{
    if (privatePane()) return;
    directoryRead=null;
    freshReads.add(key);
  };
  window.hudInitialRoom=()=>!userInteracted && preload?.key;
  function roomRead(op,key){
    if(privatePane())return Promise.resolve({error:'本机阅读已暂停，请开启后刷新。'});
    const issued=revision;
    if(op==='load' && (key==='task:list'||/^task:[a-f0-9]{18}$/.test(key)) && freshReads.delete(key)){
      if(preload?.key===key)preload=null;
      return key==='task:list'?apiPost({op:'syncList',key}):fullRoom(key,'syncDetail');
    }
    if(op==='load' && key===preload?.key){
      const request=preload.request;preload=null;
      return roomId(key)?request.then(res=>roomResult(res,key),()=>roomResult(null,key)):request.then(res=>!allowsRead(issued)?{error:'此次读取已失效，请点击刷新重试。'}:res&&!res.error?res:apiPost({op,key}));
    }
    if(op==='load'&&/^task:[a-f0-9]{18}$/.test(key)&&!privatePane()&&!window.hudSkipTail?.()){
      const entry=recent.get(key);
      if(entry&&entry.until>Date.now()&&current?.id===key&&fingerprint(current)===entry.stamp){
        return Promise.resolve(JSON.parse(entry.text))
      }
      if(warmRequest?.key===key){
        const read=warmRequest.request;warmRequest=null;
        return read.then(d=>roomResult(d,key),()=>roomResult(null,key));
      }
    }
    if(op==='load'&&/^task:[a-f0-9]{18}$/.test(key)&&!privatePane()&&!window.hudSkipTail?.())return head(key)
    if((op==='load'||op==='syncDetail')&&roomId(key))return fullRoom(key,op);
    return apiPost({op,key});
  }
  window.webkit = {
    messageHandlers: {
      hud: {
        postMessage(req) {
          if (!req || typeof req !== 'object') return;
          const op = req.op;
          const key = req.key == null ? '' : String(req.key);

          if(op==='regroup'){
            if(regroupWrite)return;
            if(privatePane()){window.hudRegroupDone?.(key,{},true);return;}
            clearRooms();
            const ticket=regroupWrite=writeTicket();
            const finish=result=>{
              if(regroupWrite!==ticket)return;
              regroupWrite=null;
              const stale=!allowsWriteReceipt(ticket);
              if(stale){window.hudRegroupDone?.(key,{},true);return;}
              const data=result?.error?{error:publicReadError(result.error)}:result||{error:'读取本地记录失败，请点击刷新重试。'};
              if(typeof window.hudRegroupDone==='function')window.hudRegroupDone(key,data,false);
              else window.receive?.(key,data,false);
            };
            apiPost({op,key}).then(finish,()=>finish({error:'读取本地记录失败，请点击刷新重试。'}));
            return;
          }
          if (op === 'load' || op === 'syncList' || op === 'syncDetail') {
            if(privatePane())return;
            if(op==='load'&&key.startsWith('task:')&&key!=='task:list'&&page?.key!==key)page=null;
            if(op==='load' && pendingLoads.has(key))return;
            const ticket={issued:revision};
            if(op==='load')pendingLoads.set(key,ticket);
            if(op==='load'&&key==='list'&&!directoryRead&&!privatePane()){
              const early=directoryRead={request:roomRead('load','task:list').catch(()=>null)}
              setTimeout(()=>{if(directoryRead===early)directoryRead=null},2600)
            }
            const issued=ticket.issued;
            const early=op==='load'&&key==='task:list'&&directoryRead;
            if(early)directoryRead=null;
            const request=early?early.request.then(d=>!allowsRead(issued)?{error:'此次读取已失效，请点击刷新重试。'}:d?.tasks?d:roomRead(op,key)):roomRead(op,key)
            request
              .finally(()=>{if(op==='load'&&pendingLoads.get(key)===ticket)pendingLoads.delete(key)})
              .then((data) => {
                if(!allowsRead(issued))return;
                if(data?.error)data={error:publicReadError(data.error)};
                if (roomId(key) && data?.error && typeof window.receive === 'function') {
                  // The normal group error handler retains only the same room's
                  // visible last successful data and marks it stale.
                  window.receive(key,data,false);
                } else if (op === 'syncList' && typeof window.liveList === 'function') {
                  window.liveList(data);
                } else if (op === 'syncDetail' && typeof window.liveDetail === 'function') {
                  window.liveDetail(key, data);
                } else if (typeof window.receive === 'function') {
                  if(key===data?.task?.id&&!data?.task?.local)rememberRoom(data,issued);
                  if(key===data?.task?.id&&op==='load'&&current?.id===key){
                    page=null;
                    if(!data.tailOnly&&!window.hudNeedTarget&&data.messages?.length>100&&current?.id===key&&!window.hudRestoreTail&&!window.hudSkipTail?.()){
                      const complete=data;
                      data={...complete,messages:complete.messages.slice(-32),tailOnly:true};
                      Object.defineProperty(data,'complete',{value:complete,configurable:true});
                    }
                  }
                  window.receive(key, data, false);
                  if(data?.tailOnly)window.hudExtend?.(roomMatches(data.task,key)?data.task.id:key,data);
                  if(key==='list' && data?.rows)preload?.present?.();
                }
              })
              .catch(() => {
                if (!allowsRead(issued))return;
                if (typeof window.receive === 'function') {
                  window.receive(key, { error: '读取本地记录失败，请点击刷新重试。' }, false);
                }
              });
            return;
          }

          if (op === 'taskNote') {
            if(noteWrite)return;
            let taskId = '';
            try { taskId = JSON.parse(key).task || ''; } catch {}
            if(privatePane()){window.taskNoteDone?.(taskId,{ok:false},true);return;}
            clearRooms();
            const ticket=noteWrite=writeTicket();
            const finish=result=>{
              if(noteWrite!==ticket)return;
              noteWrite=null;
              const stale=!allowsWriteReceipt(ticket);
              const data=stale?{ok:false}:result?.error?{ok:false,error:publicNoteError(result.error)}:result||{ok:false,error:'未保存或未确认，请刷新核对。'};
              window.taskNoteDone?.(taskId,data,stale);
            };
            apiPost({ op:'taskNote',key }).then(finish,()=>finish({ok:false,error:'保存失败'}));
            return;
          }

          if (op === 'readPacket') {
            if(privatePane())return;
            const issued=revision;
            apiPost({ op: 'readPacket', key })
              .then((res) => {
                if (allowsRead(issued)&&typeof window.packetResult === 'function') {
                  window.packetResult(key, res && res.ok ? res.content : '');
                }
              })
              .catch(() => {
                if (allowsRead(issued)&&typeof window.packetResult === 'function') window.packetResult(key, '');
              });
            return;
          }

          if (op === 'copy') {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(key).catch(() => {});
            } else {
              window.parent?.postMessage({ type: 'hudchat-copy', text: key }, '*');
            }
            return;
          }

          if (op === 'open' || op === 'reveal') {
            apiPost({ op, key }).catch(() => {});
            return;
          }

          if (op === 'mini') {
            fetch('/api/reader',{method:'POST',headers:{Authorization:'Bearer '+TOKEN}}).catch(()=>{});
            return;
          }
          if (op === 'rail') {
            const [start, end] = key.split(',').map(Number);
            if (document.body.dataset.power !== 'ac' || !Number.isFinite(start) || !Number.isFinite(end)) return;
            railAnimation?.cancel();
            const rail = document.createElement('div');
            rail.className = 'hc-scroll-rail';
            rail.style.top = `${end}px`;
            rail.setAttribute('aria-hidden', 'true');
            document.body.append(rail);
            const animation = rail.animate(
              [{ transform: `translateY(${start - end}px)` }, { transform: 'none', opacity: 0 }],
              { duration: 250, easing: 'ease-out' }
            );
            railAnimation = animation;
            const clearRail = () => {
              rail.remove();
              if (railAnimation === animation) railAnimation = null;
            };
            animation.finished.then(clearRail, clearRail);
            return;
          }
          if(op==='font'){
            const size=Math.max(11,Math.min(25,Number(key)||15.5));
            localStorage.setItem('hud-text',String(size));window.setDesktopText?.(size);
            return;
          }

          if (op === 'paperDark') {
            window.parent?.postMessage({ type: 'hudchat-theme', dark: key === 'true' }, '*');
            return;
          }

          if (op === 'motion') {
            if(parent===window){SHIM.motion=key==='on'?'on':'off';try{localStorage.setItem('folio-motion',SHIM.motion)}catch{}applyPrefs();return}
            window.parent?.postMessage({ type: 'hudchat-motion', motion: key === 'on' ? 'on' : 'off' }, '*');
            return;
          }
        },
      },
    },
  };

  // Render deduplicated Alma live shared context card inside handover popover
  let activeCtxKey = '';
  function injectSharedContextCard(briefEl) {
    if (!briefEl || briefEl.dataset.almaDedupDone === '1') return;
    briefEl.dataset.almaDedupDone = '1';

    let taskId = '';
    try {
      if (typeof current !== 'undefined' && current && String(current.id || '').startsWith('task:')) {
        taskId = String(current.id);
      }
    } catch {}
    if (!taskId) {
      const m = briefEl.textContent.match(/task:[0-9a-f]{18}/);
      if (m) taskId = m[0];
    }

    // Hide duplicate legacy static 7-field summary & redundant local reference cards
    // while keeping seat grid, first answers, handover packet files, and dispatch history!
    const legacySelectors = [
      '.excerpt.goal', '.excerpt.keep', '.excerpt.facts', '.excerpt.open',
      '.excerpt.next', '.excerpt.decision', '.excerpt.note',
    ];
    briefEl.querySelectorAll(legacySelectors.join(',')).forEach((el) => el.classList.add('alma-dedup-hidden'));
    const heads = [...briefEl.querySelectorAll('.brief-head')];
    const sharedHead = heads.find((h) => h.textContent && h.textContent.includes('共享上下文'));
    if (sharedHead) {
      const copyBtn = sharedHead.querySelector('button');
      if (copyBtn) copyBtn.classList.add('alma-dedup-hidden');
      const hint = sharedHead.nextElementSibling;
      if (hint && hint.classList.contains('hint')) hint.classList.add('alma-dedup-hidden');
    }

    const card = document.createElement('section');
    card.className = 'alma-shared-ctx-card';
    card.innerHTML = `
      <div class="asc-head">
        <div class="asc-title-wrap">
          <b>Alma 实时共享上下文</b>
          <span class="asc-badge">已去重</span>
        </div>
        <button type="button" class="asc-refresh">刷新</button>
      </div>
      <p class="asc-note">正在读取 Alma 原生长期记忆与活跃会话上下文…</p>
    `;

    const anchor = briefEl.querySelector('.packet-list') || sharedHead?.nextElementSibling || briefEl.firstChild;
    if (sharedHead) {
      sharedHead.after(card);
    } else if (anchor) {
      briefEl.insertBefore(card, anchor);
    } else {
      briefEl.prepend(card);
    }

    const load = () => {
      const reqKey = `${taskId}:${Date.now()}`;
      activeCtxKey = reqKey;
      const btn = card.querySelector('.asc-refresh');
      if (btn) btn.textContent = '同步中…';
      apiGet('/api/shared-context' + (taskId ? '?taskId=' + encodeURIComponent(taskId) : ''))
        .then((ctx) => {
          if (activeCtxKey !== reqKey || !card.isConnected) return;
          const ts = new Date(ctx.generatedAt || Date.now()).toTimeString().slice(0, 8);
          const mems = Array.isArray(ctx.memoryHighlights) ? ctx.memoryHighlights : [];
          const threads = Array.isArray(ctx.activeThreads) ? ctx.activeThreads : [];
          const arts = Array.isArray(ctx.taskArtifacts) ? ctx.taskArtifacts : [];
          card.innerHTML = `
            <div class="asc-head">
              <div class="asc-title-wrap">
                <b>Alma 实时共享上下文</b>
                <span class="asc-badge">已自动去重</span>
              </div>
              <button type="button" class="asc-refresh">刷新 · ${escHtml(ts)}</button>
            </div>
            <p class="asc-note">${escHtml(ctx.note || '已合并 Alma 原生全文共享上下文，移除旧版重复静态摘要。')}</p>
            ${mems.length ? `
              <div class="asc-section-label">Alma 长期记忆要点</div>
              <div class="asc-list">
                ${mems.map((m) => `<div class="asc-item"><b>${escHtml(m.section)}</b>${escHtml(m.text)}</div>`).join('')}
              </div>` : ''}
            ${threads.length ? `
              <div class="asc-section-label">近期活跃 Alma 会话</div>
              <div class="asc-list">
                ${threads.slice(0, 4).map((t) => `<div class="asc-thread-row">
                  <span class="asc-thread-title">${escHtml(t.title)}</span>
                  <span class="asc-thread-tag${t.isGenerating ? ' asc-live-tag' : ''}">${t.isGenerating ? '● 生成中' : escHtml(t.model ? t.model.split(':').pop().slice(0, 14) : '已就绪')}</span>
                </div>`).join('')}
              </div>` : ''}
            ${arts.length ? `
              <div class="asc-section-label">任务交付文件（${arts.length}）</div>
              <div class="asc-list">
                ${arts.slice(0, 4).map((a) => `<div class="asc-thread-row">
                  <span class="asc-thread-title">${escHtml(a.name)}</span>
                  <span class="asc-thread-tag">${Math.max(1, Math.round((a.sizeBytes || 0) / 1024))} KB</span>
                </div>`).join('')}
              </div>` : ''}
          `;
          card.querySelector('.asc-refresh')?.addEventListener('click', load);
        })
        .catch(() => {
          if (btn) btn.textContent = '重试';
          const note = card.querySelector('.asc-note');
          if (note) note.textContent = '暂时无法读取 Alma 实时共享上下文，请稍后重试。';
        });
    };

    card.querySelector('.asc-refresh')?.addEventListener('click', load);
    load();
  }

  // Silent real-time refresh helper for active group chat or session
  let paneActive=true;
  let pendingRefresh=false,refreshTimer=0,inRefresh=false;
  let refreshRoom='', refreshList=false;
  // Delta IDs are hints, not authority to open a room. Only refresh a room
  // already selected by this reader and never move it to another room.
  function queueRefresh(force=false, ids=[]){
    const room=typeof current!=='undefined'&&current?.group?current:null;
    if(force||ids.length)refreshList=true;
    if(room&&(force||ids.some(id=>id===room.id||room.aliases?.includes(id.slice(5))||room.units?.includes(id.slice(5)))))
      refreshRoom=room.id;
    if(refreshRoom && refreshTimer && !refreshUrgent) {
      clearTimeout(refreshTimer);refreshTimer=0;
    }
    silentRefreshCurrent();
  }
  let refreshUrgent=false,lastUrgent=0;
  function silentRefreshCurrent(delayed=false){
    pendingRefresh=true;
    if(refreshTimer || inRefresh || document.hidden || !paneActive)return;
    refreshUrgent=!!refreshRoom && !delayed;
    const wait=refreshUrgent ? Math.max(32,160-(Date.now()-lastUrgent)) : 270;
    refreshTimer=setTimeout(async()=>{
      if(refreshUrgent)lastUrgent=Date.now();
      refreshTimer=0;refreshUrgent=false;
      if(document.hidden || !paneActive)return;
      if(String(getSelection() || '').trim() || document.querySelector('#searchbar:not([hidden]),.group-pop:not([hidden])') ||
         document.body.matches('.locked,.protected')){silentRefreshCurrent(true);return;}
      inRefresh=true;pendingRefresh=false;
      try{
        const issued=revision;
        const id=typeof current!=='undefined' && current?.id;
        const list=refreshList, detail=refreshRoom===id;
        refreshRoom='';refreshList=false;
        if(typeof window.hudSignal==='function')window.hudSignal({list, detail});
        if(id && !id.startsWith('task:')){
          const detail=await apiPost({op:'syncDetail',key:id});
          if(allowsRead(issued) && detail && !detail.error && current?.id===id && !String(getSelection()||'').trim())window.liveDetail?.(id,detail);
        }else if(!id && !document.body.classList.contains('task-mode')){
          const list=await apiPost({op:'syncList',key:'list'});
          if(allowsRead(issued) && list?.rows)window.liveList?.(list);
        }
      }catch{}finally{
        inRefresh=false;if(pendingRefresh)silentRefreshCurrent();
      }
    },wait);
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden && paneActive)queueRefresh(true)});

  // Patch extended vendor labels, brands & icons after chat.js/studio.js load
  document.addEventListener('DOMContentLoaded', () => {
    try {
      if (typeof names === 'object' && names) {
        names.alma = 'Alma';
        names.deepseek = 'DeepSeek';
        names.gemini = 'Gemini 桌面';
        names.claude = 'Claude 桌面';
        names.coordinator = '协调员';
      }
    } catch {}

    try {
      const origBrand = typeof window.brand === 'function' ? window.brand : null;
      if (origBrand) {
        window.brand = function (m, s) {
          const mm = String(m || '').toLowerCase();
          const ss = String(s || '').toLowerCase();
          if (mm.includes('deepseek') || ss === 'deepseek') return 'dsh-flash';
          if (mm.includes('5.6') || mm.includes('5-6')) return 'sonnet56';
          if (ss === 'alma' || (mm.includes('alma') && !mm.includes('gemini') && !mm.includes('claude'))) return 'alma';
          if (ss === 'gemini' || mm.includes('gemini desktop')) return 'gemini';
          if (ss === 'claude' || mm.includes('claude desktop')) return 'claude';
          return origBrand(m, s);
        };
      }
    } catch {}

    const fixImg = (img) => {
      if (!img || img.dataset.tokFixed) return;
      const src = img.getAttribute('src') || '';
      if (src.startsWith('icons/') && !src.includes('token=')) {
        img.dataset.tokFixed = '1';
        img.setAttribute('src', '/hudchat/' + src + '?token=' + tokQ);
      }
    };
    const obs = new MutationObserver((muts) => {
      for (const mut of muts) {
        for (const node of mut.addedNodes) {
          if (node.nodeType !== 1) continue;
          if (node.tagName === 'IMG') fixImg(node);
          node.querySelectorAll?.('img').forEach(fixImg);
          if (node.matches?.('.group-lines.brief')) injectSharedContextCard(node);
          node.querySelectorAll?.('.group-lines.brief').forEach(injectSharedContextCard);
        }
      }

    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
    document.querySelectorAll('img').forEach(fixImg);
    document.querySelectorAll('.group-lines.brief').forEach(injectSharedContextCard);


    // Hide archived option visually so default view stays clutter-free
    const scopeSel = document.getElementById('scope');
    if (scopeSel) {
      Array.from(scopeSel.options).forEach((o) => {
        if (o.value === 'archive') o.textContent = '已归档（隐藏）';
      });
    }

    // Add vendor options to #vendor select dynamically (zero changes to original index.html!)
    const sel = document.getElementById('vendor');
    if (sel) {
      for (const [val, label] of [['Alma', 'Alma'], ['DeepSeek', 'DeepSeek'], ['Gemini', 'Gemini 桌面'], ['Claude', 'Claude 桌面']]) {
        if (!Array.from(sel.options).some((o) => o.value === val || o.text === label)) {
          const opt = document.createElement('option');
          opt.value = val;
          opt.textContent = label;
          sel.appendChild(opt);
        }
      }
    }

    // Add compact "思维流" jump pill in header
    const header = document.querySelector('main > header');
    if (header && !document.getElementById('hudFlowJump')) {
      const btn = document.createElement('button');
      btn.id = 'hudFlowJump';
      btn.type = 'button';
      btn.textContent = '思维流';
      btn.title = '在协同思维流中打开当前会话或任务群';
      btn.addEventListener('click', () => {
        try {
          if(typeof current!=='undefined'&&current?.local&&window.hudWorkspace?.openFlow())return
          const curId = typeof current !== 'undefined' && current ? current.id : '';
          window.parent?.postMessage({ type: 'hudchat-open-flow', id: curId }, '*');
        } catch {
          window.parent?.postMessage({ type: 'hudchat-open-flow', id: '' }, '*');
        }
      });
      header.appendChild(btn);
    }

    const sidebar = document.querySelector('aside');
    const main = document.querySelector('main');
    const toggle = document.getElementById('collapse');
    const narrow = window.matchMedia('(max-width: 520px)');
    if (sidebar && main && toggle) {
      const scrim = document.createElement('div');
      scrim.className = 'hc-scrim';
      scrim.setAttribute('aria-hidden', 'true');
      document.body.appendChild(scrim);
      const closeButton = document.createElement('button');
      closeButton.type = 'button';
      closeButton.className = 'hc-drawer-close';
      closeButton.setAttribute('aria-label', '收起会话列表');
      closeButton.textContent = '✕';
      sidebar.appendChild(closeButton);

      // Only choose an initial state. Resizing changes the presentation of the same state.
      if (narrow.matches) document.body.classList.add('noside');
      sidebar.id ||= 'hc-sidebar';
      toggle.setAttribute('aria-controls', sidebar.id);
      const syncSidebar = () => {
        const open = !document.body.classList.contains('noside');
        const drawerOpen = open && narrow.matches && !document.body.classList.contains('protected');
        const focusInMain = main.contains(document.activeElement);
        const focusOnClose = document.activeElement === closeButton;
        toggle.setAttribute('aria-expanded', String(open));
        main.toggleAttribute('inert', drawerOpen);
        if (drawerOpen && focusInMain) closeButton.focus({ preventScroll: true });
        if (open && !drawerOpen && focusOnClose) toggle.focus({ preventScroll: true });
      };
      const closeDrawer = () => {
        document.body.classList.add('noside');
        syncSidebar();
        toggle.focus({ preventScroll: true });
      };

      scrim.addEventListener('click', closeDrawer);
      closeButton.addEventListener('click', closeDrawer);
      document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || !main.hasAttribute('inert')) return;
        event.preventDefault();
        event.stopPropagation();
        closeDrawer();
      }, true);
      narrow.addEventListener?.('change', syncSidebar);
      new MutationObserver(syncSidebar).observe(document.body, { attributes: true, attributeFilter: ['class'] });
      syncSidebar();
    }

    applyPrefs();

  });

  let userInteracted=false;
  window.hudExplicitChoice=()=>{userInteracted=true;preload=null;presentedRoom=''}
  document.addEventListener('pointerdown',()=>{userInteracted=true;preload=null;},true);
  document.addEventListener('keydown',()=>{userInteracted=true;preload=null;},true);
  // Listen to parent workbench commands (theme sync, live update signal, vendor filter, open group, locate)
  window.addEventListener('message', (ev) => {
    const msg = ev.data;
    if (!msg || typeof msg !== 'object') return;
    if(ev.source!==window.parent)return;
    if(msg.type==='hud-visible'){
      const resumed=!paneActive && msg.active;
      const suspended=paneActive&&!msg.active;
      paneActive=!!msg.active;
      if(suspended)invalidateVisibility();
      window.hudHistoryPaused=!paneActive;
      window.dispatchEvent(new Event('hud-pane-visibility'));
      if(paneActive)window.dispatchEvent(new Event('hud-history-resume'));
      if(resumed)queueRefresh(true);
      else if(paneActive && pendingRefresh)silentRefreshCurrent();
      return;
    }
    if(msg.type==='hud-reply'){window.focusReply?.(msg.id,msg.at);return}
    if (msg.type === 'hud-prefs') {
      for (const key of ['palette', 'theme', 'motion', 'onAC']) {
        if (msg[key] !== undefined) SHIM[key] = msg[key];
      }
      applyPrefs();
    } else if (msg.type === 'hud-signal' || msg.type === 'hud-force-refresh') {
      if(ev.origin!==location.origin && ev.origin!=='null')return;
      if(msg.type==='hud-force-refresh'||!msg.changedTaskIds?.length)clearRooms();
      else {advanceReadGeneration();for(const k of msg.changedTaskIds)recent.delete(k)}
      queueRefresh(msg.type==='hud-force-refresh',Array.isArray(msg.changedTaskIds)?msg.changedTaskIds.filter(x=>typeof x==='string'&&/^task:[a-f0-9]{18}$/.test(x)):[]);
    } else if (msg.type === 'hud-filter-vendor') {
      const targetVendor = String(msg.vendor || '');
      const allBtn = document.getElementById('allSessions');
      allBtn?.click();
      setTimeout(() => {
        const sel = document.getElementById('vendor');
        if (sel) {
          sel.value = targetVendor;
          sel.dispatchEvent(new Event('change', { bubbles: true }));
        }
        const firstRow = document.querySelector('#threads .row');
        if (firstRow && !msg.keepSelection) firstRow.click();
      }, 120);
    } else if (msg.type === 'hud-open-group') {
      if(privatePane()||(msg.automatic && userInteracted))return;
      const issued=revision;
      const tid=String(msg.taskId||'');
      if(!/^task:[a-f0-9]{18}$/.test(tid))return;
      if(msg.automatic && typeof current!=='undefined' && current?.id===tid)return;
      // Overlap the authorized host room read with the index, but only display
      // through the normal list selection. Drop stale reads on user navigation.
      if(msg.automatic && !pendingLoads.has(tid) && !document.querySelector('#threads .room')){
        const entry=preload={key:tid,request:head(tid).catch(()=>null)};
        if(ev.origin===location.origin && typeof msg.hostSource==='string' && msg.hostSource.startsWith('alma:')){
          entry.present=()=>entry.request.then(result=>{
            if(result?.task?.id===tid && preload===entry && allowsRead(issued) && !userInteracted)
              if(window.hudPresentBoundRoom?.(result.task,msg.hostSource))presentedRoom=tid;
          });
          entry.present();
        }
        setTimeout(()=>{if(preload===entry)preload=null},4000);
      }
      if(!document.body.classList.contains('task-mode'))document.getElementById('teams')?.click();
      let count=0;
      const locate=()=>{
        if(!allowsRead(issued))return;
        if(msg.automatic && (userInteracted||presentedRoom===tid))return;
        const row=document.querySelector('#threads .row[data-id="'+CSS.escape(tid)+'"],#threads .row[data-aliases~="'+CSS.escape(tid)+'"]');
        if(row){
          if(!msg.automatic || typeof current==='undefined' || current?.id!==tid)row.click();
          return;
        }
        if(++count<45)setTimeout(locate,100);
      };
      locate();
    } else if (msg.type === 'hud-locate') {
      if(msg.taskId&&window.hudWorkspace&&ev.origin===location.origin){
        window.hudWorkspace.routeTo(msg.taskId,msg.eventId,msg.sessionId)
        if(typeof msg.boardRound==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(msg.boardRound)){
          let tries=0;const roomId=msg.taskId,roundID=msg.boardRound
          const locate=()=>{
            if(document.hidden||document.body.matches('.locked,.protected')||document.querySelector('dialog[open]'))return
            if(typeof current!=='undefined'&&current?.id===roomId&&current.group){window.openRound?.(current,0,roundID);return}
            if(++tries<24)setTimeout(locate,100)
          };setTimeout(locate,120)
        }
        return
      }
      if (msg.taskId && typeof window.taskNoteDone !== 'undefined') {
        const teamsBtn = document.getElementById('teams');
        teamsBtn?.click();
        setTimeout(() => {
          const byTask = document.getElementById('byTask');
          byTask?.click();
          setTimeout(() => {
            const row = document.querySelector(`.row[data-id="${CSS.escape(msg.taskId)}"]`);
            row?.click();
            if (msg.eventId) {
              setTimeout(() => {
                window.roomTools?.locate?.(msg.eventId);
              }, 350);
            }
          }, 260);
        }, 120);
      } else if (msg.sessionId) {
        const allBtn = document.getElementById('allSessions');
        allBtn?.click();
        setTimeout(() => {
          const row = document.querySelector(`.row[data-id="${CSS.escape(msg.sessionId)}"]`);
          row?.click();
        }, 200);
      }
    }
  });

  // Notify parent workbench whenever user clicks a thread or task row inside HUDChat
  document.addEventListener('click', (ev) => {
    const row = ev.target && ev.target.closest ? ev.target.closest('#threads .row[data-id]') : null;
    if (!row) return;
    const id = row.dataset.id || '';
    if (!id) return;
    window.parent?.postMessage({ type: 'hudchat-active-task', id, isTask: id.startsWith('task:') }, '*');
  }, true);
})();

;(()=>{
 const sync=()=>{if(document.body)document.body.dataset.motionVisible=!document.hidden&&!window.hudHistoryPaused?'yes':'no'};
 window.addEventListener('hud-pane-visibility',sync);
 document.addEventListener('visibilitychange',sync);document.addEventListener('DOMContentLoaded',sync);sync();
})();
/* ALMA-STUDIO-2:BEGIN */
/* Alma Studio 2.0 · local HUD reader add-on. Only projects existing, visible
   rows. It never loads message text, saves chat data or uses a network API. */
(()=>{
 'use strict'
 if(window.__almaStudioInstalled2)return
 window.__almaStudioInstalled2=true
 const safe=()=>!window.roomTools?.privateView?.()&&!document.hidden&&!document.querySelector('body.locked,body.protected,body.mini,.privacy-shield:not([hidden])')
 const $=q=>document.querySelector(q)
 const make=(type,text,cls)=>{let n=document.createElement(type);if(text)n.textContent=text;if(cls)n.className=cls;return n}
 function init(){
  if(!$('#threads')||!$('#collapse')||document.body.classList.contains('mini'))return
  const btn=make('button','四视图','st2-trigger');btn.title='浏览当前已显示的会话或任务群'
  $('#collapse').after(btn);if(hudViewKey)btn.style.setProperty('display','none','important')
  const veil=make('dialog',null,'st2-panel')
  const header=make('div',null,'st2-top'),filter=make('input'),list=make('div',null,'st2-cards')
  filter.type='search';filter.placeholder='筛选当前可见记录';filter.setAttribute('aria-label','筛选当前可见记录')
  let starField=null,starExpiry=0
  const atlasDates=new Intl.DateTimeFormat('zh-CN'),atlasDate=ts=>Number.isFinite(+new Date(ts))?atlasDates.format(new Date(ts)):'日期未提供'
  let sort=0,records=[],cards=new Map(),q='',raf=0
  let month=0,fan=false,part=0
  const aux=make('div',null,'st2-aux')
  const modes=['星图','网格','日历','索引'].map((x,i)=>{let b=make('button',x);b.dataset.sfx=['orbit','grid','date','list'][i];b.onclick=()=>changeMode(i);header.append(b);return b})
  const float=make('button','抽出')
  header.append(float)
  const independent=make('button','独立窗口')
  header.insertBefore(independent,header.lastChild)
  const solo=new URLSearchParams(location.search).has('indexWindow')
  independent.onclick=async()=>{
    try{const r=await fetch('/api/studio-window',{method:'POST',headers:{Authorization:'Bearer '+window.__HUDCHAT_SHIM__.token,'Content-Type':'application/json'},body:'{}'})
    if(!r.ok)throw Error();veil.close()}catch{independent.textContent='重试打开'}
  }
  if(solo){
   const ready=new MutationObserver(()=>{
    if(!safe()||!$('#threads button.row.room'))return
    ready.disconnect();sort=3;btn.click()
   })
   ready.observe($('#threads'),{subtree:true,childList:true})
   setTimeout(()=>{if(safe())$('#teams')?.click()},500)
  }
  const rail=make('div','群聊索引  ·  拖动移动','st2-grip')
  let floating=false
  const position=(x,y)=>{
    veil.style.left=Math.max(0,Math.min(x,innerWidth-veil.offsetWidth))+'px'
    veil.style.top=Math.max(0,Math.min(y,innerHeight-veil.offsetHeight))+'px'
  }
  float.onclick=()=>{
    floating=!floating
    veil.classList.toggle('st2-float',floating)
    if(floating)position(innerWidth-400,40)
    else {veil.style.left='';veil.style.top=''}
    float.textContent=floating?'放回':'抽出'
  }
  rail.onpointerdown=e=>{
    if(!floating)return
    const dx=e.clientX-veil.offsetLeft,dy=e.clientY-veil.offsetTop
    rail.setPointerCapture(e.pointerId)
    rail.onpointermove=ev=>position(ev.clientX-dx,ev.clientY-dy)
    rail.onlostpointercapture=()=>rail.onpointermove=null
  }
  window.addEventListener('resize',()=>{if(floating)position(veil.offsetLeft,veil.offsetTop)})
  const close=make('button','关闭','atDismiss');close.title='关闭四视图';close.setAttribute('aria-label','关闭四视图');close.onclick=()=>veil.close();header.append(close)
  const count=make('div',null,'st2-count')
  veil.append(rail,header,filter,count,aux,list);document.body.append(veil)
  const captionBar=make('div',null,'full-label')
  captionBar.hidden=true
  veil.append(captionBar)
  const captionHint=()=>{captionBar.hidden=sort===1||sort===3;captionBar.textContent=captionBar.hidden?'':'悬停或用 Tab 选中卡片，查看完整标题'}
  const titleFor=e=>{
    const card=e.target.closest('button.st2-item')
    if(!card||captionBar.hidden||!veil.open||!safe())return
    captionBar.textContent=card.title
    captionBar.scrollTop=0
  }
  list.addEventListener('pointerover',titleFor)
  list.addEventListener('focusin',titleFor)
  veil.addEventListener('close',()=>{if(!veil.dataset.parked)captionBar.textContent=''})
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

  let ticket=0
  const notify=()=>{if(window.parent!==window)window.parent.postMessage({type:'qh-views-state',mode:sort,open:veil.open,seq:ticket},hudViewKey?'*':location.origin)}
  const localDial=hudDial(btn,i=>openViews(i),()=>document.body.dataset.power==='ac')
  let previous=0
  function reflect(){
   localDial(sort,veil.open,sort!==previous)
   for(const [i,b] of modes.entries()){
    const symbol=b.querySelector('.qh-symbol')
    if(!symbol||i!==sort||previous===sort||document.body.dataset.power!=='ac'||matchMedia('(prefers-reduced-motion: reduce)').matches)continue
    const d=sort>previous?1:-1
    symbol.getAnimations().forEach(a=>a.cancel())
    symbol.animate([{transform:'rotate('+(-90*d)+'deg) scale(.8)'},{transform:'rotate('+(12*d)+'deg) scale(1.08)',offset:.62},{transform:'rotate('+(-4*d)+'deg)',offset:.82},{transform:'none'}],{duration:380,easing:'ease-out'})
   }
   previous=sort;notify()
  }
  const paths=['M4 13L9 5L16 10L13 17L4 13 M9 5L13 17','M3 3H9V9H3ZM13 3H19V9H13ZM3 13H9V19H3ZM13 13H19V19H13Z','M3 5H19V19H3ZM7 3V7M15 3V7M3 10H19M7 14H9M13 14H15','M8 5H19M8 11H19M8 17H19M3 5H4M3 11H4M3 17H4']
  const pod=make('div',null,'qh-pod')
  const thumb=make('span',null,'qh-thumb');pod.append(thumb)
  header.prepend(pod)
  modes.forEach((b,i)=>{
   b.classList.add('qh-choice')
   b.insertAdjacentHTML('afterbegin','<svg class="qh-symbol" aria-hidden="true" viewBox="0 0 22 22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[i]+'"/></svg>')
   pod.append(b)
  })
  function openViews(i){
   if(!safe()||document.querySelector('dialog[open]:not(.st2-panel),.st2-read[open]')){notify();return}
   if(veil.open&&i===null){veil.close();return}
   if(!veil.open){
    if(i!==null&&!veil.dataset.parked)sort=i
    btn.click()
   }
   if(veil.open&&i!==null&&i!==sort)modes[i].click()
   reflect()
  }
  window.addEventListener('message',e=>{
    if(e.source!==parent||parent===window||e.data?.type!=='qh-open-views'||(hudViewKey?e.data.frameKey!==hudViewKey:e.origin!==location.origin))return
    const {target,seq}=e.data
    if(!Number.isInteger(seq)||seq<=ticket||!(target===null||Number.isInteger(target)&&target>=0&&target<4))return
    ticket=seq;openViews(target)
  })
  veil.addEventListener('close',notify)
  if(parent!==window)parent.postMessage({type:'qh-ready'},hudViewKey?'*':location.origin)

  // The four views share the original record buttons and never copy a conversation body.
  veil.classList.add('atlas');veil.setAttribute('aria-label','四视图')
  list.tabIndex=-1
  const ease='cubic-bezier(.17,.8,.23,1)',reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const canMove=()=>{try{return safe()&&!document.body.classList.contains('atelierStill')&&document.body.dataset.power==='ac'&&!reduce.matches&&hudPrefRead('studio-v2-live')!=='off'}catch{return false}}
  const movingSet=new Set()
  function motion(n,k,t=320,delay=0){
   if(!n||!canMove())return null
   const a=n.animate(k,{duration:t,delay,fill:'backwards',easing:ease})
   movingSet.add(a);a.oncancel=a.onfinish=()=>movingSet.delete(a);return a
  }
  function stopMoves(){for(const a of movingSet)a.cancel();movingSet.clear()}
  const control=(label,cls,fn)=>{const c=make('button',label,cls);c.type='button';c.onclick=fn;return c}
  const sessionKeys=new WeakMap(),positions=[0,0,0,0]
  let activeKey='',folded=false,compact=false,laid=false,deckPick=-1,seenMode=-1,hadSide=false
  let cancelPointer=null,releaseSheet=null,releaseDial=null,drawer=null,animatingSheet=null,dragSheet=null,drawerState=0
  const zoom=()=>veil.currentCSSZoom||1
  const clamp=(x,l,h)=>Math.max(l,Math.min(x,h))
  const tint=r=>{let h=0;for(const c of String(r.id))h=(h*31+c.charCodeAt(0))>>>0;return ['#edc994','#9ad7c9','#bcccf8','#f1aca3','#c9c2ea','#d0d69b'][h%6]}
  function mark(b){
   const k=sessionKeys.get(b);if(!k)return
   cards.get(activeKey)?.classList.remove('aActive');activeKey=k;b.classList.add('aActive');if(b.classList.contains('sObject')){const hint=list.querySelector('.sHint');if(hint)hint.textContent=b.title}
  }
  let savedOffset=0,calendarPage=0
  const markHover=e=>{const x=e.target.closest('.st2-item');if(x&&safe())mark(x)}
  list.addEventListener('focusin',markHover)
  list.addEventListener('pointerover',e=>{if(e.pointerType==='mouse'&&e.target.closest('.sField'))markHover(e)})
  function changeMode(i){
   if(i===sort)return
   positions[sort]=list.scrollTop
   if(sort===3&&!q)savedOffset=list.querySelector('.aFiles')?.scrollTop||0
   sort=i;draw(true,true)
  }
  pod.addEventListener('keydown',e=>{
   if(e.altKey||e.metaKey||e.ctrlKey)return
   const i=modes.indexOf(e.target);if(i<0)return
   const j={Home:0,End:3,ArrowRight:(i+1)%4,ArrowLeft:(i+3)%4}[e.key]
   if(j==null)return
   e.preventDefault();e.stopPropagation();modes[j].focus({preventScroll:true})
  })
  function snap(){
   const map=new Map(),box=list.getBoundingClientRect()
   for(const [id,b] of cards)if(b.isConnected){
    const r=b.getBoundingClientRect()
    if(r.width&&r.height&&r.bottom>=box.top-65&&r.top<=box.bottom+65)map.set(id,r)
   }
   return map
  }
  function shift(before,entry=false){
   if(!canMove())return
   const box=list.getBoundingClientRect(),z=zoom(),moves=[]
   for(const [id,b] of cards){
    if(!b.isConnected||b.closest('[inert]'))continue
    const r=b.getBoundingClientRect()
    if(!r.width||r.top>box.bottom||r.bottom<box.top)continue
    let a=before.get(id)
    if(sort===0&&skyPicking){
      const target=list.querySelectorAll('.axSource')[skyGroup>=0?skyGroup:0]
      const mark=skyGroup>=0?target?.firstChild:list.querySelector('.axRow')
      if(mark)a=mark.getBoundingClientRect()
    }
    const rank=Number(b.dataset.rank)||0
    const fresh=!a||sort===0&&skyPicking
    if(!a){
     const group=b.closest('.sField,.aStack,.st5-deck,.st2-day')
     a=group?group.getBoundingClientRect():box
     if(sort===3)a={left:r.left+72*z,top:r.top+16*z,width:r.width,height:r.height}
     else if(sort===1)a={left:a.left+16*z,top:a.top+36*z,width:Math.min(r.width,164*z),height:74*z}
    }
    const x=(a.left+a.width/2-r.left-r.width/2)/z,y=(a.top+a.height/2-r.top-r.height/2)/z
    if(!fresh&&Math.abs(x)+Math.abs(y)<1)continue
    moves.push({x,y,b,rank,fresh})
   }
   for(const {x,y,b,rank,fresh} of moves.slice(0,48)){
    const rot=sort===1?(rank%3-1)*5:sort===2?(rank%2?4:-4):0
    const scale=sort===3?1:fresh?.92:1
    const arc=sort===0?clamp(x*.12,-24,24):sort===1?-13:0
    const tilt=sort===2?'-7deg':sort===1?'5deg':'0deg'
    b._stMotion=motion(b,[
     {translate:(sort===0?'calc(-50% + '+x+'px)':x+'px')+' '+y+'px',rotate:rot+'deg',scale,opacity:fresh?0:.64,transform:'perspective(840px) rotateX('+tilt+')'},
     {translate:(sort===0?'calc(-50% + '+x*.34+'px)':x*.34+'px')+' '+(y*.34+arc)+'px',opacity:1,offset:.42},
     {translate:sort===0?'-50% 0px':'0px 0px',rotate:'0deg',scale:1,opacity:1,transform:'none'}
    ],sort===3?226:sort===2?326:sort===0?350:288,Math.min(84,rank*(sort===3?11:sort===2?18:24)))
   }
  }
  // Only use the host's existing session metadata and group membership.
  const families=[
   {name:'Gemini',tone:'#a7c9ee',tag:'gemini',tip:'Gemini 系列'},
   {name:'Claude',tone:'#f3b48e',tag:'claude',tip:'Claude 系列'},
   {name:'GPT · Codex',tone:'#a0dbc5',tag:'chatgpt',tip:'GPT 系列，含 Codex'},
   {name:'Antigravity',tone:'#c5bfed',tag:'antigravity',tip:'标记为 Antigravity 的来源'}
  ]
  function modelsFor(row,entry,sourceMap){
   const result=new Set()
   const classify=(value,source=false)=>{
    if(!value||typeof value!=='string')return
    const t=value.toLowerCase()
    if(/(?:^|[^a-z])(?:antigravity|agy)(?:[^a-z]|$)/.test(t))result.add(3)
    if(/(?:^|[^a-z])(?:gemini|neon|carbon|helium|argon|hydrogen)(?:[^a-z]|$)/.test(t))result.add(0)
    if(/(?:^|[^a-z])(?:claude|opus|sonnet|fable|haiku)(?:[^a-z]|$)/.test(t))result.add(1)
    if(/(?:^|[^a-z])(?:chatgpt|gpt|astra|codex|terra)(?:[^a-z]|$)/.test(t)&&(!source||!entry?.model))result.add(2)
   }
   if(row.classList.contains('room')){
    const g=window.hudWorkspace?.lookup?.(row.dataset.id)
    for(const member of g?.members||[])classify(member)
    for(const id of g?.sources||[]){
     const r=sourceMap.get(id)
     if(r){classify(r.model);if(/^(?:antigravity|agy)$/i.test(r.source||''))result.add(3)}
    }
    if(/^(?:antigravity|agy)$/i.test(g?.source||row.dataset.tool||''))result.add(3)
    if(!g)for(const el of row.querySelectorAll('.members .avatar'))classify(el.title)
   }else{
    classify(entry?.model);classify(row.dataset.voice)
    if(!entry?.model||/^(?:antigravity|agy)$/i.test(row.dataset.tool||''))classify(row.dataset.tool,true)
   }
   return [...result].sort()
  }
  let pageSky=0,skyQuery='',skyClean=null,skyGroup=-1,skyPicking=false
  const iconShapes=[
   '<svg viewBox="0 0 100 100"><defs><linearGradient id="ax-gm" x1=".06" x2=".92" y1=".8" y2=".12"><stop stop-color="#93ddc3"/><stop offset=".35" stop-color="#92bdf3"/><stop offset=".64" stop-color="#ced4fc"/><stop offset="1" stop-color="#ffce9d"/></linearGradient></defs><path fill="url(#ax-gm)" d="M48 5Q50 0 52 5C57 30 70 43 95 48Q100 50 95 52C70 57 57 70 52 95Q50 100 48 95C43 70 30 57 5 52Q0 50 5 48C30 43 43 30 48 5"/></svg>',
   '<svg viewBox="0 0 100 100">'+[[-3,48],[28,46],[56,47],[86,44],[118,49],[146,45],[179,48],[213,47],[241,48],[272,47],[302,48],[330,46]].map(([a,r],i)=>'<g transform="rotate('+a+' 50 50)"><path class="axBlade" fill="'+['#f6bb99','#f4a87f','#e89470','#f3ac84'][i%4]+'" d="M47 55L'+(44+i%3)+' '+(56-r)+'Q43 '+(50-r)+' 49 '+(50-r)+'L52 '+(50-r)+'Q56 '+(50-r)+' 55 '+(56-r)+'L53 54Z"/></g>').join('')+'<circle fill="#f1a480" cx="50" cy="50" r="11"/></svg>',
   '<span class="axKnot"><i></i></span>',
   '<svg viewBox="0 0 100 100"><defs><linearGradient id="ax-ag" x1=".07" x2=".92" y1=".12" y2=".86"><stop stop-color="#f1ce90"/><stop offset=".28" stop-color="#dfad94"/><stop offset=".57" stop-color="#b4b5e4"/><stop offset="1" stop-color="#91bceb"/></linearGradient></defs><path fill="url(#ax-ag)" d="M4 85C30 58 23 5 50 5S71 58 96 85C103 94 96 100 87 94C71 84 65 54 50 54S29 84 13 94C4 100-3 94 4 85Z"/></svg>'
  ]
  function awaken(btn,i,opening){
   if(!canMove())return
   const icon=btn.querySelector('.axGlyph'),field=btn.querySelector('.axHalo')
   const play=(node,k,t,delay=0)=>motion(node,k,t,delay)
   play(field,[{opacity:.32,scale:'.62'},{opacity:1,scale:'1.25',offset:.53},{opacity:0,scale:'1.8'}],600)
   if(i===0){
    play(icon,[{transform:'rotate(-45deg) scale(.42,1.14)'},{transform:'rotate(28deg) scale(1.21,.9)',offset:.52},{transform:'rotate(-5deg) scale(.98,1.04)',offset:.83},{transform:'none'}],600)
    for(let j=0;j<4;j++){
     const v=btn.querySelectorAll('.axTrail')[j]
     play(v,[{opacity:0,transform:'rotate('+j*90+'deg) translateY(0) scale(.3)'},{opacity:.95,offset:.49},{opacity:0,transform:'rotate('+j*90+'deg) translateY(-52px) scale(1.4)'}],570,18*j)
    }
   }else if(i===1){
    play(icon,[{rotate:'-40deg'},{rotate:'5deg',offset:.75},{rotate:'0deg'}],610)
    icon.querySelectorAll('.axBlade').forEach((x,j)=>play(x,[{scale:'.26'},{scale:'1.12',offset:.66},{scale:'1'}],380,19*j))
   }else if(i===2){
    play(icon,[{transform:'rotate(-60deg) scale(.76)'},{transform:'rotate(4deg) scale(1.08)',offset:.7},{transform:'none'}],620)
    play(icon.querySelector('.axKnot i'),[{rotate:'0deg',opacity:0},{opacity:1,offset:.19},{rotate:'360deg',opacity:0}],790)
   }else{
    play(icon,[{transform:'scale(1.13,.75) translateY(13%)'},{transform:'scale(.92,1.09) translateY(-13%)',offset:.59},{transform:'none'}],520)
    btn.querySelectorAll('.axTrail').forEach((v,j)=>play(v,[{opacity:0,translate:'0 31px',scale:'.72'},{opacity:.56,offset:.42},{opacity:0,translate:'0 -16px',scale:'1.07'}],450,j*78))
   }
  }
  function sky(data,fragment,tile){
   if(!data.length)return
   captionBar.hidden=true;count.hidden=true
   const slim=list.clientWidth<680,limit=slim?4:8,counts=families.map((f,i)=>data.filter(r=>r.ai.includes(i)).length)
   if(skyQuery!==q){pageSky=0;skyQuery=q}
   const all=skyGroup<0?data:data.filter(r=>r.ai.includes(skyGroup))
   const pages=Math.max(1,Math.ceil(all.length/limit))
   if(activeKey&&seenMode!==0){let j=all.findIndex(r=>r.id===activeKey);if(j>=0)pageSky=Math.floor(j/limit)}
   pageSky=clamp(pageSky,0,pages-1)
   const start=pageSky*limit,sub=all.slice(start,start+limit)
   const stage=make('section',null,'sAtlas axScene'),body=make('div',null,'sField'),sky=make('canvas',null,'sSpace')
   sky.setAttribute('aria-hidden','true');body.append(sky);stage.append(body);fragment.append(stage)
   stage.classList.toggle('isSlim',slim)
   stage.style.setProperty('--accent-sky',families[skyGroup]?.tone||'#ead2ae')
   const bar=make('div',null,'sBar'),shelf=make('div',null,'sShelf')
   const topic=control('', 'sTopic',()=>pick(-1,false)),hint=make('span','点图标筛选 · 再点还原','sHint')
   const focusBack=(sel)=>list.querySelector(sel)?.focus({preventScroll:true})
   function pick(i,keyboard){
    if(skyGroup===-1&&i===-1)return
    skyGroup=i===skyGroup?-1:i
    pageSky=0;activeKey='';skyPicking=true
    draw(true,true);skyPicking=false
    if(i>=0){
     const selected=list.querySelectorAll('.axSource')[i]
     awaken(selected,i,skyGroup===i)
     if(keyboard)selected.focus({preventScroll:true})
    }else focusBack('.sTopic')
   }
   topic.append(make('b',skyGroup===-1?'全部会话':families[skyGroup].name+'  ·  全部'),make('small',all.length?(start+1)+' – '+(start+sub.length)+'  /  '+all.length:'暂无关联'))
   topic.title='显示全部 '+data.length+' 条会话';topic.setAttribute('aria-label',topic.title)
   const turn=(i,focus=false)=>{
    if(i===pageSky||i<0||i>=pages)return
    activeKey='';pageSky=i;draw(true,true);if(focus)focusBack('.sShelf [aria-current=true]')
   }
   // Keep Home/End and page changes reachable without mounting hundreds of slots.
   const slots=pages<=21?Array.from({length:pages},(_,i)=>i):[...new Set([0,...Array.from({length:17},(_,j)=>clamp(pageSky-8,1,pages-18)+j),pages-1])]
   for(const i of slots){
    const x=control(String(i+1).padStart(2,'0'),'sSlot',()=>turn(i,true))
    x.setAttribute('aria-label','第 '+(i+1)+' 组');x.title=all[i*limit]?.name||'没有关联会话'
    x.setAttribute('aria-current',String(i===pageSky));shelf.append(x)
   }
   shelf.onkeydown=e=>{const i={ArrowLeft:pageSky-1,ArrowRight:pageSky+1,Home:0,End:pages-1}[e.key];if(i!==undefined){e.preventDefault();e.stopPropagation();turn(i,true)}}
   bar.append(topic,shelf,hint);stage.append(bar)
   requestAnimationFrame(()=>{const el=shelf.querySelector('[aria-current=true]');if(el)shelf.scrollLeft=el.offsetLeft-(shelf.clientWidth-el.offsetWidth)/2})
   const row=make('div',null,'axRow');row.setAttribute('role','group');row.setAttribute('aria-label','模型与来源')
   body.append(row)
   const icons=families.map((f,i)=>{
    const key=control('', 'axSource ax-'+f.tag,e=>pick(i,e.detail===0))
    key.style.setProperty('--ai',f.tone)
    key.setAttribute('aria-pressed',String(i===skyGroup))
    key.setAttribute('aria-label',f.name+' · '+counts[i]+' 条关联会话')
    key.title=f.tip+' · '+counts[i]+' 条关联会话。群聊按成员匹配，参与数不相加。'
    const sig=make('span',null,'axMark')
    sig.setAttribute('aria-hidden','true')
    const face=make('span',null,'axGlyph');face.innerHTML=iconShapes[i]
    sig.append(make('i',null,'axHalo'))
    for(let j=0;j<(i===0?4:i===3?3:0);j++)sig.append(make('i',null,'axTrail'))
    sig.append(face)
    key.append(sig,make('b',f.name),make('small',String(counts[i])))
    row.append(key)
    return key
   })
   row.onkeydown=e=>{const i=icons.indexOf(e.target);const j={ArrowLeft:(i+3)%4,ArrowRight:(i+1)%4,Home:0,End:3}[e.key];if(j!==undefined){e.preventDefault();e.stopPropagation();icons[j].focus({preventScroll:true})}}
   if(!all.length){
    const msg=make('p','当前范围没有标记为 '+families[skyGroup].name+' 的会话。','axEmpty')
    const reset=control('查看全部','axReset',()=>pick(-1,false));msg.append(reset);body.append(msg)
   }
   const points=[],dots=[]
   const orbit=[[-.407,-.073],[-.301,-.327],[-.044,-.39],[.262,-.343],[.405,-.09],[.31,.228],[.043,.262],[-.268,.231]]
   const small=[[-.235,-.34],[.235,-.34],[.235,.223],[-.235,.223]]
   const order=slim?[[0],[0,2],[0,1,2],[0,1,2,3]]:[[2],[1,5],[1,3,6],[1,3,5,7],[1,2,3,5,7],[1,2,3,5,6,7],[0,1,2,3,4,5,7],[0,1,2,3,4,5,6,7]]
   sub.forEach((r,i)=>{
    const [x,y]=(slim?small:orbit)[order[sub.length-1][i]]
    const n=tile(r),familiesHere=r.ai.map(v=>families[v].name)
    const account=skyGroup>=0?skyGroup:r.ai[0]
    if(skyPicking&&canMove()){
      for(const label of n.querySelectorAll('b,small:last-child'))motion(label,[{opacity:0,translate:'0 3px'},{opacity:0,offset:.35},{opacity:1,translate:'none'}],320,100+i*23)
    }
    n.dataset.rank=i;n.style.setProperty('--slot',i);n.style.setProperty('--ox',(50+100*x)+'%');n.style.setProperty('--oy',(49+100*y)+'%')
    n.style.setProperty('--h',(r.ai.length>1?10:8)+'px');n.classList.add('sObject')
    n.style.setProperty('--tone',families[account]?.tone||'#d9bf96')
    const text=familiesHere.length?familiesHere.join(' · '):r.tool
    n.lastChild.textContent=familiesHere.length>1?familiesHere[0]+' +'+(familiesHere.length-1):text
    if(skyGroup>=0&&r.ai.length>1)n.lastChild.textContent=families[skyGroup].name+' +'+(r.ai.length-1)
    n.setAttribute('aria-label',r.name+' · '+text)
    n.title=r.name+' · '+text
    points.push([x,y]);dots.push(n);body.append(n)
   })
   const trails=document.createElementNS('http://www.w3.org/2000/svg','svg')
   trails.setAttribute('aria-hidden','true');trails.classList.add('axTraces');body.prepend(trails)
   let lastSize='',lastSelected=-2,emit=skyPicking&&canMove(),seed=8671
   function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
   function render(){
    if(!body.isConnected)return
    const w=body.clientWidth,h=body.clientHeight,k=Math.min(2,devicePixelRatio||1),rect=body.getBoundingClientRect()
    if(!w||!h)return
    const width=Math.round(w*k),height=Math.round(h*k)
    const selected=dots.findIndex(n=>n.classList.contains('aActive'))
    const size=w+'x'+h+'@'+k
    if(!emit&&lastSize===size&&lastSelected===selected)return
    const hubs=icons.map(n=>{let p=n.firstChild.getBoundingClientRect();return [(p.left+p.width/2-rect.left)*w/rect.width,(p.top+p.height/2-rect.top)*h/rect.height]})
    // Keep one background layer, with no chat metadata. Repaint only the links on selection.
    if(lastSize!==size){
      sky.width=width;sky.height=height
      trails.setAttribute('viewBox','0 0 '+w+' '+h)
    }
    if(starField?.size!==size){
      const canvas=document.createElement('canvas')
      canvas.width=width;canvas.height=height
      const stars=canvas.getContext('2d')
      stars.scale(k,k);seed=247
      for(let i=0;i<Math.min(610,w*h/940);i++){
       let x=w*rand(),y=h*rand(),size=rand()**5+.28
       stars.fillStyle='rgba(250,239,217,'+(.08+.51*rand())+')';stars.beginPath();stars.arc(x,y,size,0,Math.PI*2);stars.fill()
       if(i%81===0){stars.fillRect(x-.35,y-3,.7,6);stars.fillRect(x-3,y-.35,6,.7)}
      }
      starField={size,canvas}
    }
    lastSize=size;lastSelected=selected
    const c=sky.getContext('2d')
    c.setTransform(1,0,0,1,0,0)
    c.clearRect(0,0,width,height)
    c.drawImage(starField.canvas,0,0)
    c.scale(k,k)
    points.forEach(([x,y],i)=>{
     let ex=(.5+x)*w,ey=(.49+y)*h
     const active=dots[i].classList.contains('aActive'),set=skyGroup<0?sub[i].ai:[skyGroup]
     for(const id of set){
      const [cx,cy]=hubs[id],col=families[id].tone,g=c.createLinearGradient(cx,cy,ex,ey)
      g.addColorStop(0,col+'00');g.addColorStop(.3,col+(active?'9c':'33'));g.addColorStop(1,col+(active?'ee':'75'))
      if(emit){
       const beam=document.createElementNS(trails.namespaceURI,'path')
       beam.setAttribute('d','M'+cx+' '+cy+' C'+(cx+(ex-cx)*.15)+' '+(cy+(ey-cy)*.72)+' '+(ex-(ex-cx)*.32)+' '+ey+' '+ex+' '+ey)
       beam.setAttribute('stroke',col);beam.setAttribute('pathLength','1');beam.setAttribute('stroke-dasharray','.16 .84')
       trails.append(beam)
       motion(beam,[{strokeDashoffset:'1',opacity:0},{opacity:.78,offset:.28},{strokeDashoffset:'.02',opacity:0}],510,i*20)
      }
      c.strokeStyle=g;c.lineWidth=active?1.55:.85;c.beginPath();c.moveTo(cx,cy)
      c.bezierCurveTo(cx+(ex-cx)*.15,cy+(ey-cy)*.72,ex-(ex-cx)*.32,ey,ex,ey);c.stroke()
      const t=.65+(i%4)*.05,a=1-t
      c.fillStyle=col+(active?'ff':'9a');c.beginPath()
      c.arc(cx+(ex-cx)*(3*a*a*t*.15+3*a*t*t*.68+t*t*t),cy+(ey-cy)*(3*a*a*t*.72+3*a*t*t+t*t*t),active?2.2:1.12,0,Math.PI*2);c.fill()
     }
    })
   }
   let raf=0
   function request(){if(!raf)raf=requestAnimationFrame(()=>{raf=0;render();emit=false})}
   const onTarget=e=>{const card=e.target.closest('.sObject');if(card&&!card.contains(e.relatedTarget instanceof Node?e.relatedTarget:null))request()}
   body.addEventListener('pointerover',onTarget);body.addEventListener('focusin',onTarget)
   const ro=new ResizeObserver(()=>{
    if(!veil.open||!safe()||sort!==0)return
    if((list.clientWidth<680)!==slim&&list.clientWidth){if(!activeKey)activeKey=sub[0]?.id||'';seenMode=-1;draw(false,true);return}
    request()
   });ro.observe(body)
   clearTimeout(starExpiry)
   skyClean=()=>{ro.disconnect();cancelAnimationFrame(raf);skyClean=null
    clearTimeout(starExpiry);starExpiry=setTimeout(()=>{starField=null},12000)
   }
   let startX=null
   body.onpointerdown=e=>{if(e.button===0&&!e.target.closest('button')){startX=e.clientX;body.setPointerCapture(e.pointerId)}}
   body.onpointerup=e=>{if(startX!=null&&Math.abs(startX-e.clientX)>46)turn(pageSky+(e.clientX<startX?1:-1));startX=null}
   body.onpointercancel=()=>{startX=null}
   motion(sky,[{opacity:.1,clipPath:'circle(2% at 50% 49%)'},{opacity:1,clipPath:'circle(80% at 50% 49%)'}],520)
  }
  function grid(data,fragment,tile){
   const size=6,groups=[]
   for(let i=0;i<data.length;i+=size)groups.push(data.slice(i,i+size))
   const many=data.length>1
   if(many){
    const toggle=control(folded?'全部展开':'收成卡组','aMode',()=>{folded=!folded;draw(true,true);aux.querySelector('.aMode')?.focus({preventScroll:true})})
    toggle.dataset.sfx=folded?'fan':'fold';toggle.setAttribute('aria-pressed',String(folded));aux.append(toggle)
    const space=control(compact?'舒展排列':'紧凑排列','aDensity',()=>{const unfold=folded&&!q;if(unfold)folded=false;compact=!compact;draw(true,unfold);aux.querySelector('.aDensity')?.focus({preventScroll:true})})
    space.dataset.sfx=compact?'open':'grid';space.setAttribute('aria-pressed',String(compact));aux.append(space)
   }
   count.textContent=data.length+' 条 · 点组名展开或收回'
   list.classList.toggle('aDense',compact);list.classList.toggle('aShelves',folded&&!q)
   groups.forEach((group,i)=>{
    const sheet=make('section',null,'aStack'),head=control('', 'aStackKey',()=>{
     const was=sheet.classList.contains('aShut'),where=head.getBoundingClientRect(),start=snap()
     stopMoves()
     for(const x of list.querySelectorAll('.aStack')){
      if(x!==sheet&&folded&&!q)setPile(x,true)
     }
     setPile(sheet,!was)
     const delta=(head.getBoundingClientRect().top-where.top)/zoom()
     list.scrollTop+=delta
     head.focus({preventScroll:true})
     if(was)head.scrollIntoView({block:'nearest',behavior:'instant'})
     shift(start)
    })
    head.append(make('span',String(i+1).padStart(2,'0'),'aSerial'),make('b',group.length>1?'会话 '+(i*size+1)+'–'+(i*size+group.length):group[0].name),make('small',group.length+' 条'))
    head.title='展开或收起这一组 · '+group.map(x=>x.name).join('、')
    sheet.append(head)
    group.forEach((r,j)=>{const el=tile(r);el.dataset.rank=j;el.style.setProperty('--slot',j);el.dataset.folioNo=String(i*size+j+1).padStart(2,'0');sheet.append(el)})
    sheet.style.setProperty('--ink',tint(group[0]));fragment.append(sheet)
    setPile(sheet,folded&&!q)
   })
  }
  function setPile(sheet,shut){
   sheet.classList.toggle('aShut',shut)
   const head=sheet.firstElementChild;head.setAttribute('aria-expanded',String(!shut))
   for(const el of sheet.querySelectorAll('.st2-item'))el.inert=shut
  }
  function calendarTools(deck,batch,papers,hover){
   if(!batch.length)return
   const key=control(laid?'合回斜叠':'铺开本叠','aLay',()=>{
    const map=snap();stopMoves();hover(-1);laid=!laid;deck.classList.toggle('aLaid',laid)
    key.textContent=laid?'合回斜叠':'铺开本叠';key.setAttribute('aria-pressed',String(laid))
    slider.hidden=laid||batch.length===1;list.scrollTop=0;shift(map);if(!laid&&deckPick>=0)slider.oninput?.()
   })
   key.setAttribute('aria-pressed',String(laid));aux.append(key)
   const slider=make('input',null,'aScrub');slider.type='range';slider.min=0;slider.max=batch.length-1;slider.step=1
   deck.classList.toggle('aLaid',laid)
   if(batch.length===1)return
   slider.value=clamp(deckPick,0,batch.length-1);slider.setAttribute('aria-label','按时间翻看这一叠');slider.hidden=laid
   slider.oninput=()=>{const i=+slider.value;deckPick=i;hover(i);captionBar.textContent=papers[i].name;slider.setAttribute('aria-valuetext',papers[i].name);mark(batch[i])}
   slider.onkeydown=e=>{if(e.key==='Enter')batch[+slider.value].click()}
   aux.append(slider)
   if(!laid&&deckPick>=0)slider.oninput()
   let origin=null,blocked=null
   const select=i=>{slider.value=clamp(i,0,batch.length-1);slider.oninput()}
   deck.addEventListener('pointerdown',e=>{
    const item=e.target.closest('.st2-item');if(!item||laid||e.button!==0||!e.isPrimary)return
    origin={x:e.clientX,y:e.clientY,id:e.pointerId,i:batch.indexOf(item),item,drag:false,prior:deckPick}
   })
   deck.addEventListener('pointermove',e=>{
    if(!origin||origin.id!==e.pointerId)return
    const dx=e.clientX-origin.x,dy=e.clientY-origin.y
    if(Math.hypot(dx,dy)<6&&!origin.drag)return
    if(!origin.drag){
     origin.drag=true;origin.item.setPointerCapture(e.pointerId)
     batch.forEach(x=>x._stMotion?.cancel())
     cancelPointer=()=>end(true)
    }
    const step=clamp(deck.clientWidth*.65/batch.length,10,46)*zoom()
    select(origin.i+Math.round((dx+.35*dy)/step))
   })
   function end(cancel){
    const a=origin;origin=null;cancelPointer=null
    if(!a?.drag)return
    blocked=a.item;setTimeout(()=>{if(blocked===a.item)blocked=null},330)
    if(cancel){deckPick=a.prior;hover(-1);if(deckPick>=0)select(deckPick);else{slider.value=0;captionHint()}}
    if(a.item.hasPointerCapture(a.id))a.item.releasePointerCapture(a.id)
   }
   deck.addEventListener('click',e=>{if(blocked&&e.detail){blocked=null;e.preventDefault();e.stopImmediatePropagation()}},true)
   deck.onpointerup=()=>end(false);deck.onpointercancel=()=>end(true);deck.onlostpointercapture=()=>end(true)
   deck.onpointerleave=()=>{if(!origin&&!laid){if(deckPick>=0)select(deckPick);else hover(-1)}}
   batch.forEach((n,i)=>{n.dataset.rank=i;const peek=n.onpointerenter;n.onpointerenter=()=>{if(!origin&&!laid)peek()};n.onfocus=()=>{if(!laid)select(i)}})
  }
  function indexView(data,fragment,tile){
   if(!data.length)return
   const personal=!data.some(r=>r.room);const note=make('div',null,'aNote'),kicker=make('small',personal?'会话索引':'群聊索引'),name=make('b'),date=make('span')
   note.append(kicker,name,date)
   note.setAttribute('aria-hidden','true')
   fragment.append(note)
   function read(r){
     if(!r)return
     name.textContent=r.name;date.textContent=r.ts?new Date(r.ts).toLocaleDateString('zh-CN',{year:'numeric',month:'long',day:'numeric'}):'日期未提供'
     note.style.setProperty('--swatch',tint(r))
   }
   read(data.find(r=>r.id===activeKey)||data[0])
   const frame=make('section',null,'aCabinet'),contents=make('div',null,'aFiles'),tabs=make('nav',null,'aTabs')
   const heading=control('','aHandle',()=>{})
   heading.append(make('i'),make('b',personal?'会话目录':'群聊目录'),make('small',data.length+' 项'))
   heading.setAttribute('aria-label',(personal?'会话':'群聊')+'目录，拖动或点按调整高度')
   frame.append(heading,tabs,contents);fragment.append(frame)
   drawer=frame
   const groups=new Map()
   data.forEach((r,i)=>{
    const letter=Array.from(r.name)[0]?.toUpperCase()||'·'
    if(!groups.has(letter)){
     const group=make('section',null,'aSection'),h=make('strong',letter)
     group.append(h);contents.append(group);groups.set(letter,group)
     const key=control(letter,'aTab',()=>{settle(0);contents.scrollTop=group.offsetTop;group.querySelector('button')?.focus({preventScroll:true});sync()})
     key.title=letter+' · '+r.name;tabs.append(key)
    }
    const x=tile(r);x.onfocus=()=>read(r);x.onpointerenter=()=>read(r);x.dataset.rank=i;x.dataset.folioNo=String(i+1).padStart(2,'0');groups.get(letter).append(x)
   })
   const areas=[...groups.values()]
   let current=-1
   function sync(){
    const i=Math.max(0,areas.findLastIndex(s=>s.offsetTop<=contents.scrollTop+8))
    if(i===current)return
    tabs.children[current]?.removeAttribute('aria-current')
    current=i;const spot=tabs.children[i];spot.setAttribute('aria-current','true')
    tabs.scrollLeft=spot.offsetLeft-(tabs.clientWidth-spot.offsetWidth)/2
   }
   contents.addEventListener('scroll',sync,{passive:true})
   const progress=()=>Math.max(0,frame.offsetHeight-55)
   const height=()=>clamp((frame.getBoundingClientRect().top-list.getBoundingClientRect().top)/zoom(),0,progress())
   const paint=y=>{note.style.opacity=String(Math.min(1,y/100));frame.style.transform='translate3d(0,'+y+'px,0)';frame.style.setProperty('--distance',y+'px')}
   function settle(state,slide=true){
    if(!frame.isConnected)return
    const from=height();animatingSheet?.cancel()
    drawerState=state
    heading.setAttribute('aria-expanded',String(!state))
    heading.title=state?'完全展开目录':'收为半高 · 也可以拖动'
    const y=progress()*state
    paint(y);frame.classList.toggle('aPeek',state===1)
    if(slide&&Math.abs(from-y)>1)animatingSheet=motion(frame,[{transform:'translateY('+from+'px)'},{transform:'translateY('+y+'px)'}],340)
   }
   let block=false
   heading.onclick=e=>{if(block&&e.detail){block=false;return}settle(drawerState===0?.48:0)}
   heading.onkeydown=e=>{
    if(['ArrowUp','ArrowDown','Home','End'].includes(e.key)){
     e.preventDefault();settle(e.key==='Home'||e.key==='ArrowUp'?0:e.key==='End'?1:.48)
    }
   }
   heading.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    const y=height();animatingSheet?.cancel();paint(y)
    dragSheet={start:e.clientY,y,last:e.clientY,t:performance.now(),speed:0,id:e.pointerId,moved:false}
    heading.setPointerCapture(e.pointerId);cancelPointer=()=>finish(true)
   }
   heading.onpointermove=e=>{
    const a=dragSheet;if(!a||a.id!==e.pointerId)return
    const now=performance.now(),dy=e.clientY-a.start
    a.speed=(e.clientY-a.last)/Math.max(8,now-a.t);a.last=e.clientY;a.t=now
    if(Math.abs(dy)<4&&!a.moved)return
    a.moved=true;paint(clamp(a.y+dy/zoom(),0,progress()))
   }
   function finish(cancel){
    const a=dragSheet;if(!a)return
    dragSheet=null;cancelPointer=null
    if(a.moved||cancel){block=true;setTimeout(()=>block=false,320)}
    const p=height()/Math.max(1,progress()),v=performance.now()-a.t<110?a.speed:0
    settle(cancel||!a.moved?drawerState:v<-.48?0:v>.48?1:p<.23?0:p<.75?.48:1)
    if(heading.hasPointerCapture(a.id))heading.releasePointerCapture(a.id)
   }
   heading.onpointerup=()=>finish(false);heading.onpointercancel=()=>finish(true);heading.onlostpointercapture=()=>finish(true)
   const ro=new ResizeObserver(()=>{if(!dragSheet)settle(drawerState,false)})
   releaseSheet=()=>{ro.disconnect();animatingSheet?.cancel();drawer=null;releaseSheet=null}
   releaseDial=()=>{
    ro.observe(list);contents.scrollTop=q?0:savedOffset;sync();settle(drawerState,false)
    if(drawerState===0&&seenMode!==3)animatingSheet=motion(frame,[{transform:'translateY(72%)',opacity:.5},{transform:'translateY(0)',opacity:1}],440)
    releaseDial=null
   }
   count.textContent='按标题归档 · 拖动握柄，点首字定位'
  }
  veil.addEventListener('cancel',e=>{
   if(cancelPointer){e.preventDefault();cancelPointer()}
  })
  function quiet(){
   veil.classList.toggle('aMoving',canMove())
   if(!canMove())stopMoves()
  }
  new MutationObserver(quiet).observe(document.body,{attributes:true,attributeFilter:['data-power','class']})
  reduce.addEventListener('change',quiet)
  window.addEventListener('storage',quiet)
  function prep(){
   skyClean?.();count.hidden=false;cancelPointer?.();releaseSheet?.();stopMoves();quiet()
   list.classList.remove('st5-slant','aShelves','aDense')
   veil.dataset.atlas=sort
  }
  function present(map){
   releaseDial?.()
   if(seenMode!==sort&&!q)list.scrollTop=positions[sort]||0
   seenMode=sort
   const chosen=cards.get(activeKey)
   if(chosen?.isConnected){chosen.classList.add('aActive')}
   if(sort===2&&list.querySelector('.st5-deck')&&calendarPage!==month){
    motion(list.querySelector('.st5-plate'),[{opacity:.35,transform:'perspective(700px) rotateY('+(calendarPage>month?11:-11)+'deg)'},{opacity:1,transform:'none'}],390)
    calendarPage=month
   }
   shift(map)
   list.querySelectorAll('.aStack.aShut').forEach((g,i)=>{if(i<12)motion(g,[{translate:'0 22px',rotate:'-3deg',opacity:.4},{translate:'none',rotate:'0deg',opacity:1}],335,i*18)})
  }

  function draw(moving=false,reset=false){
   list.removeAttribute('aria-busy');captionHint()
   if(!safe()){veil.close();return}
   if(veil.open&&sort===0)freezeThreads();else thawThreads()
   const before=canMove()&&cards.size?snap():new Map()
   prep()
   if(reset)list.scrollTop=0
   let data=q?records.filter(r=>(r.searchKey??=[r.name,r.group,r.tool,...r.ai.map(i=>families[i].name)].join(' ').toLowerCase()).includes(q)):records.slice()
   if(sort===0)data.sort((a,b)=>a.tool.localeCompare(b.tool)||b.ts-a.ts)
   if(sort===2)data.sort((a,b)=>b.ts-a.ts)
   float.hidden=sort!==3||innerWidth<540||solo;independent.hidden=sort!==3||solo
   if(sort!==3&&floating)float.click()
   aux.replaceChildren()
   const personalIndex=sort===3&&!records.some(r=>r.room)&&!$('#teams')?.classList.contains('on')
   if(sort===3&&!personalIndex)data=data.filter(r=>r.room)
   if(personalIndex){float.hidden=true;independent.hidden=true}
   if(sort===3)data.sort((a,b)=>a.name.localeCompare(b.name,'zh'))
   modes.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===sort)))
   count.textContent=data.length+' 条 · 原会话只读索引 · 点击回到原文'
   let fragment=document.createDocumentFragment(),last=''
   list.dataset.layout=sort;thumb.style.transform="translateX("+sort*100+"%)";reflect()
   const tile=r=>{
    let b=cards.get(r.id)
    if(!b){
     b=make('button',null,'st2-item')
     const title=make('b',r.name)
     b.append(make('small',r.tool),title,make('small',r.ts?atlasDate(r.ts):'日期未提供'))
     b.title=r.name
     b.onclick=()=>{thawThreads();const target=[...document.querySelectorAll('#threads button.row[data-id]')].find(x=>x.dataset.id===r.id&&x.getClientRects().length&&x.getAttribute('aria-hidden')!=='true')
       veil.close();if(target&&safe())target.click()}
     cards.set(r.id,b)
    }
    b.dataset.valley=atelierValley(r.tool,'');
    sessionKeys.set(b,r.id);b.firstChild.textContent=r.tool;b.lastChild.textContent=r.ts?atlasDate(r.ts):'日期未提供';b.title=r.name;b.removeAttribute('aria-label');b.inert=false;b.classList.remove('st5-pick','aActive','sObject')
    b.style.cssText='';b.style.setProperty('--tone',tint(r))
    b.onfocus=b.onpointerenter=null
    delete b.dataset.number;delete b.dataset.stamp;delete b.dataset.rank
    return b
   }
   if(sort===2){
    const key=t=>{let d=new Date(t);return d.getFullYear()*12+d.getMonth()}
    const months=[...new Set(data.filter(r=>r.ts).map(r=>key(r.ts)))]
    month=Math.min(month,Math.max(0,months.length-1))
    if(months.length){
     const m=months[month],year=Math.floor(m/12),mon=m%12
     for(const [label,step] of [['上月',1],[year+' 年 '+(mon+1)+' 月',0],['下月',-1]]){
      let v=make(step?'button':'strong',label);v.disabled=!months[month+step];v.onclick=()=>{if(step){month+=step;part=0;deckPick=-1;draw(true,true)}};aux.append(v)
     }
     const days=new Date(year,mon+1,0).getDate(),offset=(new Date(year,mon,1).getDay()+6)%7
     const piles=Array.from({length:days+1},()=>[])
     for(const r of data)if(r.ts&&key(r.ts)===m)piles[new Date(r.ts).getDate()].push(r)
     const chosen=piles.flat().sort((a,b)=>a.ts-b.ts)
     const per=innerWidth<520?22:42
     const pages=Math.max(1,Math.ceil(chosen.length/per))
     part=Math.max(0,Math.min(part,pages-1))
     const modes=make('div',null,'st5-layout')
     for(const [title,flag] of [['斜叠',true],['按日',false]]){
      const v=make('button',title);v.setAttribute('aria-pressed',String(fan===flag))
      v.onclick=()=>{fan=flag;draw(true,true)};modes.append(v)
     }
     aux.append(modes)
     list.classList.toggle('st5-slant',fan)
     count.textContent=chosen.length+' 条 · '+(fan?'按时间斜叠，悬停抽出，点日期查看当天':'点数量展开当天的会话')
     if(fan){
      const deck=make('div',null,'st5-deck')
      const papers=chosen.slice(part*per,(part+1)*per)
      if(pages>1){
       const pager=make('div',null,'st5-pages')
       for(const [txt,dir] of [['上一叠',-1],[(part+1)+' / '+pages,0],['下一叠',1]]){
        const pg=make(dir?'button':'span',txt)
        if(dir){pg.disabled=part+dir<0||part+dir>=pages;pg.onclick=()=>{part+=dir;deckPick=-1;draw(true,true)}}
        pager.append(pg)
       }
       aux.append(pager)
      }
      const calendar=make('div',null,'st5-plate')
      calendar.style.setProperty('--weeks',Math.ceil((offset+days)/7))
      for(const day of '一二三四五六日')calendar.append(make('small',day))
      for(let j=0;j<offset;j++)calendar.append(make('span'))
      for(let day=1;day<=days;day++){
       const d=make(piles[day].length?'button':'span','·  '+String(day).padStart(2,'0'))
       if(piles[day].length){
        d.title=day+' 日 · '+piles[day].length+' 条'
        d.onclick=()=>{
          fan=false;draw(true,true)
          const cell=list.querySelectorAll('.st2-day')[day-1]
          cell?.querySelector('button:not(.st2-item)')?.click()
          cell?.scrollIntoView({block:'center',behavior:'instant'})
        }
       }
       calendar.append(d)
      }
      deck.append(calendar)
      const caption=make('div',null,'st5-caption')
      const colors=['#d5e1db','#e7d5b6','#dfdfcc','#c8d4df','#efdfcb','#e3cfc5','#d6dcdd','#dcd6c9','#cadbd3','#d8d1dc','#ead9ba','#b7ccd1']
      const batch=[]
      let over=-1
      const hover=i=>{
        if(laid||over===i)return;over=i
        batch.forEach((el,k)=>{
          const distance=k-i
          el.style.setProperty('--dx',i<0||!distance?'0px':Math.sign(distance)*Math.max(0,46-Math.abs(distance)*6)+'px')
          el.classList.toggle('st5-pick',k===i)
        })
        const r=papers[i];caption.textContent=r?atlasDate(r.ts)+'   ／   '+r.name:''
      }
      papers.forEach((r,i)=>{
       const el=tile(r),t=papers.length===1?.5:i/(papers.length-1)
       el.style.setProperty('--t',t)
       el.style.setProperty('--tone',colors[(i*7+Math.floor(i/3))%colors.length])
       el.style.setProperty('--layer',i+1)
       el.dataset.number=String(part*per+i+1).padStart(3,'0')
       el.dataset.stamp=String(new Date(r.ts).getDate()).padStart(2,'0')
       el.onpointerenter=()=>{if(sort===2&&fan&&el.parentElement===deck&&!el._stMotion?.pending&&el._stMotion?.playState!=='running')hover(i)}
       el.onfocus=el.onpointerenter
       batch.push(el);deck.append(el)
      })
      deck.onpointerleave=()=>hover(-1)
      deck.append(caption);fragment.append(deck);calendarTools(deck,batch,papers,hover)
     }else{
     for(const day of '一二三四五六日')fragment.append(make('small',day))
     for(let i=0;i<offset;i++)fragment.append(make('span'))
     for(let i=1;i<=days;i++){
      const day=make('section',null,'st2-day'),stack=piles[i]
      day.append(make('small','· '+String(i).padStart(2,'0')))
      if(stack.length>0){let toggle=make('button',stack.length+' 条');toggle.setAttribute('aria-label',i+' 日 · '+stack.length+' 条会话');toggle.onclick=()=>{const map=snap();stopMoves();day.classList.toggle('spread');const expanded=day.classList.contains('spread');toggle.setAttribute('aria-label',expanded?'收起当天会话':i+' 日 · '+stack.length+' 条会话');toggle.textContent=expanded?'收起':stack.length+' 条';toggle.setAttribute('aria-expanded',String(expanded));if(!expanded)day.scrollIntoView({block:'center',behavior:'instant'});shift(map)};day.append(toggle)}
      stack.forEach((r,j)=>{let b=tile(r);b.classList.toggle('st2-deep',j<stack.length-4);b.style.setProperty('--k',Math.max(0,j-Math.max(0,stack.length-4))/Math.min(3,Math.max(1,stack.length-1)));day.append(b)})
      fragment.append(day)
     }
    }
    }
    const rest=data.filter(r=>!r.ts)
    if(rest.length){fragment.append(make('strong','日期未提供','st2-key'));for(const r of rest){let cell=make('section',null,'st2-day spread');cell.append(tile(r));fragment.append(cell)}}
   }else if(sort===0)sky(data,fragment,tile)
   else if(sort===1)grid(data,fragment,tile)
   else indexView(data,fragment,tile)
   list.replaceChildren(fragment)
   if(sort===2&&!fan&&!q&&document.body.classList.contains('a7reader')){
    const dated=[...list.querySelectorAll('.st2-day')].filter(e=>e.querySelector('button'))
    const focus=list.querySelector('.st2-day.spread')||dated[dated.length-1]
    if(focus)requestAnimationFrame(()=>{if(focus.isConnected&&sort===2&&!fan&&!list.matches(':focus-within'))focus.scrollIntoView({block:'nearest',behavior:'instant'})})
   }
   if(personalIndex&&!q){
    count.textContent=data.length?'个人会话 · '+data.length+' 条':'个人会话'
    float.hidden=true
    const go=make('button','切到 AI 协作并查看群聊','st2-groups')
    if(data.length){
     aux.append(go);go.textContent='查看群聊索引'
    }else list.append(make('p','这里还没有可见的个人会话。'),go)
    go.onclick=()=>{
     if(!safe()||!veil.open)return
     go.disabled=true;go.textContent='正在读取任务群聊…'
     const observer=new MutationObserver(check),timer=setTimeout(()=>{stop();if(veil.open&&sort===3)draw()},9000)
     function stop(){observer.disconnect();clearTimeout(timer);veil.removeEventListener('close',stop)}
     function check(){
      if(!safe()||!veil.open||sort!==3){stop();return}
      if(![...document.querySelectorAll('#threads button.row.room')].some(x=>x.getClientRects().length))return
      stop();cards.clear();filter.value=q='';collect();draw(false,true)
     }
     observer.observe($('#threads'),{childList:true,subtree:true})
     veil.addEventListener('close',stop,{once:true})
     $('#teams').click();check()
    }
   }else if(!data.length)list.append(make('p',q?'没有匹配项，请调整搜索词。':'没有可见记录，请先展开对应项目。'))
   present(before)
  }
  // The modal owns interaction. Skip laying out the long sidebar on each
  // style change, restoring it before testing a target's current visibility.
  let frozenList=null
  function thawThreads(){
    if(!frozenList)return
    const {el,value}=frozenList
    if(el.style.contentVisibility==='hidden')el.style.contentVisibility=value
    frozenList=null
  }
  function freezeThreads(){
    const el=$('#threads')
    if(!el||!records.length||frozenList||!('contentVisibility' in el.style))return
    frozenList={el,value:el.style.contentVisibility}
    el.style.contentVisibility='hidden'
  }
  veil.addEventListener('close',thawThreads)
  new MutationObserver(()=>{if(!veil.open)thawThreads()}).observe(veil,{attributes:true,attributeFilter:['open']})
  function collect(){
    thawThreads()
    const by=new Map()
    if(typeof rows!=='undefined'&&Array.isArray(rows))for(const item of rows)if(item&&item.id&&!item.private&&!item.incognito&&!item.hidden)by.set(item.id,item)
    records=Array.from(document.querySelectorAll('#threads button.row[data-id]')).filter(b=>b.getClientRects().length&&b.getAttribute('aria-hidden')!=='true').map(b=>{
      const r=by.get(b.dataset.id)
      if(by.has(b.dataset.id)===false&&!b.classList.contains('room'))return null;return {ai:modelsFor(b,r,by),room:b.classList.contains('room'),id:b.dataset.id,name:b.querySelector('.name b')?.textContent||'未命名会话',tool:b.classList.contains('room')?'任务群聊':b.dataset.tool||'本机',ts:Number(r?.ts||b.dataset.studioDate)||0}
    })
    records=records.filter(Boolean)
  }
  btn.onclick=()=>{
    if(!safe()||veil.open)return
    hadSide=!document.body.classList.contains('noside')
    if(!hadSide)$('#collapse').click()
    collect();month=0;part=0;veil.showModal();draw(false,true);filter.focus({preventScroll:true})
    if(!records.length){
     if(!q&&sort!==3){count.textContent='正在读取会话…';list.replaceChildren();list.setAttribute('aria-busy','true')}
     const pending=new MutationObserver(()=>{if(!safe()||!veil.open){pending.disconnect();return};collect();if(records.length){pending.disconnect();list.removeAttribute('aria-busy');draw(false,true)}})
     pending.observe($('#threads'),{childList:true,subtree:true});setTimeout(()=>{pending.disconnect();if(veil.open&&safe()&&list.hasAttribute('aria-busy')){list.removeAttribute('aria-busy');collect();draw(false,true)}},6000)
    }
  }
  filter.oninput=()=>{month=0;part=0;deckPick=-1;drawerState=0;q=filter.value.trim().toLowerCase();cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>draw(true))}
  veil.onclose=()=>{if(veil.dataset.parked)return;cancelAnimationFrame(raf);skyClean?.();cancelPointer?.();releaseSheet?.();stopMoves()
   if(!hadSide&&safe()&&!document.body.classList.contains('noside'))$('#collapse').click()
   aux.replaceChildren();positions.fill(0);seenMode=-1;drawerState=0;activeKey='';deckPick=-1;pageSky=0;skyGroup=-1;skyQuery='';savedOffset=0;if(floating)float.click();records=[];cards.clear();list.replaceChildren();filter.value=q='';count.textContent=''}
  const guard=()=>{if(veil.open&&!safe())veil.close()}
  document.addEventListener('visibilitychange',guard);new MutationObserver(guard).observe(document.body,{attributes:true,attributeFilter:['class']})
  const style=make('style',`
.st2-trigger{white-space:nowrap!important;min-width:54px!important;width:auto!important;flex-shrink:0;font-size:12px}
.st2-panel{margin:auto;border:1px solid #87807842;border-radius:19px;width:min(94vw,1100px);height:min(85vh,790px);background:var(--paper,#fbf9f3);color:var(--text,#292925);padding:18px;box-shadow:0 30px 140px #1e140f40}
.st2-panel[open]{display:flex;flex-direction:column;gap:10px}.st2-panel::backdrop{background:#18151140;backdrop-filter:blur(6px)}
.st2-panel .st2-top{display:flex;gap:4px;flex-wrap:wrap}.st2-panel button{display:block;color:inherit;border-radius:11px;background:#96866f12;padding:7px 10px;min-width:0;width:auto;height:auto;cursor:pointer}.st2-top button:last-child{margin-left:auto}
.st2-panel button[aria-pressed=true],.st2-panel button:hover{background:#96764b28}.st2-panel input{background:transparent;border:1px solid #a6a09670;padding:9px;border-radius:11px;color:inherit}
.st2-count,.st2-item small{font-size:11px;opacity:.75}.st2-cards{overflow:auto;flex:1;display:grid;align-content:start;gap:12px;grid-template-columns:repeat(auto-fill,minmax(min(165px,100%),1fr));padding:8px}
.st2-key{grid-column:1/-1;font-weight:600}.st2-cards .st2-item{display:flex;flex-direction:column;align-items:stretch;gap:6px;padding:11px 14px;text-align:left;transform-origin:0 0;border:1px solid #92897e42;min-height:82px}
.st2-item b{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.st2-cards[data-layout="0"] .st2-item:nth-child(2n){transform:translateY(7px)}.st2-cards[data-layout="2"] .st2-item{box-shadow:2px 3px 6px #1818110d;border-radius:3px}.st2-cards[data-layout="3"]{display:block}.st2-cards[data-layout="3"] .st2-item{display:grid;grid-template-columns:20% 1fr 25%;width:100%;min-height:0;margin:6px 0}`)
  style.textContent+=`
.st2-aux{display:flex;align-items:center;justify-content:center;gap:16px}.st2-aux:empty{display:none}
.st2-cards[data-layout="0"]{grid-template-columns:repeat(auto-fit,minmax(min(290px,100%),1fr))}
.st2-cluster{background:radial-gradient(ellipse,#ab896519,transparent 73%);display:grid;grid-template-columns:1fr 1fr;gap:13px;padding:18px 12px 32px;align-content:center}
.st2-cluster strong{grid-column:1/-1;text-align:center;font-weight:500}
.st2-cards[data-layout="2"]{grid-template-columns:repeat(7,minmax(0,1fr));gap:3px;container-type:inline-size}
.st2-day{min-height:126px;position:relative;min-width:0}
.st2-day>small{font:11px ui-monospace,monospace;opacity:.7}
.st2-day button:not(.st2-item){display:inline;padding:2px 4px;font-size:11px}
.st2-day .st2-item{position:absolute;top:calc(26px + 23px * var(--k));left:calc(24% * var(--k));width:74%;background:var(--paper,#faf6ed);border:1px solid #ac947744;padding:6px;min-height:68px;gap:4px}
.st2-day .st2-item small:last-child{display:none}.st2-day .st2-item b{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;font-size:12px}
.st2-day .st2-item:is(:hover,:focus-visible){z-index:3;box-shadow:0 6px 15px #15131122}
.st2-day.spread .st2-item{position:relative;inset:auto;width:100%;margin:4px 0}
.st2-cards[data-layout="3"]{max-width:560px;width:100%;margin-left:auto;border-left:1px solid #94867333}
@container (max-width:540px){.st2-day .st2-item{padding:3px;width:80%}.st2-day .st2-item small{display:none}.st2-day{min-height:134px}}
`
  style.textContent+=`
.st2-grip,.st2-top button[hidden]{display:none!important}
.st2-float[open]{position:fixed;margin:0;inset:auto;width:min(398px,98vw);height:min(580px,90vh);padding:14px}
.st2-float[open]::backdrop{background:transparent;backdrop-filter:none}
.st2-float .st2-grip{display:block!important;cursor:grab;touch-action:none;text-align:center;font-size:11px;opacity:.75;padding:6px}
.st2-cards[data-layout="2"]{grid-auto-rows:auto;align-content:start}
.st2-day{min-height:clamp(97px,13vh,124px)}
.st2-day .st2-item{top:calc(22px + 13px * var(--k));min-height:58px}
@media(max-width:520px){.st2-panel{padding:9px;gap:5px!important;width:98vw;height:93vh}.st2-panel button{padding:6px 7px}.st2-cards{padding:3px}.st2-day button:not(.st2-item){font-size:10px;padding:2px}.st2-day{min-height:126px}.st2-day .st2-item{top:calc(38px + 12px * var(--k))}.st2-day.spread .st2-item{top:auto}.st2-trigger{min-width:46px!important}}
`
  style.textContent+=`.st2-cards[data-layout="2"] .st2-day:not(.spread) .st2-deep{display:none}
.st2-cards[data-layout="2"] .st2-day.spread{grid-column:1/-1;display:grid;grid-template-columns:repeat(auto-fill,minmax(156px,1fr));align-items:start;gap:7px;background:#a1896612;padding:10px;border-radius:14px}
.st2-day.spread>small{grid-column:1/-1}.st2-day.spread button:not(.st2-item){position:absolute;right:12px;top:9px}
.st2-cards[data-layout="2"] .st2-day.spread .st2-item{inset:auto;padding:9px;width:100%}
.st2-cards[data-layout="2"] .spread .st2-item b{-webkit-line-clamp:4}
.st2-cards[data-layout="0"]{grid-template-columns:repeat(auto-fit,minmax(min(355px,100%),1fr))}
.st2-cluster{align-content:start;position:relative;gap:22px;background:radial-gradient(circle at center,#a3845622,transparent 73%) 0 0/100% 360px}
.st2-cluster strong{position:sticky;top:0;z-index:2;justify-self:center;padding:6px 18px;border-radius:50px;background:var(--paper,#faf7ef);box-shadow:0 0 0 1px #a2896133}
.st2-cluster .st2-item{position:relative;translate:calc(cos(var(--angle))*var(--radius)) calc(sin(var(--angle))*var(--radius));border-radius:22px}
.st2-cluster .st2-item:before{content:'';position:absolute;top:50%;width:20px;height:1px;background:#96866066;left:-20px}
.st2-cluster .st2-item:nth-child(even):before{left:auto;right:-20px}
`
  style.textContent+=`
.st2-cards[data-layout="0"]{grid-template-columns:repeat(auto-fit,minmax(min(448px,100%),1fr));gap:12px}
.st5-galaxy{position:relative;height:424px;isolation:isolate;background:radial-gradient(ellipse at center,#a7906420,transparent 70%)}
.st5-galaxy svg{position:absolute;inset:0;width:100%;height:100%;z-index:-1;stroke:#94754866;stroke-width:.28;fill:none;stroke-dasharray:1 1}
.st5-galaxy strong{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);background:var(--paper,#f9f6ed);white-space:nowrap;box-shadow:0 0 0 1px #a9937540,0 4px 17px #6c552111;padding:6px 14px;border-radius:32px;font:500 12px system-ui}
.st2-cards[data-layout="0"] .st5-galaxy .st2-item{position:absolute;left:calc(var(--sx) - 15%);top:calc(var(--sy) - 29px);transform:none;width:30%;min-height:58px;gap:4px;padding:9px 10px;border-radius:16px;background:var(--paper,#f8f4ea);box-shadow:0 4px 12px #7a56360c}
.st5-galaxy .st2-item small:first-child{display:none}.st5-galaxy .st2-item small{white-space:nowrap;overflow:hidden}
.st5-galaxy .st2-item:hover{outline:1px solid var(--accent,#a67c42)}
`
  style.textContent+=`.st2-panel .st2-aux{flex-wrap:wrap;gap:6px 12px;font-size:12px}
.st5-layout,.st5-pages{display:flex;align-items:center;gap:4px}
.st5-layout{border-radius:13px;background:#9c846317;padding:3px}
.st2-panel .st5-layout button{background:transparent}
.st2-panel .st5-layout button[aria-pressed=true]{background:var(--paper,#faf8f3);box-shadow:0 1px 4px #35271a23}
.st5-layout button[aria-pressed=true]:before{content:'• ';color:var(--accent,#996548)}
.st5-pages span{font-variant-numeric:tabular-nums;min-width:42px;text-align:center}
.st2-panel button:disabled{opacity:.4}
.st2-cards[data-layout="2"].st5-slant{display:block;overflow:auto;padding:0;position:relative}
.st5-deck{position:relative;height:100%;min-height:300px;isolation:isolate;overflow:hidden;--pw:clamp(60px,11cqw,102px);--ph:clamp(76px,14cqw,125px);background:linear-gradient(130deg,#b3945806,transparent)}
.st5-plate{position:absolute;inset:3px 4% 25px;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));grid-template-rows:24px repeat(var(--weeks),1fr);color:inherit}
.st5-plate>*{justify-self:start;align-self:start;font:11px ui-monospace,monospace;opacity:.46;padding:5px}
.st2-panel .st5-plate button{font:11px ui-monospace,monospace;padding:5px;background:none;opacity:.87;text-decoration:underline;text-underline-offset:4px;text-decoration-color:#ae8d5e60}
.st2-panel .st5-plate button:hover{background:#a98f6822}
.st2-cards[data-layout="2"] .st5-deck>.st2-item{position:absolute;top:calc(10% + (78% - var(--ph))*var(--t));left:calc(12% + (76% - var(--pw))*var(--t));width:var(--pw);height:var(--ph);min-height:0;overflow:hidden;display:flex;justify-content:space-between;gap:2px;box-sizing:border-box;padding:8px;z-index:var(--layer);background:linear-gradient(145deg,#ffffff5c,transparent 50%),var(--tone);border:2px solid #fffdf7;color:#343833;border-radius:2px;box-shadow:0 3px 8px #2e261a24,0 0 0 .5px #41372f30;translate:var(--dx,0px) 0;transform-origin:center}
.st5-deck .st2-item:before{content:attr(data-number);font:9px ui-monospace,monospace;letter-spacing:.05em}
.st5-deck .st2-item:after{content:attr(data-stamp);font:italic 26px Georgia,serif;text-align:right;line-height:1;border-top:1px solid #39363036;padding-top:4px}
.st5-deck .st2-item b{white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;font:600 11px/1.4 system-ui}
.st5-deck .st2-item small{display:none}
body[data-power=ac] .st5-deck .st2-item{transition:translate .2s ease,scale .21s ease}
.st2-cards[data-layout="2"] .st5-deck>.st5-pick{translate:0 -18px;scale:1.08;z-index:80;box-shadow:0 8px 20px #39291630}
.st5-caption{position:absolute;bottom:4px;inset-inline:6%;text-align:center;font-size:12px;text-overflow:ellipsis;white-space:nowrap;overflow:hidden}
@media(max-width:520px){.st2-panel .st2-aux{gap:3px 6px}.st5-deck{--pw:64px;--ph:85px}.st5-deck .st2-item:after{font-size:18px}.st5-deck .st2-item b{font-size:10px}}
@media(prefers-reduced-motion:reduce){body[data-power=ac] .st5-deck .st2-item{transition:none}}
`
  style.textContent+=`
  .st5-skeleton{position:absolute;inset:14% 12% auto 15%;height:36%;pointer-events:none;opacity:.68;background:linear-gradient(90deg,#95847022 55%,transparent 55%) 0 0/100% 11px no-repeat,linear-gradient(90deg,#95847016 86%,transparent 86%) 0 38px/100% 8px no-repeat,linear-gradient(90deg,#95847016 72%,transparent 72%) 0 62px/100% 8px no-repeat,linear-gradient(90deg,#95847016 77%,transparent 77%) 0 86px/100% 8px no-repeat;border-radius:6px}
  .st5-skeleton span{display:block;margin-top:116px;font-size:12px}
  body[data-power=ac] .st5-skeleton{animation:st5-load 1.1s ease-in-out alternate infinite}
  @keyframes st5-load{to{opacity:.4}}
  @media(prefers-reduced-motion:reduce){body[data-power=ac] .st5-skeleton{animation:none}}
  `
  document.head.append(style)
  const host=document.querySelector('main')
  if(host&&!document.querySelector('article.msg')&&safe()){
   const loading=make('div',null,'st5-skeleton');loading.append(make('span','正在恢复会话…'));host.append(loading)
   const stop=()=>{watch.disconnect();loading.remove()}
   const watch=new MutationObserver(()=>{if(!safe()||host.querySelector('article.msg,#body .empty'))stop()})
   watch.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});setTimeout(stop,2200)
  }
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init()
})()
;(()=>{
 const init=()=>{
 const trigger=document.querySelector('.st2-trigger')
 if(!trigger)return
 const create=(tag,txt='')=>{const el=document.createElement(tag);el.textContent=txt;return el}
 const safe=()=>!document.hidden&&!document.body.matches('.locked,.protected,.mini')&&!document.querySelector('.privacy-shield:not([hidden])')
 const list=()=>Array.from(document.querySelectorAll('article.msg')).filter(el=>el.getClientRects().length&&el.message?.body&&!el.message.privateNote&&!el.message.hidden&&!el.message.incognito&&!el.message.private)
 const open=create('button','研读');open.className='st2-trigger';trigger.after(open)
 const narrow=matchMedia('(max-width:520px)')
 const locate=()=>{const footer=document.querySelector('aside footer')
  if(narrow.matches&&footer)footer.prepend(trigger,open)
  else document.querySelector('#collapse').after(trigger,open)}
 locate();narrow.addEventListener('change',locate)
 const sheet=create('dialog');sheet.className='st2-panel st2-read';document.body.append(sheet)
 const drafts=new Map(),clips=new Map()
 const request=async data=>{
  const r=await fetch('/api/studio-shelf',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+window.__HUDCHAT_SHIM__.token},body:JSON.stringify(data)})
  if(!r.ok)throw new Error(String(r.status))
  return r.json()
 }
 let pending=Promise.resolve(),opening=false
 async function restore(id){
  await pending
  const [doc,stash]=await Promise.all(['draft/'+id,'stash'].map(id=>request({id,op:'get'})))
  if(!safe()||key()!==id)return null
  const [a='',b='',history=[],last=0]=doc.value||[]
  drafts.set(id,[a,b]);branch=last===1?1:0
  clips.clear();for(const c of stash.value||[])clips.set(c.uid,c)
  return {doc,stash,history}
 }

 let session='',observer,ime=false,source,branch=0,undo=[]
 const title=()=>document.querySelector('#heading b')?.textContent||'当前会话'
 const key=()=>typeof current!=='undefined'&&current?.id?current.id:''
 function clear(){drafts.clear();clips.clear();undo=[];session='';if(sheet.open)sheet.close();sheet.replaceChildren()}
 const guard=()=>{if(document.body.matches('.locked,.protected,.mini')||document.querySelector('.privacy-shield:not([hidden])'))clear();else if(sheet.open&&session!==key())sheet.close()}
 new MutationObserver(guard).observe(document.body,{attributes:true,attributeFilter:['class']})
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&sheet.open)sheet.close();else guard()})
 window.addEventListener('pagehide',clear)
 sheet.onclose=()=>{if(sheet.dataset.parked)return;delete sheet.dataset.composing;observer?.disconnect();sheet.replaceChildren();source=null;ime=false;undo=[]}
 open.onclick=async()=>{
 if(!safe()||!key()||sheet.open||opening)return
 opening=true;let loaded
 try{loaded=await restore(key())}catch{open.textContent='读取失败 · 重试';return}finally{opening=false}
 if(!loaded||!safe())return
 open.textContent='研读' 
 session=key();source=list();const id=session
 const top=create('div'),main=create('section'),bottom=create('div'),status=create('small'),input=create('textarea'),tools=create('div'),pair=[create('select'),create('select')]
 top.className=bottom.className=tools.className='st2-top';main.className='st2-text'
 const btn=(parent,t,f)=>{let b=create('button',t);b.onclick=()=>{if(!safe()||key()!==id)return guard();if(!ime)f()};parent.append(b);return b}
 const text=m=>String(m.body||'')
 const name=(m,i)=>[i+1,m.model||m.who||m.role,text(m).slice(0,18)].join(' · ')
 const fill=()=>pair.forEach((sel,j)=>{const old=sel.value;sel.replaceChildren();source.forEach((el,i)=>sel.add(new Option(name(el.message,i),String(i))));sel.value=old||String(Math.max(0,source.length-2+j))})
 const paragraph=(i,other)=>{
  const el=source[i];if(!el)return create('p','当前没有可读正文')
  const m=el.message,article=create('article'),nav=create('div');nav.className='st2-top'
  btn(nav,'定位原文',()=>{if(!el.isConnected||!list().includes(el)){status.textContent='原文已更新，请重新打开研读';return}sheet.close();el.scrollIntoView({block:'center'})})
  btn(nav,'暂存片段',()=>{if(clips.size>=50){status.textContent='暂存已满，请先移除片段';return}const uid=crypto.randomUUID();clips.set(uid,{uid,title:title(),body:text(m),label:name(m,i)});persist(true)})
  article.append(create('h4',name(m,i)),nav)
  const common=new Set(other?.split(/\n+/).map(x=>x.trim()))
  for(const x of text(m).split(/\n+/)){const p=create('p',x);if(other!==undefined&&!common.has(x.trim()))p.className='changed';article.append(p);if(p.className==='changed')btn(article,'采纳此段',()=>adopt(x+'\n'))}
  for(const f of m.files||[])article.append(create('small','附件 · '+(f.name||f.title||'请在原文查看')))
  return article
 }
 const show=(compare=false)=>{main.classList.toggle('two',compare);main.replaceChildren();pair[0].hidden=!compare
  if(compare)main.append(paragraph(+pair[0].value,source[+pair[1].value]?.message.body))
  main.append(paragraph(+pair[1].value,compare?source[+pair[0].value]?.message.body:undefined));main.scrollTop=0}
 fill();pair.forEach(el=>el.onchange=()=>show(!pair[0].hidden))
 btn(top,'专注阅读',()=>show());btn(top,'逐段对照',()=>show(true))
 btn(top,'暂存',()=>{main.classList.remove('two');main.replaceChildren()
  if(!clips.size)main.append(create('p','暂存的片段会保存在本机，可跨会话取用。'))
  for(const [m,c] of clips){const card=create('article');card.append(create('h4',c.title+' ／ '+c.label),create('p',c.body));btn(card,'加入当前草稿',()=>{undo.push([branch,input.value]);input.value+=(input.value?'\n':'')+c.body;save()});btn(card,'移除',()=>{clips.delete(m);card.remove();persist(true)});main.append(card)}
 })
 const inbox=btn(top,'检查新稿',()=>{source=list();fill();pair[1].value=String(source.length-1);show();inbox.textContent='检查新稿'})
 btn(top,'关闭 ×',()=>sheet.close())
 const {doc,stash,history}=loaded
 const info=()=>status.textContent='稿 '+(branch?'B':'A')+' · 已保存在本机'
 const persist=(isClip=false)=>{
  const target=isClip?stash:doc
  const snapshot=isClip?[...clips.values()]:[...drafts.get(id),history.slice(),branch]
  status.textContent='正在保存…'
  pending=pending.then(async()=>{
   const saved=await request({id:isClip?'stash':'draft/'+id,op:'put',value:snapshot,rev:target.rev})
   target.rev=saved.rev
   if(status.isConnected)info()
  }).catch(e=>{status.textContent=e.message==='409'?'另一窗口已更新，请保留本稿再重开':'未保存，请保留本稿';status.style.color='var(--accent)'})
 }
 const save=()=>{drafts.get(id)[branch]=input.value;if(!ime)persist()}
 const choose=i=>{branch=i;input.value=drafts.get(id)[branch];info()}
 const remember=()=>{
  const text=input.value
  if(text&&history[0]?.text!==text)history.unshift({branch,text,time:Date.now()})
  history.splice(18)
 }
 function adopt(value){
  if(!value)return
  remember();undo.push([branch,input.value])
  input.setRangeText(value,input.selectionStart,input.selectionEnd,'end');save();input.focus()
 }
 btn(bottom,'留版',()=>{remember();save()})
 btn(bottom,'历史',()=>{
  main.classList.remove('two');main.replaceChildren()
  if(!history.length)main.append(create('p','点击「留版」保存当前稿件，最多保留 18 版。'))
  for(const entry of history){
    const item=create('article');item.append(create('h4',(entry.branch?'B':'A')+' · '+new Date(entry.time).toLocaleString()),create('p',entry.text))
    btn(item,'恢复到当前稿',()=>{remember();undo.push([branch,input.value]);input.value=entry.text;save()})
    btn(item,'删除此版',()=>{const i=history.indexOf(entry);if(i>=0)history.splice(i,1);item.remove();save()})
    main.append(item)
  }
 })
 btn(top,'按议题',()=>{
  main.classList.remove('two');main.replaceChildren();pair[0].hidden=false
  const groups=new Map()
  for(const [i,sel] of pair.entries()){
   let subject='正文'
   for(const line of String(source[+sel.value]?.message?.body||'').split(/\n+/)){
    const m=line.match(/^\s*(?:#{1,6}\s+|\*\*|[一二三四五六七八九十\d]+[.、)）]\s*)(.{1,48}?)(?:\*\*)?\s*$/)
    if(m){subject=m[1].replace(/[：:]$/,'');continue}
    if(!groups.has(subject))groups.set(subject,[[],[]])
    groups.get(subject)[i].push(line)
   }
  }
  for(const [subject,sides] of groups){
   main.append(create('h4',subject))
   for(const [i,lines] of sides.entries()){
    const row=create('article');row.append(create('small',i?'右稿':'左稿'),create('p',lines.join('\n')||'本稿未覆盖'))
    if(lines.length)btn(row,'采纳本节',()=>adopt(subject+'\n'+lines.join('\n')+'\n'))
    main.append(row)
   }
  }
 })
 input.addEventListener('compositionstart',()=>{ime=true;sheet.dataset.composing='1'});input.addEventListener('compositionend',()=>{ime=false;delete sheet.dataset.composing;save()});input.oninput=save;input.placeholder='写下取舍或整理草稿，不会自动发送'
 sheet.oncancel=e=>{if(ime)e.preventDefault()}
 btn(bottom,'草稿 A',()=>choose(0));btn(bottom,'草稿 B',()=>choose(1));btn(bottom,'复制到另一稿',()=>{undo.push([1-branch,drafts.get(id)[1-branch]]);drafts.get(id)[1-branch]=input.value;choose(1-branch);save()})
 btn(bottom,'撤回替换',()=>{if(undo.length){let [i,v]=undo.pop();drafts.get(id)[i]=v;choose(i);save()}})
 bottom.append(status);tools.append(...pair)
 sheet.append(top,tools,main,bottom,input);choose(branch);show();sheet.showModal()
 observer=new MutationObserver(()=>{guard();if(!sheet.open)return;let n=list().length-source.length;if(n>0)inbox.textContent='新稿 ＋'+n})
 observer.observe(document.querySelector('main')||document.body,{subtree:true,childList:true})
 }
 const css=create('style',`.st2-read .st2-text{overflow:auto;flex:1;min-height:80px}.st2-text.two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.st2-read article{max-width:72ch;margin:0 auto;min-width:0;overflow-wrap:anywhere}.st2-read p{font:15px/1.85 system-ui;white-space:pre-wrap;user-select:text}.st2-read .changed{background:#cd9d4620;border-left:2px solid #c08c43;padding-left:8px}.st2-read select{max-width:48%;color:inherit;background:var(--paper);padding:5px}.st2-read textarea{font:14px/1.6 system-ui;resize:vertical;min-height:74px;color:inherit;background:#9783680a;border:1px solid #97836855;padding:10px;border-radius:12px}.st2-read small{align-self:center}.st2-read .st2-top button:last-child{margin-left:0}@media(max-width:580px){.st2-text.two{display:block}}`)
 document.head.append(css)
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init()
})()
;window.addEventListener('keydown',e=>{
 if(e.key!=='Escape')return
 const dlg=document.querySelector('dialog.st2-panel[open]')
 if(!dlg)return
 e.stopPropagation()
 if(e.isComposing||e.keyCode===229||dlg.dataset.composing){e.preventDefault();return}
 e.preventDefault()
 if(dlg.dispatchEvent(new Event('cancel',{cancelable:true})))dlg.close()
},true)

;(()=>{
 const init=()=>{
  const allowed=()=>document.body.dataset.power==='ac'&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&!document.hidden
  for(const dlg of document.querySelectorAll('.st2-panel')){
   const reader=dlg.classList.contains('st2-read')
   const trigger=document.querySelectorAll('.st2-trigger')[reader?1:0]
   if(!trigger)continue;trigger.setAttribute('aria-label',trigger.textContent)
   let parked=false,busy=false,anim
   const run=async reverse=>{
    if(!allowed())return
    const r=dlg.getBoundingClientRect(),t=trigger.getBoundingClientRect()
    if(!t.width||!r.width)return
    const dx=t.x+t.width/2-r.x-r.width/2,dy=t.y+t.height/2-r.y-r.height/2
    const states=Array.from({length:21},(_,index)=>{
      const t=index/20
      const height=1-.97*t*t
      const tip=(1-height)*r.height/2
      const shift=dy*t+(dy<0?-tip:tip)*(1-t)
      const sides=[]
      for(let k=0;k<=20;k++){
       const y=k/20,v=dy<0?1-y:y
       const bend=v*v*(3-2*v)
       const neck=Math.max(0,Math.min(1,t*(.75+1.4*bend)+.25*t*t))
       sides.push([48*neck*neck*(3-2*neck),100*y])
      }
      const poly=sides.map(([x,y])=>x+'% '+y+'%').concat(sides.reverse().map(([x,y])=>(100-x)+'% '+y+'%'))
      return {transform:'translate3d('+dx*t*t+'px,'+shift+'px,0) scale(1,'+height+')',clipPath:'polygon('+poly.join(',')+')',opacity:Math.min(1,(1-t)*8),offset:t}
    })
    anim=dlg.animate(states,{duration:390,direction:reverse?'reverse':'normal',easing:'cubic-bezier(.38,.02,.22,1)'})
    try{await anim.finished}catch{}
   }
   function mount(){
    const bar=dlg.querySelector('.st2-top')
    if(!bar||bar.querySelector('.st5-min'))return
    const shrink=document.createElement('button')
    shrink.className='st5-min';shrink.textContent='收起';shrink.title='缩回入口，保留当前位置';shrink.setAttribute('aria-label','缩回入口')
    bar.append(shrink)
    shrink.onclick=async()=>{
     if(busy||dlg.dataset.composing)return
     busy=true;await run(false);busy=false
     if(!dlg.open||document.body.matches('.locked,.protected'))return
     parked=true
     if(reader)dlg.dataset.st5Session=typeof current!=='undefined'?current?.id||'':''
     dlg.dataset.parked='1';trigger.dataset.parked='1';dlg.close()
    }
   }
   const discard=()=>{
    if(!parked)return
    parked=false;delete dlg.dataset.parked;delete trigger.dataset.parked
    dlg.onclose?.()
   }
   trigger.addEventListener('click',e=>{
    if(!parked)return
    if(document.body.matches('.locked,.protected')||(reader&&dlg.dataset.st5Session!==current?.id)){discard();return}
    e.stopImmediatePropagation();parked=false;delete dlg.dataset.parked;delete trigger.dataset.parked
    dlg.showModal();run(true)
   },true)
   dlg.addEventListener('close',e=>{if(parked)e.stopImmediatePropagation();anim?.cancel()},true)
   new MutationObserver(()=>{if(document.body.matches('.locked,.protected'))discard()}).observe(document.body,{attributes:true,attributeFilter:['class']})
   new MutationObserver(mount).observe(dlg,{childList:true})
   mount()
  }
  const css=document.createElement('style');css.textContent='.st2-trigger[data-parked]::after{content:" •";color:var(--accent,#956436)}.st2-top .st5-min{margin-left:0!important;min-width:29px}.st2-panel::backdrop{transition:background .22s}'
  document.head.append(css)
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init()
})()

/* ALMA-STUDIO-2:END */

;(()=>{
const styles=document.createElement('style')
styles.textContent=`
#round-open{display:inline-flex;align-items:center;gap:6px;white-space:nowrap;color:#31756a;flex:none;padding:5px 10px;border-radius:18px;background:#75a69722;border:1px solid #63958a44;cursor:pointer}
#round-open:before{content:'';width:7px;height:7px;background:#488377;box-shadow:4px -3px #d29257;border-radius:50%;margin-right:3px}
#round{--ink:#242823;--dim:#666c65;--a:#306e62;--line:#80795635;--paper:#f9f7f0;--tile:#fffefa;color:var(--ink);background:var(--bg,var(--paper));border:1px solid var(--line);border-radius:22px;width:min(760px,96vw);max-width:none;height:min(820px,95vh);max-height:none;margin:auto;padding:0;box-shadow:0 12px 60px #29251625;font:14px/1.6 -apple-system,BlinkMacSystemFont,sans-serif;text-align:start}
#round[open]{display:flex;flex-direction:column;animation:round-in .28s cubic-bezier(.2,.8,.25,1)}
#round::backdrop{background:#28241e40;backdrop-filter:blur(5px)}
#round *{box-sizing:border-box;overflow-wrap:anywhere;white-space:normal}
#round .rr{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
#round .head{padding:14px 20px;border-bottom:1px solid var(--line)}
#round .main{overflow:auto;flex:1;padding:16px 22px 32px;scrollbar-width:thin}
#round button,#round select,#round textarea{color:inherit;font:inherit;border:1px solid var(--line);background:var(--tile);border-radius:12px;padding:7px 12px;height:auto;max-width:100%;cursor:pointer}
#round button:hover{border-color:var(--a)}#round button:disabled{opacity:.5}
#round .go{background:#306e62;color:#fff}#round textarea{display:block;width:100%;resize:vertical;cursor:text;margin:8px 0;white-space:pre-wrap}
#round h3{font:600 17px/1.45 -apple-system,sans-serif;margin:14px 0 8px;color:inherit}
#round .muted{font-size:12px;color:var(--dim);margin:6px 0}
#round .card{background:var(--tile);padding:12px 16px;border-radius:15px;margin:8px 0;border:1px solid var(--line)}
#round .text{white-space:pre-wrap;line-height:1.76;margin:4px 0}
#round .by{color:var(--a);font-weight:600;font-size:13px}
#round .head{background:var(--tile)}#round .head strong{font-size:16px}#round .head>.rr+.rr{margin-top:9px}#round .head button{border-radius:30px;font-size:13px}
#round .by:not(:empty):before{display:inline-block;content:'';width:7px;height:7px;border-radius:3px;background:currentColor;margin-right:7px}
#round .card[data-member="1"] .by{color:#b96b3c}
#round .card[data-member="2"] .by{color:#8276aa}
#round .card[data-member="3"] .by{color:#6183a8}
#round .stamp{margin-left:auto;font:12px ui-monospace,monospace;color:var(--dim)}
#round .track{height:4px;border-radius:3px;background:var(--line);margin:12px 0}
#round .track div{height:100%;background:var(--a);transition:width .35s}
#round .warn{color:#ab522c;padding:0 20px}
#round .result{background:#669b8618;border-color:#65968777}
#round .rr>select{flex:1;min-width:135px}
@keyframes round-in{from{opacity:0;transform:translateY(12px) scale(.985)}}
@media(prefers-reduced-motion:reduce){#round[open]{animation:none}}
#round .card {min-width:0;overflow-wrap:anywhere}
#round h3{font-size:16px;line-height:1.58}
#round input[type=search]{font:inherit;color:var(--ink);min-width:105px;flex:1;border-radius:12px;padding:7px 10px;border:1px solid var(--line);background:var(--paper)}
#round label input{vertical-align:middle;accent-color:var(--a)}
#round summary{cursor:pointer;padding:5px 0;color:var(--a);font-size:13px;list-style-position:inside}
#round summary:hover{text-decoration:underline}
#round details{min-width:0;margin-block:6px}
#round summary:focus-visible,#round button:focus-visible{outline:2px solid var(--a);outline-offset:3px}
#round .answer{display:block;text-align:start;line-height:1.56;font-size:14px;margin:8px 0;width:100%;padding:11px 14px;background:var(--tile);transition:transform .18s ease,border-color .17s}
#round .answer:hover{transform:translateX(2px);border-color:var(--a)}
#round .answer:active{transform:scale(.99)}
#round .caution,#round .status{color:#b06d35}
#round .seat{border:1px solid var(--line);padding:3px 9px;border-radius:16px;font-size:12px}
#round .rr{min-width:0}
#round .rr >*{min-width:0;max-width:100%}
#round code.stamp{margin:4px 0 auto;user-select:text;cursor:text}
#round .stamp{font-size:11px;letter-spacing:.015em}
#round .card .rr:has(code) details{margin-left:auto}
#round .card .rr:has(code) summary{font-size:11px;color:var(--dim)}
#round .titleblock{margin-bottom:14px}
#round .titleblock h3{margin:3px 0 9px}
#round strong{font-weight:600}
#round .rr>select{max-width:100%}
@media(max-width:490px){
 #round{width:97vw}
 #round .head,#round .main{padding:11px 13px}
 #round .card{padding:10px 12px}
 #round .head strong{font-size:14px}
 #round .rr{gap:5px}
 #round .titleblock .track{margin:7px 0;height:2px}
 #round .ballot h3{margin:4px 0 9px}
 #round .answer{padding:8px 10px;font-size:13px}
 #round .titleblock{margin-bottom:6px}
}
@media(prefers-reduced-motion:reduce){#round .answer,#round .track div{transform:none!important;transition:none!important}}
#round [hidden]{display:none!important}
#round .early:empty{display:none}
#round .early{padding:13px 15px 9px;border:1px solid color-mix(in srgb,var(--a) 26%,var(--tile));border-radius:16px;background:linear-gradient(112deg,color-mix(in srgb,var(--a) 6%,var(--tile)),var(--tile));margin:3px 0 14px}
#round .early .rr{justify-content:space-between;align-items:center}
#round .early details{padding:5px 0;border-top:1px solid var(--line)}
#round .early summary{display:flex;gap:11px;align-items:baseline;text-decoration:none;line-height:1.68;font-size:14px;color:var(--ink)}
#round .early summary::-webkit-details-marker{display:none}
#round .early summary:after{content:'+';font:18px/1 ui-rounded,system-ui;color:var(--a);margin-left:auto}
#round .early details[open]>summary:after{content:'−'}
#round .early summary .key{color:var(--a);font-weight:600;font-size:12px;flex:none}
#round .early summary .excerpt{min-width:0}
#round .early .text{max-height:42vh;overflow:auto;overscroll-behavior:contain;border-radius:8px;padding:8px 12px;background:var(--paper);font-size:14px}
#round .argument{padding:0 0 10px 12px;margin:10px 0 14px;border-left:2px solid var(--line)}
#round .argument>div{line-height:1.65}
#round .argument .text{max-height:45vh;overflow:auto;overscroll-behavior:contain;padding:12px;background:var(--tile);border-radius:10px}
#round .argument .versus{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(235px,100%),1fr));gap:10px}
#round .argument [tabindex]:focus-visible,#round .early [tabindex]:focus-visible{outline:2px solid var(--a);outline-offset:1px}
#round .early summary:focus-visible{outline:2px solid var(--a)}
@media(max-width:530px){#round .early summary{display:grid;grid-template-columns:1fr auto;gap:2px}#round .early summary .excerpt{grid-column:1/-1;grid-row:2}#round .early summary:after{grid-area:1/2}#round .early{padding:10px 12px 6px}}
@media(prefers-reduced-motion:no-preference){#round .early details,#round .early details[open]>.text{animation:earlyIn .26s cubic-bezier(.2,.65,.32,1)}}
@keyframes earlyIn{from{opacity:0;transform:translateY(4px)}}
#round .duty-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(246px,100%),1fr));gap:9px}
#round .duty-grid:empty,#round .duty-meet:empty{display:none}
#round .duty{padding:13px;border-radius:15px;background:var(--tile);border:1px solid var(--line);transition:background .22s,border-color .22s}
#round .duty .rr{justify-content:space-between;align-items:flex-start}
#round .duty .jobstate{color:var(--dim);font-size:12px;line-height:1.56}
#round .duty.arrived{border-color:color-mix(in srgb,var(--a) 35%,transparent)}
#round .duty.arrived .jobstate{color:var(--a)}
#round .duty.gap .jobstate{color:#b45d38}
#round .duty .agent{display:block;margin:6px 0;font-size:13px;font-weight:600}
#round .duty .jobq{font-size:14px;line-height:1.62}
#round .duty-meet{padding:9px 12px;margin:10px 0;border-radius:12px;font-size:13px;background:var(--tile);color:var(--dim)}
#round .duty-meet.arrived{color:var(--a);background:#63958a13}
@media(prefers-reduced-motion:reduce){#round .duty{transition:none}}
body[data-theme=dark] #round{--ink:#eee9de;--dim:#bdb8ae;--tile:#2e312f;--paper:#232522;--line:#dfd9c933;--a:#8fc8b9}
`
styles.textContent+="body.studio #round{--tile:var(--pill);--a:var(--accent);--ink:var(--text);--dim:var(--mute);--paper:var(--bg);--line:var(--edge);font-family:var(--ui-font,-apple-system),sans-serif}\n#round .lensTabs{display:flex;padding:3px;background:var(--shade,#8881);border-radius:24px;margin-top:10px;gap:2px}\n#round .lensTabs button{flex:1;border:none;background:transparent;padding:6px 4px;border-radius:20px;font-size:13px;min-width:0}\n#round .lensTabs button[aria-pressed=true],#round .lens button[aria-pressed=true]{background:var(--tile);color:var(--a);box-shadow:0 2px 7px #30231115;font-weight:600}\n#round .lens{padding:16px 20px 28px;overflow:auto;min-height:0;flex:1;container-type:inline-size}\n#round .lens .pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}\n#round .lens .leaf{min-width:0;padding:15px 17px;border-radius:17px;background:var(--tile);border:1px solid var(--line);position:relative}\n#round .lens .origin{background:color-mix(in srgb,var(--tone) 7%,var(--tile));border-color:color-mix(in srgb,var(--tone) 30%,transparent)}\n#round .lens select{width:100%;min-width:0;flex:1;text-overflow:ellipsis;font-size:13px}\n#round .lens button{font-size:13px;border-radius:18px;line-height:1.5}\n#round .lens .quoted{font:500 16px/1.72 Charter,var(--ui-font,-apple-system),sans-serif;white-space:pre-wrap;user-select:text;margin:10px 0}\n#round .lens .tone:before{content:\"\";display:inline-block;margin-right:7px;background:var(--tone);width:9px;height:9px;border-radius:4px}\n#round .lens .tone{font-size:13px;font-weight:650}\n#round .lens h3{margin:0 0 12px;font-size:17px}\n#round .lens .lineup{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0}\n#round .lens .lineup button{flex:auto;padding:7px 11px;background:transparent}\n#round .lens .lineup button[aria-pressed=true]{background:var(--tile);border-color:var(--a)}\n#round .lens .divider{margin:10px auto;text-align:center;font-size:12px;color:var(--dim)}\n#round .lens .rail{display:grid;grid-template-columns:70px 1fr;align-items:center;gap:12px;margin:15px 0 20px}\n#round .lens .dial{display:grid;place-items:center;border-radius:50%;aspect-ratio:1;background:radial-gradient(circle,var(--tile) 60%,transparent 62%),conic-gradient(var(--a) var(--angle),var(--line) 0);font:italic 24px Charter,Georgia,serif}\n#round .lens input[type=range]{width:100%;min-width:0;accent-color:var(--a);cursor:pointer;margin:9px 0}\n#round .lens .clockrow{padding:9px 0;display:grid;grid-template-columns:minmax(84px,1fr) minmax(55px,2fr) auto;gap:8px;align-items:center;font-size:12px}\n#round .lens .bar{position:relative;height:3px;background:var(--line);border-radius:3px}\n#round .lens .bar i{position:absolute;width:var(--length);background:var(--tone);height:3px;border-radius:3px}\n#round .lens .bar i:after{content:'';position:absolute;right:-3px;top:-2px;width:7px;height:7px;border-radius:50%;background:var(--tone)}\n#round .lens .full{padding:12px 13px;margin-top:9px;white-space:pre-wrap;max-height:43vh;overflow:auto;user-select:text;line-height:1.8;border-radius:12px;background:var(--bg);font-size:14px}\n#round .lens .chosen{margin-top:14px;border-radius:14px;background:color-mix(in srgb,var(--a) 8%,var(--tile));padding:13px 16px}\n#round .lens .chosen strong{display:block;margin-bottom:5px;color:var(--a)}\n#round .lens mark{background:color-mix(in srgb,#dfa74a 24%,transparent);color:inherit}\n#round .lens .stepper{display:flex;align-items:center;gap:6px;margin:10px 0}\n#round .lens .stepper button{padding:5px 10px}\n#round .lens .stepper select{width:0}\n#round .lens .stepper span{font-variant-numeric:tabular-nums}\n@container (max-width:485px){#round .lens .pair{grid-template-columns:minmax(0,1fr)}#round .lens .leaf{padding:12px 13px}#round .lens .quoted{font-size:15px}}\n@media(max-width:530px){#round .lens{padding:12px}#round .lensTabs{margin-top:6px}#round .lensTabs button{font-size:12px}#round .head{padding:10px 12px}}\n@media(prefers-reduced-motion:no-preference){body[data-power=ac] #round .lens:not([hidden]){animation:folioSlide .32s cubic-bezier(.22,.74,.22,1)}body[data-power=ac] #round .lens details[open] .full,body[data-power=ac] #round .lens .pair{animation:folioSlide .25s ease-out}body[data-power=ac] #round .lens button{transition:background .2s,transform .23s}body[data-power=ac] #round .lens button:active{transform:scale(.96)}}\n@keyframes folioSlide{from{opacity:.15;transform:translate3d(9px,5px,0)}to{opacity:1;transform:none}}\n#heading .sub:has(#round-open){display:flex;flex-wrap:wrap;gap:4px;align-items:center}#heading .lensOpen{border-radius:20px;font-size:12px;padding:4px 9px;white-space:nowrap;color:var(--accent);background:var(--shade);border:1px solid var(--edge)}\n#round .lens>details:first-child{float:right;max-width:100%;margin-bottom:7px}\n#round .lens>details:first-child[open]{float:none;padding:10px;background:var(--tile);border-radius:13px}\n#round .lens .stepper,#round .lens .lineup{clear:both}\n#round .lens .rail button{padding:5px 9px;font-size:12px}\n#round .lens .rail .rr{gap:4px}\n#round .lens .dial{font-size:clamp(15px,5cqw,22px)}\n#round .lens .chosen .leaf{margin-bottom:6px}\n@container (max-width:380px){#round .lens>details:first-child{float:none}#round .lens .rail{grid-template-columns:56px 1fr;gap:7px}}\n"
document.head.append(styles)
function el(root,tag,text='',cls=''){const n=document.createElement(tag);n.textContent=text;n.className=cls;root.append(n);return n}
function button(root,label,fn,cls=''){const b=el(root,'button',label,cls);b.type='button';b.onclick=async()=>{b.disabled=true;try{await fn()}catch(e){warn.textContent=e.message}finally{b.disabled=false}};return b}
const modal=document.createElement('dialog');modal.id='round';modal.setAttribute('aria-label','一起讨论')
let room='',timer,layout,latest='',generation=0,title='',warn,main,history,info
function valid(){return modal.open&&room===current?.id&&!document.body.matches('.locked,.protected')}
async function request(op,extra={}){
 const key=room
 const res=await fetch('/api/roundtable',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+window.__HUDCHAT_SHIM__.token},body:JSON.stringify({room,op,...extra})})
 if(key!==room||!valid())throw Error('群聊已切换')
 const data=await res.json()
 if(!res.ok||data.error)throw Error(data.error||'没有拿到回执，请先刷新核对，不要重复发送。')
 return data
}
function clear(){layout?.abort();clearTimeout(timer);generation++;main.replaceChildren();warn.textContent='';main.scrollTop=0;return generation}
const note=(p,s)=>el(p,'div',s,'muted'),row=p=>el(p,'div','','rr')
function input(root,hint,value=''){const t=el(root,'textarea');t.placeholder=hint;t.setAttribute('aria-label',hint);t.rows=3;t.maxLength=12000;t.value=value;return t}
function option(s,k,v){const o=el(s,'option',v);o.value=k;return o}
// Procedural signatures, in a shared 80-unit coordinate system.
function updateNativeDesk(desk,v){
 const posts=(v.posts||[]).filter(x=>!x.private&&!x.privateNote&&!x.outdated&&!x.withdrawn&&x.visibility!=='private')
 const active=v.state==='讨论中'
 const members=v.people.map((p,i)=>{
  const status=v.memberState?.[i]||'等待分工',job=v.plan?.units?.[i],ops=Object.values(v.workMetrics||v.ops||{}).filter(x=>x.i===i)
  const steps=[{key:0,name:'独立首稿',detail:job?.question||v.plan?.roles?.[i]||'等待分工'},{key:1,name:'交叉复核',detail:v.agenda?.ask?.find(x=>x.i===i)?.question||'各方首稿收齐后开始'}]
  if(ops.some(o=>o.stage===2)||posts.some(x=>x.i===i&&x.stage===2))steps.push({key:2,name:'定向回应',detail:'回答本轮追问'})
  for(const x of steps)x.done=posts.some(o=>o.i===i&&o.stage===x.key)
  return {id:p.id,name:p.name,state:active?status:v.state,active:active&&ops.some(x=>['sent','submitted','waiting'].includes(x.state)),steps}
 })
 if(v.coordinator&&!v.people.some(x=>x.id&&x.id===v.coordinator.id))members.push({id:v.coordinator.id,name:v.coordinator.name||'协调员',state:active?v.memberState?.[-1]||'等待汇合':v.state,active:active&&[-1,3].includes(v.stage),steps:[{key:0,name:'拆分问题',detail:'明确共同目标',done:!!v.plan},{key:1,name:'汇总',detail:'保留不同意见',done:posts.some(p=>p.stage===3)}]})
 const projected=Array.isArray(v.boardMembers)?v.boardMembers.map(m=>({...m,
  steps:m.steps.map(s=>({...s,detail:members[m.sourceIndex<0?v.people.length:m.sourceIndex]?.steps.find(old=>old.name===s.name)?.detail||s.detail}))
 })):members
 desk.update(v.id,projected,{scope:room,posts,ops:v.workMetrics||v.ops,active,coord:v.coordinator?.id,size:v.people.length,open:(post,button)=>{
  const list=posts.filter(cleanPosts),idx=list.indexOf(post)
  if(idx>=0&&valid()&&snapshot?.id===v.id&&window.folioOriginal)window.folioOriginal(list.map(x=>({...x,name:x.i<0?v.coordinator?.name:v.people[x.i]?.name,stage:phaseName(x.stage)})),idx,button)
 }})
}


styles.textContent+=".orbitDesk .odHeader{flex-wrap:wrap;gap:7px}\n.orbitDesk .ovShell[hidden]{display:none!important}\n.orbitDesk .ovShell{--ovline:color-mix(in srgb,currentColor 14%,transparent);--ovfog:color-mix(in srgb,currentColor 5%,transparent);border-radius:20px;border:1px solid var(--ovline);background:linear-gradient(130deg,#fff3d709,transparent),var(--ovfog);margin:0 0 14px;isolation:isolate;box-shadow:inset 0 1px #fff1,0 10px 26px #1009070d;overflow:hidden;transform-origin:50% 50%;color:inherit}\n.orbitDesk button.ovKey,.orbitDesk .ovShell button{display:inline-flex;align-items:center;justify-content:center;margin:0;height:auto;font:inherit;font-size:12px;line-height:1.5;min-width:0;padding:6px 11px;border-radius:20px;background:transparent;border:0;color:inherit;cursor:pointer;box-shadow:none;white-space:normal}\n.orbitDesk button.ovKey{border:1px solid color-mix(in srgb,currentColor 20%,transparent);gap:5px}\n.orbitDesk button.ovKey:before{content:'';width:12px;height:9px;box-shadow:inset 0 0 0 1.4px;border-radius:3px;transform:rotate(-10deg);border-bottom:2px double currentColor}\n.orbitDesk button.ovKey[aria-expanded=true],.orbitDesk button.ovMode[aria-pressed=true]{color:var(--bg,#332c24);background:var(--text,#f2e9d9);font-weight:600}\n.orbitDesk .ovTop,.orbitDesk .ovMeta,.orbitDesk .ovTabs{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}\n.orbitDesk .ovTop{padding:10px 13px;justify-content:space-between;border-bottom:1px solid var(--ovline)}\n.orbitDesk .ovTabs{padding:3px;border:1px solid var(--ovline);border-radius:22px;gap:2px}\n.orbitDesk .ovMeta strong{font-size:13px;overflow-wrap:anywhere}\n.orbitDesk .ovStatus{color:var(--tone,inherit);font-size:11.5px;margin-left:auto}\n.orbitDesk .ovDim{color:var(--odDim);font-size:11.5px}\n.orbitDesk .ovStage{max-height:380px;overflow:auto;overscroll-behavior:contain}\n.orbitDesk .ovMap{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(213px,100%),1fr));gap:8px;padding:12px}\n.orbitDesk .ovLane{min-width:0;padding:12px;border-radius:14px;border:1px solid var(--ovline);background:linear-gradient(110deg,color-mix(in srgb,var(--tone) 9%,transparent),transparent 70%),var(--ovfog)}\n.orbitDesk .ovLane>.ovMeta{padding:0 2px 6px}\n.orbitDesk button.ovStep{display:grid!important;width:100%;grid-template-columns:14px auto 1fr;justify-items:start;align-items:center;gap:6px;padding:6px 3px;text-align:left;border-radius:8px}\n.orbitDesk .ovStep .ovDim{justify-self:end}\n.orbitDesk .ovDot{display:inline-flex;align-items:center;justify-content:center;border-radius:50%;width:12px;height:12px;color:var(--tone);border:1px solid var(--ovline);font-size:11px}\n.orbitDesk .ovText{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word;line-height:1.6;grid-column:1/-1;min-width:0;max-width:100%}\n.orbitDesk .ovText.ovFull{display:block;max-height:170px;overflow:auto;white-space:pre-wrap}\n.orbitDesk button.ovRow{display:grid!important;width:100%;padding:12px 15px;border-radius:0;border-bottom:1px solid var(--ovline);gap:4px;text-align:left;justify-content:stretch}\n.orbitDesk .ovRow strong,.orbitDesk .ovLane strong{color:var(--tone)}\n.orbitDesk .ovShell button:hover{box-shadow:inset 0 0 0 1px var(--ovline)}\n.orbitDesk .ovShell [data-pick][aria-pressed=true]{background:color-mix(in srgb,var(--tone) 10%,transparent);box-shadow:inset 0 0 0 1px var(--tone)}\n.orbitDesk .ovFoot{padding:10px 14px;border-top:1px solid var(--ovline);font-size:12px}\n.orbitDesk .ovFoot .ovText{margin-top:7px}\n.orbitDesk button.ovRead{background:var(--ovfog);border:1px solid var(--ovline);padding:3px 9px}\n.orbitDesk .ovStars{position:relative;min-height:258px;background:radial-gradient(ellipse at center,#e9c89a15,transparent 63%),radial-gradient(var(--ovline) .65px,transparent .95px) 0 0/19px 19px}\n.orbitDesk .ovStars>svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}\n.orbitDesk .ovCore,.orbitDesk button.ovStar{position:absolute;transform:translate(-50%,-50%);flex-direction:column;text-align:center;gap:3px}\n.orbitDesk .ovCore{left:50%;top:50%;display:flex;justify-content:center;align-items:center;aspect-ratio:1;width:70px;border-radius:50%;background:var(--bg,#302b26);box-shadow:inset 0 1px #ffecca40,0 0 30px #dbbc8820;border:1px solid var(--ovline)}\n.orbitDesk button.ovStar{width:min(180px,31%);border-radius:14px;padding:6px 3px;line-height:1.4;background:color-mix(in srgb,var(--bg,#302b26) 86%,transparent);border:1px solid color-mix(in srgb,var(--tone) 28%,transparent)}\n.orbitDesk .ovStar strong{max-width:100%;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}\n.orbitDesk .ovStar small{font-size:11px;color:var(--tone)}\n.orbitDesk .ovLight{display:block;width:8px;height:8px;border-radius:50%;background:var(--tone);box-shadow:0 0 12px var(--tone),inset 0 2px 2px #fffd}\n.orbitDesk .ovShell button:focus-visible,.orbitDesk button.ovKey:focus-visible{outline:2px solid currentColor;outline-offset:-3px}\n@media(prefers-reduced-motion:no-preference){\nbody[data-power=ac] .orbitDesk:not([data-paused=\"1\"]) .ovStar[data-active=\"1\"] .ovLight{animation:ovPulse 1.85s ease-in-out infinite}\n@keyframes ovPulse{50%{transform:scale(1.32);opacity:.7}}\n}\n@container(max-width:440px){.orbitDesk .ovTop{padding:8px 5px;gap:2px}.orbitDesk .ovTop button{padding:5px 6px}.orbitDesk .ovCore{width:55px;font-size:11px}.orbitDesk .ovStage{max-height:330px}.orbitDesk .ovMeta{gap:4px}.orbitDesk button.ovStar{font-size:11px}.orbitDesk .ovStar small{font-size:10px}}\n.orbitDesk .ovLogo{display:inline-block;object-fit:contain;width:18px;height:18px;border-radius:5px;flex:none}\n.orbitDesk .ovLight:has(img){width:24px;height:24px;background:color-mix(in srgb,var(--tone) 20%,transparent);display:grid;place-items:center;box-shadow:0 0 13px color-mix(in srgb,var(--tone) 37%,transparent);outline:1px solid color-mix(in srgb,var(--tone) 45%,transparent)}\n.orbitDesk .ovPhases{display:flex;gap:5px;flex-wrap:wrap;margin:7px 0}\n.orbitDesk .ovPhase{padding:3px 7px!important}\n.orbitDesk .ovPhase[aria-pressed=true]{background:var(--ovfog);box-shadow:0 0 0 1px var(--ovline)}\n.orbitDesk button.ovMode[aria-pressed=true]{background:var(--text,#f6ecdb)!important;color:var(--bg,#332e29)!important}\n.orbitDesk .ovShell button.ovStar{background:color-mix(in srgb,var(--bg,#302b26) 92%,transparent);width:min(160px,30%);padding:9px 4px}\n.orbitDesk .ovShell button.ovStar[aria-pressed=true]{border-color:var(--tone)}\n@container(min-width:475px){.orbitDesk .ovMap[data-count=\"4\"]{grid-template-columns:repeat(2,minmax(0,1fr))}}\n@container(max-width:480px){.orbitDesk button.ovStar strong{white-space:normal;overflow-wrap:anywhere;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2}.orbitDesk .ovStar .ovLight:has(img){width:18px;height:18px}.orbitDesk .ovStar .ovLogo{width:14px;height:14px}}\n.otRows{margin-top:6px;font-size:11px;font-variant-numeric:tabular-nums}\n.otRow{display:flex;gap:4px 8px;flex-wrap:wrap;justify-content:flex-end;padding:5px 0;border-top:1px solid #8883}\n.otRow span:first-child{margin-right:auto;color:var(--tone)}.otRows small{display:block;font-size:10.5px;color:var(--odDim)}\nbody.foldReady button.ovShortcut:not([hidden]){display:inline-flex;align-items:center;gap:5px;white-space:nowrap;cursor:pointer;color:inherit;background:#8881;border-radius:24px;border:1px solid #8883;padding:5px 10px;font-size:12px}\n.ovShortcut:before{content:\"\";width:10px;height:10px;border:1px solid currentColor;border-radius:3px;background:linear-gradient(90deg,transparent 40%,currentColor 40% 50%,transparent 50%);opacity:.7}\n@media(max-width:560px){body.foldReady button.ovShortcut:not([hidden]){font-size:0;gap:0;padding:7px}}\n\n.orbitDesk .odTop .odRing button.otBtn{position:absolute!important;z-index:4;left:-1px;bottom:-1px;display:grid!important;place-items:center;padding:0!important;width:26px!important;min-width:0!important;height:26px!important;min-height:0!important;background:transparent!important;box-shadow:none!important;border:0!important;cursor:pointer;border-radius:50%;color:var(--tone)!important}\n.orbitDesk .otBtn .otWatch{position:relative;display:block;width:18px;height:18px;border-radius:100%;background:color-mix(in srgb,var(--tone) 10%,var(--paper,var(--bg,#302d2b)));box-shadow:0 1px 4px #0004,inset 0 0 0 1px #ffffff24}\n.orbitDesk .odRing button.otBtn .otWatch svg,.orbitDesk .otUse svg{display:block!important;position:absolute;inset:0;width:100%!important;height:100%!important;fill:none;stroke:currentColor;stroke-width:3.2;stroke-dasharray:none!important;stroke-linecap:round;color:var(--tone)!important}\n.otBtn[aria-expanded=true] .otWatch{transform:scale(1.19);outline:1px solid var(--tone)}\n.otRows:not([hidden]){padding:10px 11px;margin-top:10px;border:1px solid color-mix(in srgb,var(--tone) 20%,transparent);background:color-mix(in srgb,var(--tone) 5%,transparent);border-radius:13px}\n.otUse{display:block;position:relative;width:50px;height:15px;border-radius:20px;background:color-mix(in srgb,var(--tone) 8%,transparent);border:1px solid color-mix(in srgb,var(--tone) 21%,transparent)}\n.otUse path{stroke-width:1.5}.otUse circle{fill:currentColor;stroke:none}\n.otBtn[aria-expanded=true] .otUse,.otBtn:hover .otUse{background:color-mix(in srgb,var(--tone) 24%,transparent)}\n.otCap{display:flex;align-items:baseline;gap:5px;flex-wrap:wrap}.otCap strong{font-size:20px;font-weight:500}.otCap b{margin-left:auto;color:var(--tone)}\n.otBar{display:flex;gap:3px;border-radius:12px;overflow:hidden;background:#8881;height:6px;margin:6px 0}.otBar i{background:var(--tone);border-radius:12px}\n@media(prefers-reduced-motion:no-preference){body[data-power=ac] .otWatch{transition:transform .23s}body[data-power=ac] .otRows:not([hidden]){animation:otUnfold .34s cubic-bezier(.22,.8,.22,1)}}\n@keyframes otUnfold{from{clip-path:circle(1% at 6% 0);opacity:0}to{clip-path:circle(150% at 6% 0);opacity:1}}\n@container(max-width:635px){.odTop:has(.otBtn) .odWave{display:none}}\n"
styles.textContent+=".orbitDesk{--odDim:var(--dim,#c9c2b7);color:inherit;font-size:13px;line-height:1.55;text-align:left;margin:14px 0 18px;container-type:inline-size}\n.odHeader,.odTop{display:flex;align-items:center;gap:10px}\n.odHeader{margin-bottom:11px}.odHeader strong{font-size:14px}.odTotal,.odCount{font-variant-numeric:tabular-nums;color:var(--odDim);font-size:12px}\n.odHeader .odToggle{margin-left:auto;border:0;font-size:12px;border-radius:20px;background:#8882;color:inherit;padding:4px 12px;cursor:pointer}\n.odGrid:not([hidden]){display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,255px),1fr));gap:10px;align-items:start}\n.odMember{--tone:var(--day);border:1px solid color-mix(in srgb,var(--tone) 17%,transparent);background:linear-gradient(126deg,color-mix(in srgb,var(--tone) 9%,transparent),transparent 75%),#8881;border-radius:17px;min-width:0;padding:13px;box-shadow:inset 0 1px #fff1;overflow:hidden}\nbody:is(.dark,[data-theme=dark],[data-olio]) .odMember{--tone:var(--night)}\n.odRing{width:42px;height:42px;position:relative;display:grid;place-items:center;color:var(--tone);flex:none}.odRing b{font:600 17px Georgia,serif}.odRing svg{width:100%;height:100%;position:absolute;inset:0;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round}\n.odSpin{stroke-width:1;transform-origin:center;opacity:0}\n.odInfo{flex:1;min-width:0}.odInfo strong,.odState{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.odInfo strong{font-size:14px}.odState{color:var(--odDim);font-size:12px}\n.odCount{color:var(--tone)}.odTrack{height:3px;position:relative;border-radius:4px;overflow:hidden;background:#8883;margin-top:11px}.odTrack i{height:100%;background:var(--tone);display:block}\n.odTask{overflow:hidden;display:grid;gap:4px;padding:10px 12px;margin-top:9px;border-radius:11px;background:#8881;overflow-wrap:anywhere;box-sizing:border-box}.odTask strong{font-size:12px;color:var(--tone)}.odTask span{font-size:13px}.odTask[data-current=\"0\"]{color:var(--odDim);background:transparent;padding-block:4px;display:flex;gap:10px;flex-wrap:wrap}.odTask[data-current=\"0\"] strong{color:inherit}.odArchive{margin-top:8px}.odPast{padding:8px;overflow-wrap:anywhere}.odPast div{margin-bottom:7px}.odArchive summary{cursor:pointer;color:var(--odDim)}.odMember[data-done=\"1\"]{padding-block:8px}.odMember[data-done=\"1\"] .odTrack{display:none}\n@keyframes odSpin{to{transform:rotate(360deg)}}@keyframes odFlow{from{transform:translateX(-110%)}to{transform:translateX(410%)}}\n@media(prefers-reduced-motion:no-preference){\nbody[data-power=ac] .odMember[data-active=\"1\"] .odSpin{opacity:.9;animation:odSpin var(--pace) linear infinite}\nbody[data-power=ac] .odMember[data-active=\"1\"] .odTrack:after{content:'';position:absolute;top:0;left:0;width:26%;height:100%;background:linear-gradient(90deg,transparent,var(--tone),transparent);animation:odFlow var(--pace) ease-in-out infinite}\nbody[data-power=ac] .odTrack i{transition:width .4s ease-out}\nbody[data-power=ac] .odReceipt{transition:stroke-dasharray .4s ease-out}}\n@container(max-width:490px){.odGrid:not([hidden]){grid-template-columns:1fr}.odHeader{gap:6px}.odTotal{font-size:11px}.odMember{padding:10px}}\n.odRing{width:60px;height:60px;margin:-4px -2px -4px -5px;isolation:isolate}\n.odRing b{position:relative;display:grid;place-items:center;width:29px;height:29px;border-radius:50%;font:600 16px Georgia,serif;color:var(--tone);overflow:hidden}\n.odRing b img{display:block!important;width:23px!important;height:23px!important;object-fit:contain!important;border-radius:50%!important;opacity:1!important;background:#f7f3ec}\n.odFire{display:none}.odMember[data-active=\"1\"] .odFire{display:inline}\n.odMember[data-done=\"1\"] .odRing{opacity:.92}\n.odMember[data-hold=\"1\"] .odRing svg{stroke-dasharray:4 5;color:var(--odDim)}\n.odMember[data-error=\"1\"] .odRing svg{color:#e69b69;stroke-dasharray:2 4}\n.odFront,.odBack{transform-origin:36px 36px}\n@keyframes odGlow{0%,100%{opacity:.68}45%{opacity:1}}\n@keyframes odFlare{0%,100%{transform:rotate(0deg) scale(.98)}50%{transform:rotate(180deg) scale(1.07)}100%{transform:rotate(360deg) scale(.98)}}\n@media(prefers-reduced-motion:no-preference){\nbody[data-power=ac] .odMember[data-active=\"1\"] .odFront{animation:odSpin var(--pace) linear infinite}\nbody[data-power=ac] .odMember[data-active=\"1\"] .odBack{animation:odFlare calc(var(--pace)*1.55) linear infinite reverse}\nbody[data-power=ac] .odMember[data-active=\"1\"] .odFire{animation:odGlow var(--pace) ease-in-out infinite}\nbody[data-power=ac] .odMember[data-active=\"1\"] .odRing:is([data-style=\"2\"],[data-style=\"4\"]) .odFront{animation-direction:reverse}\nbody[data-power=ac] .odMember[data-active=\"1\"] .odRing:is([data-style=\"3\"],[data-style=\"5\"]) .odFront{animation-name:odFlare}\n}\n.orbitDesk[data-paused=\"1\"] *,.orbitDesk[data-paused=\"1\"] *:after{animation-play-state:paused!important}\n/* Per-member layout. One moving ring, one measured rail, and an ordered task list. */\n.orbitDesk .odGrid:not([hidden]){gap:15px;grid-template-columns:repeat(auto-fit,minmax(min(100%,287px),1fr))}\n.orbitDesk .odMember{isolation:isolate;position:relative;border-radius:22px;padding:19px 19px 15px;box-shadow:0 6px 18px #2116060c,inset 0 1px 0 #ffffff15;background:radial-gradient(ellipse at 12% -4%,color-mix(in srgb,var(--tone) 12%,transparent),transparent 56%),linear-gradient(110deg,#fff1,#8881);border:1px solid color-mix(in srgb,var(--tone) 21%,transparent);font-family:-apple-system,BlinkMacSystemFont,\"PingFang SC\",\"Microsoft YaHei\",sans-serif}\n.orbitDesk .odMember:before{content:\"\";position:absolute;top:0;left:6%;width:75%;height:1px;background:linear-gradient(90deg,transparent,var(--tone),transparent);opacity:.65;pointer-events:none}\n.odTop{gap:14px}.orbitDesk .odRing{width:68px;height:68px;margin:-5px -1px -5px -8px}\n.orbitDesk .odRing b{width:33px;height:33px}.orbitDesk .odRing b img{width:26px!important;height:26px!important}\n.orbitDesk .odInfo strong{font-size:16px;font-weight:590;line-height:1.35;letter-spacing:-.28px}\n.odState{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}\n.odSteps{display:flex;gap:4px;margin-top:10px;height:4px;max-width:165px}.odSteps i{position:relative;flex:1;overflow:hidden;border-radius:6px;background:#8884}.odSteps i[data-step=\"1\"]{background:var(--tone)}.odSteps i[data-step=\"2\"]{background:color-mix(in srgb,var(--tone) 24%,transparent)}\n.odMember[data-active=\"1\"] .odSteps i[data-step=\"2\"]:after{content:'';position:absolute;inset:0;width:58%;background:linear-gradient(90deg,transparent,var(--tone),transparent)}\n.odWave{display:flex;align-items:center;justify-content:center;gap:2px;width:48px;flex:none;height:31px;color:var(--tone)}\n.odWave span{border-radius:3px;display:none;width:2px;height:var(--h);background:currentColor;opacity:.9}\n.odMember[data-active=\"1\"] .odWave span{display:block}\n.odMember[data-hold=\"1\"] .odWave:before{content:'';width:5px;height:11px;border-inline:2px solid currentColor;opacity:.78}\n.odMember[data-done=\"1\"] .odWave:before{content:'';width:13px;height:7px;border-bottom:2px solid;border-left:2px solid;transform:rotate(-45deg) translate(1px,-2px)}\n.odMember[data-error=\"1\"] .odWave:before{content:'!';width:20px;height:20px;line-height:20px;text-align:center;border:1px solid;border-radius:50%;color:#df945f;opacity:1}\n.orbitDesk .odList{padding:0 0 0 1px}.orbitDesk .odTask{margin-top:17px;display:grid;grid-template-columns:23px 1fr;align-items:baseline;gap:10px;overflow-wrap:anywhere;position:relative;padding:13px 11px 13px 12px;background:linear-gradient(115deg,color-mix(in srgb,var(--tone) 8%,transparent),#8881);border-radius:13px;box-shadow:inset 0 0 0 1px #8882}\n.orbitDesk .odTask strong{letter-spacing:.04em;font:550 12px/1.5 ui-monospace,Menlo,monospace;color:var(--tone)}\n.orbitDesk .odTask span{font-size:14px;line-height:1.67;letter-spacing:.02em;font-weight:480;min-width:0}\n.orbitDesk .odTask[data-current=\"0\"]{margin-top:5px;display:grid;grid-template-columns:23px 1fr;gap:10px;align-items:baseline;padding:8px 11px 6px 12px;background:none;box-shadow:none;color:var(--odDim)}\n.orbitDesk .odTask[data-current=\"0\"] strong{color:inherit;opacity:.8}.orbitDesk .odTask[data-current=\"0\"] span{font-size:13px;font-weight:400}\n.orbitDesk .odMember[data-done=\"1\"]{padding-block:13px}.odMember[data-done=\"1\"] .odRing{opacity:1}\n.odMember[data-hold=\"1\"] .odFire{display:inline;opacity:.38}\n@keyframes odSignal{0%,100%{transform:scaleY(.3);opacity:.53}40%{transform:scaleY(1.1);opacity:1}78%{transform:scaleY(.55)}}\n@keyframes odSweep{from{transform:translateX(-120%)}to{transform:translateX(205%)}}\n@media(prefers-reduced-motion:no-preference){\nbody[data-power=ac] .odMember[data-active=\"1\"] .odWave span{animation:odSignal calc(var(--pace)*.64) ease-in-out var(--delay) infinite}\nbody[data-power=ac] .odMember[data-active=\"1\"] .odSteps i[data-step=\"2\"]:after{animation:odSweep var(--pace) ease-in-out infinite}\nbody[data-power=ac] .odMember[data-hold=\"1\"] .odBack{animation:odSpin 8s linear infinite}\nbody[data-power=ac] .odMember[data-done=\"1\"] .odReceipt{animation:odGlow 4.8s ease-in-out infinite}\nbody[data-power=ac] .odMember[data-error=\"1\"] .odBack{animation:none}\n}\n@container(max-width:520px){.orbitDesk .odGrid:not([hidden]){grid-template-columns:minmax(0,1fr)}.orbitDesk .odMember{padding:14px}.odTop{gap:9px}.orbitDesk .odRing{width:60px;height:60px}.odWave{width:36px;gap:1px}.orbitDesk .odInfo strong{font-size:15px}}\n.orbitDesk .odGrid{position:relative}\n.orbitDesk .odList{position:relative;display:flow-root;padding:0}\n.orbitDesk .odMember,.orbitDesk .odMember[data-done=\"1\"]{padding-block:19px 15px}\n.orbitDesk .odTask,.orbitDesk .odTask[data-current=\"0\"]{display:grid;grid-template-columns:22px 1fr;gap:10px;align-items:baseline;padding:11px 12px;margin:7px 0 0;position:relative;isolation:isolate;box-shadow:none;background:none;color:inherit;overflow:visible}\n.orbitDesk .odTask:first-child:not(.odOut),.orbitDesk .odTask.odOut + .odTask:not(.odOut){margin-top:14px}\n.orbitDesk .odTask span,.orbitDesk .odTask[data-current=\"0\"] span{font-size:14px;line-height:1.62;letter-spacing:.01em;font-weight:460}\n.orbitDesk .odTask:before{content:'';position:absolute;inset:0;border-radius:13px;z-index:-1;background:linear-gradient(112deg,color-mix(in srgb,var(--tone) 10%,transparent),#8881);box-shadow:inset 0 0 0 1px #8882;opacity:1}\n.orbitDesk .odTask[data-current=\"0\"]:before{opacity:0}\n.orbitDesk .odTask[data-current=\"0\"]{opacity:.7}\n.orbitDesk .odTask[data-current=\"0\"] strong{opacity:1;color:var(--odDim)}\n.orbitDesk .odTask.odOut{margin:0}\n.odTrace{position:absolute;z-index:4;pointer-events:none;background:var(--tone);width:5px;height:5px;border-radius:50%;box-shadow:0 0 7px 1px var(--tone)}\n.orbitDesk .odWave{position:relative}\n.orbitDesk .odWave:before{display:none!important}\n.orbitDesk .odWave .odGlyph{position:absolute;inset:0;display:grid;place-items:center;opacity:0;background:none;height:auto;width:auto;transform:scale(.87);animation:none!important}\n.orbitDesk .odWave .odBar{display:block}\n.orbitDesk .odMember:not([data-active=\"1\"]) .odWave .odBar{opacity:0;transform:scaleY(.12)}\n.orbitDesk .odMember[data-done=\"1\"] .odCheck,.orbitDesk .odMember[data-error=\"1\"] .odAlert,.orbitDesk .odMember[data-hold=\"1\"]:not([data-error=\"1\"]) .odHold{opacity:1;transform:none}\n.orbitDesk .odMember[data-error=\"1\"] .odAlert{color:#edab81}\n.orbitDesk .odMember .odFire{display:inline;opacity:.18}\n.orbitDesk .odMember[data-active=\"1\"] .odFire{opacity:1}\n.orbitDesk .odMember[data-hold=\"1\"] .odFire{opacity:.36}\n.orbitDesk .odMember[data-done=\"1\"] .odFire{opacity:.12}\n@media(prefers-reduced-motion:no-preference){\nbody[data-power=ac] .orbitDesk .odWave .odBar,body[data-power=ac] .orbitDesk .odWave .odGlyph,body[data-power=ac] .orbitDesk .odMember .odFire{transition:opacity .55s ease,transform .52s cubic-bezier(.22,.8,.2,1)}\nbody[data-power=ac] .orbitDesk .odTask,body[data-power=ac] .orbitDesk .odTask strong,body[data-power=ac] .orbitDesk .odTask:before{transition:opacity .58s .31s ease,color .58s .31s ease}\nbody[data-power=ac] .orbitDesk .odSteps i{transition:background-color .64s ease}\n}\n.orbitDesk .odRing canvas{position:absolute;inset:-4%;width:108%;height:108%;pointer-events:none}\n.orbitDesk .odRing b{background:color-mix(in srgb,var(--tone) 8%,transparent);box-shadow:inset 0 0 0 1px #fff2}\n";
async function compose(){
 clear()
 el(main,'h3','说一句话，就能开会')
 note(main,'在 Alma 聊天里说「开个会，帮我把首次使用流程拆开评审」。先各自完成一个问题，收齐再讨论。桌面成员需要独立空白窗口和对应型号，遇到其他对话会暂停。')
 note(main,'整理建议和你的决定分开保存。需要停下就说「停止会谈」。')
}
function phaseName(s){return ['分头实作','汇合讨论','定向回应','汇总与复盘','执行结果','定向返工'][s]||'分工'}
function cleanTitle(t){return t.plan?.goal||t.topic}
function disclosure(node,title){
 const d=el(node,'details');el(d,'summary',title);return d
}
function sourceTag(root,source){const mark=el(root,'code',source.slice(0,8),'stamp');mark.title=source;return mark}
// Present a complete passage from a public draft. Keep its full source reachable without a second request.
function excerptForOutput(s){return s.length>320?s.slice(0,300).trimEnd()+'…':s}
function passage(s){
 const list=s.split(/(?:\n|(?<=[。！？]))/u).map(v=>v.trim()).filter(v=>v.length>=12&&v.length<=158&&!/^[#>|{}~\x60]|^追问\s|^https?:|^!\[/.test(v))
 const strong=list.find(v=>/实测|验证|结论|数据|测得|记录|证据|失败|未验证|实跑|发现|反例|相比|建议|无法|不能|不成立|影响|优先|只需/.test(v))
 return strong||list[0]||'展开查看整份原文'
}
function whole(root,p){
 const text=el(root,'div',p.text,'text')
 text.tabIndex=0
 text.setAttribute('aria-label','成员原文')
 if(p.source)sourceTag(row(root),p.source)
}
function reviewPairs(root,v){
 const visible=p=>p&&!p.private&&!p.privateNote&&p.visibility!=='private'&&!p.outdated&&!p.withdrawn
 const names=i=>v.people[i]?.name?.split(' · ')[0]||'成员'
 const find=(stage,i)=>v.posts.find(p=>p.stage===stage&&p.i===i&&visible(p))
 for(const ask of v.agenda.ask||[]){
   const origin=v.posts.find(p=>p.source===ask.source&&p.stage===0&&p.i===ask.peer&&visible(p))
   const answer=find(1,ask.i)
   if(!origin||!answer)continue
   const pane=el(root,'section','','argument')
   el(pane,'div',names(ask.i)+' 回应 '+names(ask.peer),'by')
   el(pane,'div',ask.question||'从同伴的首稿里找出值得再核对的判断。')
   const pair=el(pane,'div','','versus')
   for(const [label,p] of [[names(ask.peer)+' 的首稿',origin],[names(ask.i)+' 的互评',answer]]){
    const d=disclosure(pair,label)
    whole(d,p)
   }
   const follow=find(2,ask.peer)
   if(follow&&(follow.answered?follow.answered.some(v=>v.source===answer.source):follow.depends?.includes(answer.source)))whole(disclosure(pane,names(ask.peer)+' 在追问阶段的补充'),follow)
 }
}
async function openTurn(v,gen){
 const workspace=document.createElement('div')
 const results=document.createElement('div')
 const key=v.id
 const c={id:key,version:v.version,confirm:true}
 const inner=el(workspace,'div','','card')
 el(inner,'div','核对原文','by')
 const bar=row(inner),q=el(bar,'input')
 q.type='search';q.setAttribute('aria-label','按词或来源查找');q.placeholder='关键词、成员或编号'
 const scope=el(inner,'label','','muted')
 const all=el(scope,'input');all.type='checkbox'
 scope.append(' 也查本群以往轮次')
 const matches=el(inner,'div')
 const same=()=>gen===generation&&valid()
 let requestSeq=0
 const search=async(nr=++requestSeq)=>{
  const text=q.value.trim(); if(!text)return matches.replaceChildren()
  const found=await request('evidence',{id:all.checked?undefined:key,...(/^[a-f0-9]{18}$/.test(text)?{source:text}:{q:text})})
  if(!same()||nr!==requestSeq)return
  matches.replaceChildren()
  if(!found.hits.length)note(matches,'没有找到匹配的公开记录。')
  for(const item of found.hits){
   const hit=el(matches,'div','','card'),l=row(hit)
   el(l,'span',item.author+' · '+phaseName(item.stage)+(item.withdrawn?' · 已撤回':'')+(item.outdated?' · 依据已变':''),'by')
   sourceTag(l,item.source)
   const text=el(hit,'div',item.text,'text')
   let offset=0
   const more=button(row(hit),'从头读原件',async()=>{
    const raw=await request('evidence',{id:item.round,source:item.source,offset,limit:3200})
    if(!same()||nr!==requestSeq)return
    const p=raw.hits[0]
    if(!p||p.version!==item.version)throw Error('原件已变化，请重新查找')
    if(offset===0)text.textContent=''
    text.textContent+=p.text;offset=p.next
    if(offset==null)more.remove()
    else more.textContent='接着读 · '+offset+' / '+p.total
   })
  }
 }
 button(bar,'查找',()=>search())
 q.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();search().catch(e=>warn.textContent=e.message)}}
 q.oninput=()=>{requestSeq++;if(!q.value.trim())matches.replaceChildren()}
 all.onchange=()=>search().catch(e=>warn.textContent=e.message)
 const memo=v.memo||{}
 if(memo.stale)el(results,'div','一条依据已撤回。原选择保留，当前结论需要重核。','card caution')
 if(memo.addendum)el(results,'div','补收的回复已入档，未改写先前的决定。','card')
 if(v.decision){
   const kind=({summary:'已采纳整理 · 未选具体方案',choice:'你的选择',final:'你的定稿',deferred:'决定暂缓'})[memo.decision]||'已有记录'
   el(results,'h3',kind)
   el(results,'div',v.decision,'card text result')
 }
 if(v.state==='待你决定'&&latest===key&&!v.stale){
   const box=el(results,'section','','card ballot result')
   const query=v.vote?.question||'如何处理本次整理？'
   el(box,'div','请你拍板','by');el(box,'h3',query)
   const vote=(v.vote?.options||['采纳整理建议','保留异议，继续讨论','暂不采用'])
   if(!v.vote)note(box,'采纳整理会保留结论，具体方案仍然未决。')
   vote.forEach((opt,index)=>button(box,opt,async()=>{
    await request('vote',{...c,index});if(same())await render(key)
   },'answer'))
   const custom=disclosure(box,'自己写决定')
   const draft=input(custom,'写下你的决定')
   button(custom,'确认定稿',async()=>{if(!draft.value.trim())throw Error('还没有写下决定');await request('decide',{...c,text:draft.value,summaryOnly:false});if(same())await render(key)},'go')
 }
 if(v.execution?.state){
    const exec=el(results,'section','','card')
    el(exec,'div',v.execution.state==='verified'?'已核对本轮成品':'成品待复核','by')
    const output=v.posts.find(x=>x.work&&!x.outdated&&!x.withdrawn)
    if(output&&v.execution.state==='verified'&&cleanPosts(output)){
      const preview=el(exec,'div',excerptForOutput(output.text),'text frOutput')
      const read=button(exec,'阅读成品全文',()=>{
       const entries=v.posts.filter(cleanPosts),ix=entries.indexOf(output)
       if(ix>=0)window.folioOriginal(entries.map(x=>({...x,name:x.i<0?v.coordinator.name:v.people[x.i]?.name,stage:phaseName(x.stage)})),ix,read)
      },'frGo')
    }
    else note(exec,v.execution.reason||'等待实际结果')
 }
 if(v.agenda?.question){
   const a=disclosure(results,'争点与独立首版对照')
   el(a,'h3',v.agenda.question)
   if(v.experiment)el(a,'p',v.experiment.note)
   reviewPairs(a,v)
   const first=v.posts.find(x=>x.stage===0&&x.i===0&&!x.withdrawn&&!x.outdated)
   if(first)el(disclosure(a,'展开独立首版'),'div',first.text,'text')
  }
 const audit=disclosure(results,'交付、验收与用量')
 const actions=row(audit)
 const checks=el(audit,'div','','text')
 button(actions,'验原件',async()=>{
   const r=await request('verify')
   if(same())checks.textContent=r.events+' 次记录、'+r.objects+' 份原件相互吻合。'
 })
 if(v.id===latest&&v.posts.length)button(actions,'复核交付',async()=>{
    const r=await request('recheck',c)
    if(!same())return
    if(!v.delivery)return render(key)
    checks.textContent=Object.entries(r.checks.items).map(([k,o])=>({page:'离线页',report:'记录',record:'索引'})[k]+' · '+o.state).join('\n')
 })
 if(v.delivery?.accepted){
  const files=row(audit)
  for(const [kind,label] of [['page','离线页'],['report','会议记录'],['record','证据索引']])button(files,label,async()=>{
    const file=await request('artifact',{id:key,kind})
    if(!same())return
    const blob=new Blob([file.source],{type:'application/octet-stream'})
    const u=URL.createObjectURL(blob)
    const link=document.createElement('a');link.href=u;link.download='Alma-'+v.id.slice(0,8)+'-'+file.name
    link.click();setTimeout(()=>URL.revokeObjectURL(u),30000)
  })
  note(audit,'按本轮公开原文生成的本机文件。验收仅核对完整性，内容仍需判断。')
 }
 if(v.deliveryFailed)note(audit,'文件未通过核对，已保留原件。')
 if(memo.missing?.length)note(audit,'未收齐首稿 · '+memo.missing.join('、'))
 if(memo.omitted?.length)note(audit,memo.omitted.length+' 条原文在讨论中使用了摘录，全文可按编号查看。')
 for(const [method,u] of Object.entries(memo.usage||{}))note(audit,method.split(':').at(-1)+' · '+u.calls+' 次 · 输入 '+u.input+' / 输出 '+u.output+' tokens'+(u.unreported?' · '+u.unreported+' 次用量未返回':''))
 if(memo.estimate)note(audit,'DeepSeek 按预留上限估算约 ¥'+memo.estimate.toFixed(2)+'，实际以服务商账单为准。')
 for(const item of memo.notices||[])note(audit,'依据 '+item.source.slice(0,8)+' 撤回 · 影响 '+Math.max(0,(item.impacted||[]).length-1)+' 条后续记录')
 note(results,'在原聊天里说「继续会谈，…」可以接着讨论。')
 results.append(workspace); return results
}
let viewTab=0,lens,tabButtons=[],snapshot,pickedPair=0,savedScroll=[0,0,0]
const paperColors=['#398574','#bd754d','#8a78b3','#537fa8','#b39137']
const cleanPosts=p=>p&&!p.withdrawn&&!p.outdated&&!p.private&&!p.privateNote&&p.visibility!=='private'&&typeof p.text==='string'&&p.text.trim()
function sampleRoom(g){
 let rows=[]
 try{if(current?.id===g.id&&Array.isArray(data?.messages))rows=data.messages.filter(m=>!m.private&&!m.privateNote&&!m.withdrawn&&!m.outdated&&!m.registration&&!m.progress&&m.visibility!=='private'&&typeof m.body==='string'&&m.body.trim())}catch{}
 const people=[],posts=[]
 for(const m of rows){
   const name=String(m.model||m.who||m.origin||'发言者')
   let i=people.findIndex(a=>a.name===name)
   if(i<0)i=people.push({name})-1
   const at=Number(m.ts)||Date.parse(m.ts)||0
   posts.push({text:m.body,source:m.event||m.uiKey||'m'+posts.length,quoted:m.quoted||m.reply,i,at:at&&at<1e11?at*1000:at,stage:0})
 }
 posts.sort((a,b)=>a.at-b.at)
 return {people,posts,topic:g.title,plain:true,at:posts[0]?.at}
}
function lensTab(n,reset=false){
 if(!lens||!main||!valid())return
 if(!reset)savedScroll[viewTab]=(viewTab?lens:main).scrollTop
 viewTab=n
 main.hidden=!!n;lens.hidden=!n
 const top=modal.querySelector('.head strong');top.textContent=n?'群聊  /  '+(n===1?'反驳对照':'回稿时间轴'):'一起讨论 · '+title;top.title=title
 tabButtons.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===n)))
 if(!n){main.scrollTop=savedScroll[0];return}
 lens.replaceChildren()
 if(!snapshot){note(lens,'正在读取原文…');return}
 const v=snapshot,posts=v.posts.filter(cleanPosts),name=i=>i<0?'汇总':(v.people[i]?.name.split(' · ')[0]||'成员').replace('deepseek-flash','DeepSeek').replace('6.3 Astra','Codex')
 const ink=(a,i)=>a.style.setProperty('--tone',paperColors[i%paperColors.length]||'var(--a)')
 const publicRows=posts.map(p=>({...p,name:name(p.i),stage:v.plain?'群聊发言':phaseName(p.stage)}))
 const countLabel=i=>String(i+1).padStart(2,'0')
 const openSource=(p,b,list=publicRows)=>{const original=publicRows[posts.indexOf(p)]
   if(original&&list.includes(original))window.folioOriginal(list,list.indexOf(original),b)
 }
 function excerpt(p){
   const s=passage(p.text)
   return (s==='展开查看整份原文'?p.text.slice(0,165)+(p.text.length>165?'…':''):s).replace(/\*\*|\x60/g,'').trim()
 }
 function card(node,p,label,quote,list=publicRows){
  const box=el(node,'section','','leaf origin');ink(box,p.i)
  const line=el(box,'div','','frCaption'),idx=posts.indexOf(p)
  const who=button(line,name(p.i),()=>openSource(p,who,list),'frGo')
  who.title='查看原话和前后文';who.setAttribute('aria-label',name(p.i)+' · 原话和前后文')
  el(line,'span',label,'frKind')
  const id=button(line,countLabel(idx)+'',()=>openSource(p,id,list),'frJump')
  id.setAttribute('aria-label','第 '+(idx+1)+' 条原话与前后文')
  el(box,'div',quote||excerpt(p),'quoted')
  return box
 }
 if(!posts.length)return note(lens,'这个群还没有可用的公开发言。')
 const subject=disclosure(lens,'议题');el(subject,'div',v.plan?.goal||v.topic||title,'text')
 if(n===1){
  if(posts.length<2){card(lens,posts[0],'仅有一条');return note(lens,'再有一份公开发言才可以对照。')}
  const relation=(p,q)=>{
   if(!p||!p.source||!q||p===q)return ''
   if(q.quoted===p.source)return '直接回复'
   if(/^[a-f0-9]{18}$/.test(p.source)&&new RegExp('(?:^|[^a-f0-9])'+p.source+'(?:$|[^a-f0-9])','i').test(q.text))return '正文提及编号'
   if(q.reviewOf===p.source||q.stage===1&&p.stage===0&&v.agenda?.ask?.some(a=>a.i===q.i&&a.peer===p.i))return '指定互评'
   return ''
  }
  const flag=/(?:我|我们|本人)(?:在此|正式|决定|将|要|必须|愿意|现在|确实|已|不得不|明确|也|应该){0,3}(?:撤回|收回|修正|改口|改为|推翻|更正|修改)/
  const fragment=s=>s.split(/\n|(?<=[。？！])/u).map(x=>x.replace(/^\s*[#*>\s-]+|\*+$/g,'').replace(/\*\*|\x60/g,'').trim()).find(v=>flag.test(v)&&!/是否|[?？]$/.test(v)&&v.length>10&&v.length<235)
  const pairs=[]
  for(const [j,q] of posts.entries()){
   const ref=posts.find((p,i)=>i<j&&p.source&&(p.source===q.quoted||p.source===q.reviewOf))
   const chosen=ref||(!v.plain&&q.stage===1?posts.find(p=>p.stage===0&&p.i===v.agenda?.ask?.find(a=>a.i===q.i)?.peer):null)
   if(chosen&&chosen!==q)pairs.push({p:chosen,q})
  }
  const manual=!pairs.length
  if(manual)for(let j=1;j<posts.length;j++)pairs.push({p:posts[j-1],q:posts[j]})
  const score=o=>(fragment(o.q.text)?4:0)+(relation(o.p,o.q)==='正文提及编号'?2:0)
  if(!manual)pairs.sort((a,b)=>score(b)-score(a))
  pickedPair=Math.min(pickedPair,pairs.length-1)
  const top=el(lens,'div','','frKicker')
  el(top,'span',posts.length+' 条公开发言','frCount');top.append(subject)
  el(lens,'h3',manual?'两条发言，放在一起读':'原稿和回应','frTitle')
  const nav=el(lens,'div','','stepper')
  const move=d=>{pickedPair=(pickedPair+d+pairs.length)%pairs.length;savedScroll[1]=0;lensTab(1,true)}
  button(nav,'前项',()=>move(-1)).setAttribute('aria-label','上一个对照')
  let list=el(nav,'select');list.setAttribute('aria-label','选择对照')
  pairs.forEach(({p,q},j)=>option(list,j,(j+1)+'　'+name(q.i)+(manual?' 与 ':' ↔ ')+name(p.i)))
  list.value=String(pickedPair);list.onchange=()=>{pickedPair=Number(list.value);savedScroll[1]=0;lensTab(1,true)}
  button(nav,'后项',()=>move(1)).setAttribute('aria-label','下一个对照')
  const settings=button(nav,'···',()=>{more.open=!more.open;settings.setAttribute('aria-expanded',String(more.open))})
  settings.title='自选发言与对照方式';settings.setAttribute('aria-label',settings.title);settings.setAttribute('aria-expanded','false')
  const more=disclosure(lens,'自选发言与对照方式');more.className='pairTools'
  const choices=el(more,'div','','lineup')
  let {p,q}=pairs[pickedPair]
  const fields=el(more,'div','','pair frManual')
  function pick(side){
    const s=el(fields,'select');s.setAttribute('aria-label',side?'对照发言':'起始发言')
    posts.forEach((post,i)=>option(s,i,countLabel(i)+'  '+name(post.i)+' · '+post.text.slice(0,46)))
    s.value=String(posts.indexOf(side?q:p))
    s.onchange=()=>{if(side)q=posts[+s.value];else p=posts[+s.value];draw(0)}
  }
  pick(0);pick(1)
  const body=el(lens,'div','','frCompare')
  const tabs=['对应原文','只看先后','隐藏依据'].map((text,i)=>button(choices,text,()=>{more.open=false;settings.setAttribute('aria-expanded','false');draw(i)}))
  const details=(node,heading,txt)=>{const d=disclosure(node,heading);d.classList.add('frDetail');el(d,'div',txt,'text');return d}
  function draw(idx){
   tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===idx)))
   body.replaceChildren()
   const chronological=idx===1,hidden=idx===2,previous=posts[posts.indexOf(q)-1],first=chronological?previous:p
   if(first===q){note(body,'请选择两条不同的发言。');return}
   const rel=relation(first,q)
   const change=fragment(q.text),own=!v.plain&&posts.find(o=>o.i===q.i&&o.stage===0&&o!==q&&o!==first)
   const line=el(body,'div','','frEvidence')
   let tag=hidden?'已暂时隐藏':chronological?'只看先后':rel||'自选对照'
   const evidence=el(line,'b',tag);evidence.dataset.level=hidden?'hidden':!chronological&&['直接回复','正文提及编号'].includes(rel)?'source':'order'
   el(line,'span',hidden?'只显示另一条，无法据此核对原稿。':chronological?'按入档顺序，先后不代表因果。':rel==='正文提及编号'?'可核对出处，不能据此推断改口原因。':rel==='直接回复'?'有回复记录，立场以原话为准。':rel==='指定互评'?'有互评安排，未找到对原稿编号的直接引用。':'未找到直接引用关系。')
   const cols=el(body,'div','','pair frPair')
   const visible=hidden?publicRows.filter(r=>r!==publicRows[posts.indexOf(p)]):publicRows
   if(hidden)button(cols,'恢复第 '+(posts.indexOf(p)+1)+' 条依据',()=>draw(0),'frRestore')
   else if(first)card(cols,first,chronological?'上一条':v.plain?'原话':phaseName(first.stage))
   else note(cols,'已经是第一条记录。')
   card(cols,q,chronological?'当前发言':v.plain?'原话':phaseName(q.stage),change||excerpt(q),visible)
   if(hidden){note(body,'仅影响本次对照。原群、文件和已记录的决定保持不变。');return}
   const quick=el(body,'div','','frQuick')
   button(quick,chronological?'返回对照':'只看先后',()=>draw(chronological?0:1))
   if(!chronological)button(quick,'隐藏一条依据',()=>draw(2))
   if(!chronological&&rel==='正文提及编号'){
     const at=q.text.toLowerCase().indexOf(first.source)
     if(at>=0)details(body,'核对引用位置', (at>75?'…':'')+q.text.slice(Math.max(0,at-75),at+first.source.length+82)+(q.text.length>at+first.source.length+82?'…':''))
   }
   if(!chronological&&own&&change){
    const d=disclosure(body,name(q.i)+' 的首稿与相关表述');d.classList.add('frDetail')
    card(d,own,'独立判断')
    note(d,'按原话中的修订用语摘录，是否改变立场请对照全文。')
   }
   if(!chronological){
    const ask=v.agenda?.ask?.find(x=>x.i===q.i&&x.source===p.source)
    if(ask?.question)details(body,'当时追问了什么？',ask.question)
    const follow=posts.find(x=>x.stage===2&&x.i===p.i&&(x.answered?.some(y=>y.source===q.source)||x.depends?.includes(q.source)))
    if(follow){let d=disclosure(body,'再看 '+name(p.i)+' 的后续发言');d.classList.add('frDetail');card(d,follow,'后续发言')}
   }
   if(v.decision)details(body,'已记录的决定',v.decision)
   if(document.body.dataset.power==='ac'&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&!document.hidden)cols.animate([{opacity:.65,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:180,easing:'ease-out'})
  }
  draw(0)
  const timeline=disclosure(lens,'按入档顺序逐条看');timeline.classList.add('frDetail','frOrder')
  const controls=el(timeline,'div','','frSteps'),story=el(timeline,'div','','frStory')
  let at=0
  const back=button(controls,'前项',()=>step(at-1));back.setAttribute('aria-label','上一步')
  const range=el(controls,'input');range.type='range';range.min=0;range.max=posts.length-1;range.step=1;range.value=0;range.setAttribute('aria-label','按入档顺序')
  const count=el(controls,'span')
  const next=button(controls,'后项',()=>step(at+1));next.setAttribute('aria-label','下一步')
  range.oninput=()=>step(Number(range.value))
  function step(i){at=Math.max(0,Math.min(posts.length-1,i));range.value=at;back.disabled=!at;next.disabled=at===posts.length-1;count.textContent=(at+1)+' / '+posts.length;story.replaceChildren();card(story,posts[at],v.plain?'原话':phaseName(posts[at].stage))}
  timeline.ontoggle=()=>{if(timeline.open)step(at)}
 }
 lens.scrollTop=savedScroll[n]
}


async function render(id){

 const gen=clear(),r=await request('read',{id})
 if(gen!==generation)return
 latest=r.items.at(-1)?.id||''
 history.parentElement.hidden=false;history.replaceChildren();option(history,'','最新一轮')
 const caption=(v,i)=>'第 '+i+' 轮 · '+v.state
 for(const [j,x] of r.items.slice().reverse().entries()){
   const o=option(history,x.id,caption(x,r.items.length-j))
   o.title=x.title
 }
 const t=r.current
 if(id&&!t&&!room.startsWith('task:local-')){warn.textContent='原轮次不可用，请核对原群。';return}
 snapshot=t||sampleRoom(current)
 pickedPair=0;savedScroll=[0,0,0]
 lensTab(viewTab,true)
 if(!t){history.parentElement.hidden=true;return compose()}
 history.value=t.id;history.hidden=r.items.length<2||!r.items.length;history.parentElement.hidden=history.hidden
 const head=el(main,'div','','titleblock')
 const pageTitle=el(head,'h3',cleanTitle(t))
 const ordered=r.items.findIndex(x=>x.id===t.id)+1
 const breakpoint=matchMedia('(max-width:530px)')
 const state=el(head,'div','','by'),progress=el(el(head,'div','','track'),'div')
 const memberMount=el(head,'div','','conversationWorkboard roomMemberBoard')
 const memberDesk=createHUDWorkboard(memberMount,window.__HUDCHAT_SHIM__||{})
 const early=el(head,'section','','early')
 early.setAttribute('aria-label','阶段回稿')
 const lineup=el(head,'div','','rr')
 const dutyGrid=el(head,'div','','duty-grid')
 const bridge=el(head,'div','','duty-meet')
 let grouped=false
 
 const details=disclosure(head,'分工与共同依据')
 details.append(dutyGrid)
 const roster=details.querySelector('summary')
 const brief=el(details,'div',t.brief||'等待分工','text')
 if(t.context)el(details,'div',t.context,'text')
 const panel=el(main,'div','','frResults')
 const feed=el(main,'div','','frFeed'),action=row(main)
 let n=0,last=-2
 const stop=button(action,'停止后续派发',async()=>{await request('stop',{id:t.id});await render(t.id)})
 async function paint(v){
   if(!v||v.id!==t.id||gen!==generation)return
   const changed=snapshot?.posts?.length!==v.posts.length
   snapshot=v
   if(changed&&viewTab&&!lens.querySelector('details[open]')&&!lens.contains(document.activeElement))lensTab(viewTab)
   updateNativeDesk(memberDesk,v)
   progress.parentElement.hidden=true
   lineup.replaceChildren()
   v.people.forEach((m,i)=>{
    const tag=el(lineup,'span',m.name.split(' · ')[0]+' · '+(v.memberState?.[i]||'准备中'),'seat')
    tag.title=v.plan?.roles?.[i]||''
   })
   for(const s of v.desktopMissing||[])note(lineup,(s==='neon'?'桌面 Gemini':'桌面 Claude')+' · 尚未收到')
   state.textContent=v.state==='讨论中'?phaseName(v.stage)+' · 已收 '+v.posts.length+' 份':v.state
   progress.style.width=(v.state==='待你决定'||v.decision?100:Math.min(96,8+v.posts.length/(v.people.length*3+1)*92))+'%'
   if(v.agenda?.question&&v.state==='讨论中'&&v.stage>=1)bridge.textContent='本轮争点 · '+v.agenda.question
   if(history.selectedOptions[0]&&history.value===v.id)history.selectedOptions[0].textContent=caption(v,ordered)
   if(v.brief)brief.textContent=v.brief
   if(v.continuityVersion===2&&v.plan?.units?.length){
     const drafts=v.posts.filter(p=>p.stage===0&&!p.withdrawn&&!p.outdated)
     const replies=v.posts.filter(p=>p.stage===1&&!p.withdrawn&&!p.outdated)
     const done=v.state!=='讨论中',n=v.people.length
     if(!done||v.gaps?.length){
       if(drafts.length){
          if(!early.children.length){
            const bar=row(early)
            el(bar,'span','先读到手的成果','by')
            const meter=el(bar,'span','','stamp')
            meter.setAttribute('role','status')
            el(early,'div','','muted')
          }
          const meter=early.querySelector('.stamp'),status=early.querySelector('.muted')
          const counts='首稿 '+drafts.length+' / '+n
          if(meter.textContent!==counts)meter.textContent=counts
          const summary=drafts.length<n?'以下是个人原文摘录。仍有 '+(n-drafts.length)+' 份待回，尚未汇合。':'首稿已齐。展开查看各自依据，讨论结论另列。'
          if(status.textContent!==summary)status.textContent=summary
          const sources=new Set(drafts.map(p=>p.source))
          for(const d of early.querySelectorAll('details'))if(!sources.has(d.dataset.source))d.remove()
          for(const p of drafts){
             if(!p.source||Array.from(early.querySelectorAll('details')).some(d=>d.dataset.source===p.source))continue
             const preview=el(early,'details')
             preview.dataset.source=p.source
             const summary=el(preview,'summary')
             el(summary,'span',v.people[p.i].name.split(' · ')[0],'key')
             el(summary,'span',passage(p.text),'excerpt')
             whole(preview,p)
          }
       }else early.replaceChildren()
     }else if(!early.querySelector('details[open]'))early.replaceChildren()
     if(!grouped){
       v.plan.units.forEach((u,i)=>{
        const unit=el(dutyGrid,'div','','duty')
        const line=row(unit)
        el(line,'span',u.code+'　'+u.scope,'by')
        el(line,'small','','jobstate')
        el(unit,'b',v.people[i].name,'agent')
        el(unit,'div',u.question,'jobq')
        el(unit,'div','交付 · '+u.deliver,'muted')
       })
       grouped=true
     }
     const hasGap=!!v.gaps?.length
     if(done&&!hasGap&&dutyGrid.parentNode===head)details.insertBefore(dutyGrid,brief)
     for(const [i,unit] of Array.from(dutyGrid.children).entries()){
       unit.classList.toggle('arrived',drafts.some(p=>p.i===i))
       unit.classList.toggle('gap',v.gaps?.includes(i)===true)
       unit.querySelector('.jobstate').textContent=v.memberState?.[i]||'准备中'
     }
     if(!done||hasGap){
       state.textContent=(done?v.state:phaseName(v.stage))+'　·　分工 '+drafts.length+'/'+n+'　·　讨论 '+replies.length+'/'+n
       progress.style.width=Math.min(97,Math.round(100*(drafts.length+replies.length)/(2*n+1)))+'%'
     }
     lineup.hidden=true
     bridge.hidden=false
     bridge.classList.toggle('arrived',!!v.collected)
     if(v.agenda?.question&&v.stage>=1&&!hasGap&&v.state==='讨论中')bridge.textContent='正在讨论 · '+v.agenda.question
     else bridge.textContent=hasGap?'待核的成员会保留原单。回到原聊天说「恢复会谈」，只继续缺少的步骤。':
       v.collected?(replies.length===n?'全员讨论收齐 · '+(v.decision?'保留你的选择':'汇总和决定分开记录'):'分工已收齐 · 大家在核对同一版成果'):
       '收齐每个人的成果后，再一起讨论。'
   }
   pageTitle.textContent=cleanTitle(v)
   if(v.state!=='讨论中'){
   layout?.abort()
   layout=new AbortController()
   const reflow=()=>{
    if(!breakpoint.matches){
      if(pageTitle.parentNode!==head)head.prepend(pageTitle)
      if(lineup.parentNode!==head)head.insertBefore(lineup,details)
      roster.textContent='分工与共同依据'
      return
    }
    if(lineup.parentNode!==details)details.insertBefore(lineup,brief)
    if(pageTitle.parentNode!==details)details.insertBefore(pageTitle,lineup)
    roster.textContent='议题、分工与共同依据'
    }
    reflow()
    breakpoint.addEventListener('change',reflow,{signal:layout.signal})
   }
   if(v.state!=='讨论中'&&v.vote?.question&&!v.decision)state.textContent='已收 '+v.posts.length+' 份回稿'+(v.gaps?.length?' · '+v.gaps.length+' 项待核':'')
   if(v.people.length){
     const total=v.people.length,got=new Set(v.posts.filter(p=>p.stage===0&&p.i>=0&&p.i<total&&cleanPosts(p)).map(p=>p.i)).size
     state.classList.add('frState');state.style.setProperty('--fr-value',(100*got/total)+'%')
     state.dataset.complete=String(got===total)
     const count=el(state,'span','首稿 '+got+' / '+total,'frReceived')
     count.title='按有公开首稿的成员统计，收齐不代表内容已核验'
   }
   for(const p of v.posts.slice(n)){
     if(last!==p.stage){last=p.stage;el(feed,'h3',phaseName(last))}
     const box=el(feed,'section','','card'+(p.i<0?' result':'')),line=row(box)
     if(v.continuityVersion===2&&p.i>=0&&v.plan?.units?.[p.i]){
       const u=v.plan.units[p.i],a=(v.agenda||v.collected)?.ask?.find(o=>o.i===p.i)
       if(p.stage===0)note(disclosure(box,u.code+' · 原问题'),u.question)
       if(p.artifact?.kind==='file')note(box,'原单文件 · '+p.artifact.name+' · 正文已核对，聊天返回中断')
       if(p.stage===2&&p.answered?.length){
        const questions=disclosure(box,'这次回应了 '+p.answered.length+' 条追问')
        for(const target of p.answered)note(questions,(v.people[target.from]?.name||'成员')+' · '+target.text)
       }
       if(p.stage===1&&a)note(box,'回应 '+v.people[a.peer]?.name+' · '+v.plan.units[a.peer].scope)
     }
     if(p.artifact?.kind==='local-html'&&p.source&&!p.withdrawn&&!p.outdated){
       const a=row(box)
       button(a,'保存作品源码 · '+p.artifact.name,async()=>{
         const doc=await request('source-file',{id:v.id,source:p.source})
         if(gen!==generation||!valid()||doc.hash!==p.artifact.hash)return
         const u=URL.createObjectURL(new Blob([doc.source],{type:'text/plain;charset=UTF-8'}))
         const link=document.createElement('a');link.href=u;link.download=doc.name;link.click()
         setTimeout(()=>URL.revokeObjectURL(u),20000)
       })
       note(a,'已核对 · '+Math.ceil(p.artifact.bytes/1024)+' KiB · 以文本保存')
     }
     box.dataset.member=p.i
     const who=p.i<0?v.coordinator.name:v.people[p.i].name
     if(cleanPosts(p))button(line,who,()=>{
       const list=snapshot.posts.filter(cleanPosts),ix=list.findIndex(x=>x===p||x.source&&x.source===p.source)
       if(ix>=0)window.folioOriginal(list.map(x=>({...x,name:x.i<0?v.coordinator.name:v.people[x.i]?.name,stage:phaseName(x.stage)})),ix,line.querySelector('button'))
     },'by frGo')
     else el(line,'span',who,'by')
     if(p.late||p.withdrawn||p.outdated)el(line,'span',p.withdrawn?'已撤回':p.outdated?'依据变更':'补收','status')
     el(line,'span',new Date(p.at).toLocaleTimeString('zh-CN',{hour12:false}),'stamp')
     const body=p.text.length>660||p.withdrawn||p.outdated?disclosure(box,'查看原文 · '+p.text.length+' 字'):box
     if(body!==box&&!p.withdrawn&&!p.outdated){
       if(p.stage===3)body.open=true
       else box.insertBefore(el(box,'div',p.text.slice(0,136)+'…','muted text'),body)
     }
     el(body,'div',p.text,'text')
     const source=disclosure(box,'记录与操作');source.classList.add('frRecord')
     if(p.source){sourceTag(source,p.source).title=p.source;source.querySelector('code').textContent=p.source}
     if(p.source&&t.id===latest&&!p.withdrawn&&t.state!=='讨论中'){
       const d=disclosure(source,'撤回依据')
       note(d,'保留原件。引用它的后续结论将标为需复核。')
       button(d,'确认撤回',async()=>{await request('withdraw',{id:v.id,source:p.source,version:v.version,confirm:true});await render(v.id)})
     }
     n++
   }
   if(v.state==='讨论中'){
     timer=setTimeout(async()=>{if(valid()&&gen===generation){try{const a=await request('read',{id:t.id});if(gen===generation){if(warn.textContent.startsWith('连接暂断'))warn.textContent='';await paint(a.current)}}catch(e){
         if(gen===generation&&valid()){warn.textContent='连接暂断，已保留当前位置。正在重读原单。'
           timer=setTimeout(()=>{if(gen===generation&&valid())paint(v).catch(()=>{})},2200)
         }
      }}},1300)
     return
   }
   stop.remove()
   const results=await openTurn(v,gen)
   if(gen===generation)panel.append(results)
 }
 await paint(t)
}

window.openRound=(g,startTab=0,roundID)=>{
 if(modal.open||document.body.matches('.locked,.protected')||!g?.group)return
 room=g.id;title=g.title;modal.replaceChildren()
 const head=el(modal,'div','','head'),a=row(head)
 el(a,'strong','一起讨论 · '+title).style.flex='1'
 button(a,'关闭',()=>modal.close())
 const b=row(head);button(b,'最新一轮',()=>render())
 

 history=el(b,'select');history.setAttribute('aria-label','历史讨论');history.onchange=()=>render(history.value).catch(e=>warn.textContent=e.message)
 warn=el(modal,'div','','warn');warn.setAttribute('role','status')
 viewTab=startTab===1?1:0;snapshot=null
 const strip=el(head,'nav','','lensTabs')
 tabButtons=['一起讨论','反驳对照'].map((name,i)=>button(strip,name,()=>lensTab(i)))
 main=el(modal,'div','','main')
 lens=el(modal,'div','','lens');lens.hidden=true
 document.body.append(modal);modal.showModal()
 lensTab(viewTab,true)
 render(roundID).catch(e=>warn.textContent=e.message)
}
modal.onclose=()=>{snapshot=null;layout?.abort();clearTimeout(timer);generation++;modal.replaceChildren();modal.remove();room=''}
const protect=()=>new MutationObserver(()=>{if(modal.open&&!valid())modal.close()}).observe(document.body,{attributes:true,attributeFilter:['class']})
if(document.body)protect();else document.addEventListener('DOMContentLoaded',protect,{once:true})
function setupLens(){
 const attach=()=>{
  const anchor=document.querySelector('#round-open')
  if(anchor&&!anchor.parentNode.querySelector('.lensOpen')){
   let last=anchor
   for(const [idx,label] of [[1,'反驳对照']]){
    const menu=document.createElement('button');menu.type='button';menu.className='note-action lensOpen'
    menu.textContent=label;menu.onclick=()=>window.openRound(current,idx)
    last.after(menu);last=menu
   }
  }
 }
 const heading=document.getElementById('heading')
 if(heading)new MutationObserver(attach).observe(heading,{childList:true,subtree:true})
 attach()
 const arg=new URLSearchParams(location.search)
 const id=arg.get('focusRoom')
 if(!/^task:[a-f0-9]{18}$/.test(id||'')||window!==window.top)return
 let ran=false,tries=0
 const boot=setInterval(()=>{
    if(++tries>120||document.body.matches('.locked,.protected')){clearInterval(boot);return}
    if(!window.hudWorkspace)return
    if(!ran){ran=true;document.body.classList.add('noside');window.hudWorkspace.routeTo(id);return}
    if(typeof current!=='undefined'&&current?.id===id&&current.group){
      clearInterval(boot)
      if(arg.get('view')!=='read')window.openRound(current,arg.get('view')==='clock'?2:1)
    }
 },150)
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setupLens,{once:true});else setupLens()
})()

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
 const label=group?'更多工具':'工作台工具'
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
  const linked=body.classList.contains('oneHeader')
  const rect=linked?{width:28,height:0,left:innerWidth-32,right:innerWidth-6,top:0,bottom:0}:key.getBoundingClientRect();if(!rect.width)return
  const z=key.currentCSSZoom||1,k={left:rect.left/z,right:rect.right/z,top:rect.top/z,bottom:rect.bottom/z,height:rect.height/z}
  const width=innerWidth/z,height=innerHeight/z
  const right=Math.max(4,width-k.left+4)
  rail.style.right=right+'px';rail.style.top=Math.max(2,k.top+(k.height-36)/2)+'px'
  rail.style.maxWidth=Math.max(56,width-right-Math.max(4,head.getBoundingClientRect().left/z+4))+'px'
  if(group)head.style.setProperty('--fr-space','0px')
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
   if(!q('.ovShortcut'))link('一起讨论','message','#round-open')
   link('对话','message','#dialog');link('群聊','message','#team');if(!parentDoc)link('思维流','window','#hudFlowJump')
   if(!hudViewKey&&!parentDoc)link('四视图','side','header .st2-trigger.qh-dial')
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
   quick('目录与搜索','find','.hq-launch');quick('同步','sync','#refreshBtn');if(!hudViewKey)quick('外观与通道','settings','#settingsBtn');quick('独立窗口','window','#openWideBtn')
   link('建立主目标','plus','.wb-empty .wb-summary',0,app)
   link(app.body.classList.contains('st2')?'原版动效':'增强动效','sun','#studio2-toggle',0,app)
   link('用量速览','clock','#topRatePill',0,app)
   for(const b of app.querySelectorAll('#mainSeg .seg-btn'))if(!group&&!b.offsetWidth)add(b.querySelector('.seg-full')?.textContent||b.textContent,'side',()=>b.click())
  }
  return actions
 }
 function build(){
   dismiss();rail.replaceChildren();extra.replaceChildren()
   const avail=(key.getBoundingClientRect().left-head.getBoundingClientRect().left)/(key.currentCSSZoom||1)
   const count=Math.max(0,Math.floor((avail-(group?158:101))/33))
   const list=getActions().filter(a=>!group||!['查找','反驳对照',...(innerWidth>570?['文件','用量']:[])].includes(a.name)),shown=group?[]:list.filter(a=>a.primary).sort((a,b)=>a.primary-b.primary).slice(0,count)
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
     if(['message','file','compare'].includes(a.sign)||['成员与来源','成员筛选','收起筛选'].includes(a.name))return 1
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
       if(!group&&canMove())extra.animate([{opacity:0,clipPath:'inset(0 0 calc(100% - 30px) calc(100% - 40px) round 16px)'},{opacity:1,clipPath:'inset(0 round 18px)'}],{duration:240,easing:'cubic-bezier(.18,.8,.24,1)'})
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
   if(!safe()||(!key.offsetWidth&&!body.classList.contains('oneHeader')))return
   soft=false;opened=true;body.classList.add('folioOpen');key.setAttribute('aria-expanded','true')
   build();move(true);anchor()
   if(focus&&!group)rail.querySelector('button')?.focus({preventScroll:true})
 }
 if(group){rail.style.setProperty('display','none','important');pinned=false}
 if(!group){
    pinned=false;rail.style.setProperty('display','none','important')
    const gear=make(host,'button','quickSettings')
    hint(gear,'外观与通道');gear.innerHTML=icon('settings')
    gear.onclick=()=>{if(safe())q('#settingsBtn')?.click()}
    host.insertBefore(gear,key)
    gear.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M9 4l1-2h4l1 2 2 1 2-.3 2 3.5-1 2v3.6l1 2-2 3.5-2-.3-2 1-1 2h-4l-1-2-2-1-2 .3-2-3.5 1-2v-3.6l-1-2 2-3.5 2 .3z"/></svg>'
    key.innerHTML=icon('more')
 }
 const inside=e=>[key,rail,extra].some(n=>n.contains(e.target))
 key.onclick=e=>{if(opened){close(true);soft=false}else {open(false);if(group&&focusKey&&extra.hidden){focusKey.click();if(e.detail===0)extra.querySelector('button')?.focus({preventScroll:true})}}}
 key.onpointerenter=key.onfocus=()=>{if(!opened)showTip(key)};key.onpointerleave=key.onblur=hideTip
 doc.addEventListener('pointerdown',e=>{if(!inside(e)){soft=false;close()}},true)
 doc.addEventListener('keydown',e=>{
  if(opened&&e.key==='Escape'&&!q('dialog[open]')&&!e.target.closest('input,textarea,[contenteditable=true]')){
   e.preventDefault();e.stopImmediatePropagation()
   if(group){close(true);key.focus({preventScroll:true})}else if(!extra.hidden){dismiss();key.focus({preventScroll:true})}else{close(true);key.focus({preventScroll:true})}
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
   const direct=make(host,'div','deskDirect');host.insertBefore(direct,key)
   for(const [label,glyph,target] of [['查找','find','#find'],['文件','file','#documents'],['用量','clock','#usage']]){
    const b=make(direct,'button','folioTool');hint(b,label);b.innerHTML=icon(glyph);b.onclick=()=>{if(safe())q(target)?.click()}
   }
   hint(key,'更多工具');key.innerHTML=icon('more')
   const st=make(document.head,'style','','.deskDirect{display:flex;gap:2px;align-items:center;flex:none}body.folio main>header .deskDirect .folioTool{display:grid!important;place-items:center;color:inherit;width:29px;height:30px;border:0;background:none;border-radius:10px;padding:0}.deskDirect .folioTool:hover{background:var(--pill)}@media(max-width:570px){body.folio main>header .deskDirect .folioTool:not(:first-child){display:none!important}}')
   const quick=make(host,'button','quickRead','对照');host.insertBefore(quick,key);hint(quick,'反驳对照')
   const taskKey=make(host,'button','ovShortcut','讨论');host.insertBefore(taskKey,quick);hint(taskKey,'本群讨论');taskKey.onclick=()=>{if(!safe())return;const b=q('#round-open');if(b)b.click();else parentDoc?.querySelector('#mainSeg [data-view=workboard]')?.click()}
   quick.onclick=()=>q('#heading .lensOpen')?.click()
   let previous=null
   const sync=()=>{let a=q('#heading .lensOpen');quick.hidden=!a;taskKey.hidden=!q("#round-open")
    if(previous!==a){previous=a;if(opened){build();anchor();if(group&&extra.hidden)focusKey.click()}}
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
 new MutationObserver(()=>{if(!safe()||(!key.offsetWidth&&!body.classList.contains('oneHeader'))){close(true);soft=false}else if(opened){anchor()}}).observe(body,{attributes:true,attributeFilter:['class','data-view']})
 addEventListener('resize',()=>{if(opened){build();anchor();if(group&&extra.hidden)focusKey.click()}})
 addEventListener('blur',()=>close())
 if(pinned)requestAnimationFrame(()=>open())
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init()
})()


;(()=>{const extra=document.createElement("style");extra.textContent="body.foldReady .foldKey,body.foldReady .quickRead{display:inline-flex!important;align-items:center;justify-content:center;flex:none!important;height:31px!important;width:33px!important;padding:0!important;cursor:pointer;color:var(--accent);background:var(--shade,#83756112)!important;border-radius:18px;border:1px solid var(--edge,#81775c24)!important;box-shadow:none;font:600 13px var(--ui-font,system-ui)}\nbody.foldReady .quickRead{width:auto!important;padding:0 11px!important;white-space:nowrap}\nbody.foldReady .quickRead[hidden],.foldTools[hidden]{display:none!important}\n.foldKey span{display:grid;grid-template-columns:6px 6px;gap:2px;rotate:0deg}\n.foldKey i{height:6px;width:6px;display:block;border-radius:2.5px;background:#398577}\n.foldKey i:nth-child(2){background:#c27047}.foldKey i:nth-child(3){background:#ce9e4d}.foldKey i:nth-child(4){background:#7086a1}\n.foldKey[aria-expanded=true] span{rotate:135deg;scale:1.12}\n.foldTools{position:fixed;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));z-index:2147483646;gap:4px;width:min(265px,calc(100vw - 18px));padding:8px;border-radius:20px;border:1px solid var(--edge,#87745635);background:var(--paper,var(--bg));color:var(--text);box-shadow:0 12px 36px #201b1621,0 2px 7px #201b1612;transform-origin:calc(100% - 18px) 0;overflow:auto;overscroll-behavior:contain}\n.foldTools button{border:none!important;background:transparent!important;text-align:left;border-radius:12px;min-width:0;padding:10px 9px;display:flex;align-items:center;gap:8px;cursor:pointer;font:500 13px/1.45 var(--ui-font,system-ui);color:inherit;height:auto;white-space:normal}\n.foldTools button:before{content:'';width:7px;height:7px;background:var(--dot);border-radius:3px;flex:none}\n.foldTools button:is(:focus-visible,:hover){background:var(--shade,#85796622)!important}\n@keyframes foldout{0%{opacity:0;transform:scale(.56) translateY(-9px)}75%{opacity:1;transform:scale(1.018)}100%{transform:none}}\n@keyframes poke{from{opacity:0;transform:translate(7px,-9px) scale(.93)}to{opacity:1;transform:none}}\n@media(prefers-reduced-motion:no-preference){body.foldReady[data-power=ac]:is(.st2,.studio) .foldKey span{transition:rotate .44s cubic-bezier(.2,1.48,.33,1),scale .3s}body.foldReady[data-power=ac]:is(.st2,.studio) .foldTools:not([hidden]){animation:foldout .29s cubic-bezier(.2,.76,.3,1);background:color-mix(in srgb,var(--paper,var(--bg)) 93%,transparent);backdrop-filter:blur(20px)}body.foldReady[data-power=ac]:is(.st2,.studio) .foldTools button{animation:poke .25s var(--lag) cubic-bezier(.17,1.2,.45,1) backwards}}\nbody.foldReady .topbar-right>:not(.foldKey),body.foldReady .topbar-left>.hq-launch{display:none!important}\nbody.foldReady .topbar{display:flex!important;align-items:center;min-height:43px!important;padding:5px 12px!important;gap:8px!important;flex-wrap:nowrap!important;height:auto!important}\nbody.foldReady .topbar-left{flex:1;min-width:0}body.foldReady .topbar-right{display:flex!important;flex:none!important;width:auto!important}\nbody.foldReady #mainSeg{flex:0 1 auto!important;width:auto!important;grid-area:auto!important;min-width:0}\n@media(max-width:830px){body.foldReady .topbar-left #topRatePill,body.foldReady .topbar .conn-dot,body.foldReady #mainSeg .seg-full{display:none!important}body.foldReady #mainSeg .seg-short{display:inline!important}body.foldReady #mainSeg .seg-btn{padding:4px 8px!important;min-width:0!important;white-space:nowrap}body.foldReady .topbar-left{flex:0 1 auto;overflow:hidden}body.foldReady .topbar{justify-content:space-between}}\n@media(max-width:510px){body.foldReady .topbar #qh-quick{min-width:30px!important;padding:4px!important}body.foldReady .topbar #qh-quick .qh-name{display:none!important}body.foldReady .topbar{padding:4px 6px!important;gap:4px!important}body.foldReady #mainSeg .seg-btn{padding:4px 6px!important;font-size:12px!important}}\nbody.studio.foldReady main>header{display:flex!important;align-items:center!important;gap:6px!important;min-height:43px!important;padding:6px 11px!important;flex-wrap:nowrap!important;height:auto!important}\nbody.studio.foldReady main>header :is(#usage,#mini-launch,#taskMenu,#handover,#hudFlowJump,.tabs),body.studio.foldReady main>header .st2-trigger:not(.qh-dial),body.studio.foldReady main>header #heading .sub{display:none!important}\nbody.studio.foldReady main>header #heading{order:0!important;flex:1 1 0%!important;min-width:0!important}\nbody.studio.foldReady main>header #heading b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:14px!important}\nbody.studio.foldReady:not(.filterUp) #models{display:none!important}\nbody.studio.foldReady #models{flex-wrap:nowrap;overflow-x:auto}\nbody.studio.foldReady #body{padding:5px 12px 36px!important}\nbody.studio.foldReady #body .msg{margin-block:5px!important;padding-block:2px!important;gap:7px!important}\nbody.studio.foldReady #body .msg .part{min-width:0;max-width:100%}\nbody.studio.foldReady #body .msg .meta{margin-block:0 3px!important;line-height:1.4;gap:5px}\nbody.studio.foldReady #body .msg .bubble{padding:8px 12px!important;line-height:1.58!important;border-radius:14px!important;box-shadow:none!important;overflow-wrap:anywhere}\nbody.studio.foldReady #body .msg .bubble p{margin:4px 0}\nbody.studio.foldReady #body .msg .bubble p:first-child{margin-top:0}\nbody.studio.foldReady #body .msg .bubble p:last-child{margin-bottom:0}\n@media(max-width:580px){body.studio.foldReady main>header #find{display:none!important}body.studio.foldReady main>header .qh-dial{min-width:30px!important;width:32px!important;padding:0!important}body.studio.foldReady main>header .qh-name{display:none}body.studio.foldReady main>header{padding:4px 8px!important;gap:4px!important}body.studio.foldReady #body{padding-inline:8px!important}}\nbody.foldReady #round .head{padding:8px 13px;display:flex;align-items:center;gap:7px}\nbody.foldReady #round .head>.rr:first-child{order:3;flex:0 0 auto}\nbody.foldReady #round .head>.rr:first-child strong{display:none}\nbody.foldReady #round .head>.rr:nth-child(2){order:2;flex:0 0 auto;margin:0}\nbody.foldReady #round .head>.rr:nth-child(2) button{display:none}\nbody.foldReady #round .head select{width:76px;min-width:0;font-size:12px;padding:6px}\nbody.foldReady #round .lensTabs{order:1;flex:1;margin:0}\nbody.foldReady #round .lensTabs button{padding:6px 4px;font-size:13px;white-space:nowrap}\nbody.foldReady #round .lens{padding:10px 15px 25px}\nbody.foldReady #round .lens .leaf{padding:10px 13px}\nbody.foldReady #round .lens .chosen{padding:9px 12px;margin:7px 0}\nbody.foldReady #round .lens .quoted{margin:6px 0;font-size:15px;line-height:1.62}\nbody.foldReady #round .lens .lineup{gap:3px;margin:6px 0;justify-content:flex-start}\nbody.foldReady #round .lens .lineup button{font-size:12px;flex:0 1 auto;padding:4px 9px;border:none;box-shadow:none;color:var(--dim)}\nbody.foldReady #round .lens .lineup button[aria-pressed=true]{background:var(--shade);color:var(--ink)}\nbody.foldReady #round .lens .pair{align-items:start}\nbody.foldReady #round .lens .stepper{margin:4px 0}\nbody.foldReady #round .lens h3{font-size:15px;margin:4px 0 8px}\nbody.foldReady #round .main{padding:8px 14px 22px}\nbody.foldReady #round .duty-grid{align-items:start;gap:6px}\nbody.foldReady #round .duty{padding:9px 11px}\nbody.foldReady #round .card{padding:10px 12px;margin:6px 0}\nbody.foldReady #round .card[data-member]{padding:9px 3px;background:transparent;border:none;border-top:1px solid var(--line);border-radius:0}\nbody.foldReady #round .text{line-height:1.6}\nbody.foldReady .st2-cards[data-layout=\"1\"]{gap:8px!important;grid-auto-rows:8px!important;row-gap:0!important;align-items:start!important;grid-template-columns:repeat(auto-fill,minmax(min(182px,100%),1fr))!important}\nbody.foldReady .st2-cards[data-layout=\"1\"] .st2-item{height:auto!important;min-height:0!important;padding:10px 12px!important;gap:4px!important;align-self:start!important;grid-row-end:span var(--depth,18)}\nbody.foldReady .st2-cards[data-layout=\"1\"] .st2-item b{white-space:normal!important;display:block!important;max-height:none!important;overflow:visible!important;-webkit-line-clamp:unset!important;overflow-wrap:anywhere;line-height:1.47}\n@media(max-width:500px){body.foldReady #round .head{padding:6px;gap:4px}body.foldReady #round .head select{width:38px;padding:5px 2px}body.foldReady #round .head>.rr:first-child button{width:29px;padding:4px 0;font-size:0}body.foldReady #round .head>.rr:first-child button:after{content:'×';font-size:17px}body.foldReady #round .lensTabs button{font-size:12px;padding:6px 2px}body.foldReady #round .lens{padding-inline:10px}}\n\nbody.foldReady .foldTools button[hidden]{display:none!important}\nbody.foldReady .foldTools button.moreRow{grid-column:1/-1;justify-content:center;border-top:1px solid var(--line)!important;border-radius:0 0 12px 12px;color:var(--mute);font-size:12px;padding:7px}\nbody.foldReady .foldTools button.moreRow:before{display:none}\nbody.foldReady .foldKey svg{width:18px;height:18px;pointer-events:none}\nbody.foldReady .foldKey[aria-expanded=true] svg{transform:rotate(90deg)}\nbody.foldReady .hud-workbook:has(.wb-empty:not([open])){display:none!important}\n@media(prefers-reduced-motion:no-preference){body.foldReady[data-power=ac] .foldKey svg{transition:transform .36s cubic-bezier(.2,1.5,.33,1)}}\nbody.foldReady .foldKey:hover{border-color:var(--accent)!important}\nbody.foldReady .foldTools button:focus-visible{outline:2px solid var(--accent)}\nbody.foldReady #round .lens .clockrow{padding:5px 0}\nbody.foldReady #round .lens .rail{margin:8px 0}\n\nbody.foldReady #round .pairTools>summary{display:none}\nbody.foldReady #round .pairTools[open]{background:var(--tile);border-radius:14px;padding:8px 11px;margin:7px 0}\nbody.foldReady #round .pairTools[open] .lineup{margin:0}\nbody.foldReady #round .stepper button:last-child{background:var(--shade);color:var(--accent);border:0;font-size:16px;letter-spacing:1px}\nbody.foldReady #round .stepper button[aria-expanded=true]{transform:rotate(180deg)}\nbody.foldReady #round .stepper button{transition:transform .25s}\nbody.foldReady #round .lens>details:first-child:not([open]){float:right}\nbody.foldReady #round .lens>details:first-child summary{padding:3px}\nbody.foldReady #round .lens .pairTools[open]{animation:poke .2s ease-out}\nbody.foldReady #round .lensTabs{margin:0}\nbody.foldReady #round .lens .chosen{border-left:3px solid #bf764e;background:color-mix(in srgb,#bf764e 7%,var(--tile))}\nbody.foldReady #round .lens .leaf{border-radius:13px}\nbody.foldReady #round .lens .chosen+div.divider{margin:7px 0}\nbody.foldReady #round .lens .stepper button{font-variant-numeric:tabular-nums}\nbody.foldReady #round .titleblock:has(.duty-grid) .duty{height:auto}\nbody.foldReady #round .duty .muted{margin:3px 0}\nbody.foldReady #round .lens .leaf .stamp{display:none}\nbody.foldReady #round .lens .leaf .full{font-size:14px}\nbody.foldReady #round .lens .leaf .quoted{margin:4px 0;line-height:1.55}\nbody.foldReady #round .lens .leaf summary{padding:3px 0 0}\nbody.foldReady #round .lens .leaf details[open] .full{border:1px solid var(--edge)}\nbody.foldReady #round .lensTabs button{white-space:nowrap}\nbody.foldReady .foldKey span{grid-template-columns:4px 4px 4px;gap:3px}\nbody.foldReady .foldKey i{width:4px;height:4px}\nbody.foldReady .foldKey i:last-child{display:none}\nbody.foldReady .foldKey[aria-expanded=true] span{rotate:90deg}\nbody.foldReady #round .head>[hidden]{display:none!important}\nbody[data-power=battery] #round .pairTools[open]{animation:none}\n@media(prefers-reduced-motion:reduce){body #round .pairTools[open]{animation:none!important}}\n";document.head.append(extra)})()

/* Folio · read through existing message objects only. Never keep a second
   transcript or infer a reply from its position in the history. */
;(()=>{
 const doc=document,root=()=>doc.body,q=(s,r=doc)=>r.querySelector(s)
 const make=(p,tag,cls='',text='')=>{let el=doc.createElement(tag);el.className=cls;el.textContent=text;p.append(el);return el}
 const action=(p,name,cls,fn,label=name)=>{
   let b=make(p,'button',cls,name);b.type='button';b.title=label;b.setAttribute('aria-label',label);b.onclick=fn;return b
 }
 const privateNow=()=>root().matches('.locked,.protected')||!!window.roomTools?.privateView?.()
 const readablePost=m=>m&&!m.private&&!m.privateNote&&!m.withdrawn&&!m.outdated&&m.visibility!=='private'&&!m.registration&&!m.progress
 const move=()=>{try{if(hudPrefRead('studio-v2-live')==='off')return false}catch{}
   return root().dataset.power==='ac'&&!doc.hidden&&!matchMedia('(prefers-reduced-motion:reduce)').matches}
 const remember=()=>{
   const sel=getSelection(),input=doc.activeElement,range=sel?.rangeCount&&!sel.isCollapsed?sel.getRangeAt(0).cloneRange():null
   const field=input?.matches('textarea,input[type="text"],input[type="search"]')?[input.selectionStart,input.selectionEnd,input.selectionDirection]:null
   return ()=>{
    if(privateNow())return
    if(input?.isConnected){input.focus({preventScroll:true});if(field)input.setSelectionRange(...field)}
    if(range?.startContainer.isConnected&&range?.endContainer.isConnected){sel.removeAllRanges();sel.addRange(range)}
   }
 }
 let dismissReader=null,dismissActions=null,restoreSelected=null
 const currentKey=()=>typeof current==='undefined'?null:current?.id
 const formatTime=t=>{if(!t)return '';let ms=Number(t)||Date.parse(t);return Number.isFinite(ms)?new Date(ms<1e11?ms*1000:ms).toLocaleTimeString('zh-CN',{hour12:false}):''}
 function showOriginal(source,first,opener){
   if(privateNow()||!source[first]||dismissReader)return
   const items=source.filter(x=>readablePost(x)&&x.text?.trim()),idx=items.indexOf(source[first]);if(idx<0)return
   const room=currentKey(),parent=opener?.closest('dialog[open]'),container=opener?.closest('.lens,.main,#scroll'),start=container?.scrollTop
   const restore=restoreSelected||remember();restoreSelected=null
   const viewer=make(root(),'dialog','frOriginal');viewer.setAttribute('aria-label','发言原话与上下文')
   const header=make(viewer,'div','frHead'),by=make(header,'div','frBy'),name=make(by,'b'),tag=make(by,'small')
   const content=make(viewer,'div','frContent');content.tabIndex=0
   const nav=make(viewer,'div','frFoot'),near=make(nav,'div','frNear'),row=make(nav,'div','frTurn')
   let page=idx,busy=false,anim,disposable=new AbortController()
   function finish(){
    if(!viewer.isConnected)return
    disposable.abort();dismissReader=null;anim?.cancel();viewer.close();viewer.remove()
    if(room!==currentKey()||privateNow()||parent&&!parent.open)return
    if(container?.isConnected&&Number.isFinite(start))container.scrollTop=start
    if(opener?.isConnected)opener.focus({preventScroll:true})
    restore()
   }
   function leave(now=false){
    if(now||!move()){finish();return}
    if(busy)return
    busy=true;anim?.cancel();anim=viewer.animate([{transform:getComputedStyle(viewer).transform,opacity:1},{transform:innerWidth<690?'translateY(38px) scale(.985)':'translateX(24px) scale(.98)',opacity:0}],{duration:145,easing:'ease-in'})
    anim.onfinish=finish
   }
   dismissReader=leave
   const close=action(header,'×','frX',()=>leave(),'关闭原话并返回')
   const prev=action(row,'上一条','',()=>draw(page-1),'上一条')
   action(row,'返回原处','frReturn',()=>leave())
   const next=action(row,'下一条','',()=>draw(page+1),'下一条')
   function draw(i,initial=false){
    if(i<0||i>=items.length||busy)return
    if(room!==currentKey()||privateNow()||parent&&!parent.open)return leave(true)
    const direction=i-page;page=i;const item=items[i]
    name.textContent=item.name;tag.textContent=[item.stage,formatTime(item.at),(i+1)+' / '+items.length].filter(Boolean).join('   ·   ')
    content.replaceChildren()
    const frame=make(content,'article','frText prose')
    // Use the same allowlisted Markdown path as chat. The unmodified source
    // stays available even when the formatted view was truncated in the feed.
    let raw=false
    function paint(){frame.replaceChildren()
     if(raw||typeof rich!=='function'||item.plain){frame.textContent=item.text;frame.classList.add('frRaw')}
     else{frame.classList.remove('frRaw');rich(frame,item.text)}
    }
    paint()
    let rawBtn=q('.frSource',header)
    if(!rawBtn){rawBtn=action(header,'原文','frSource',()=>{});header.insertBefore(rawBtn,close)}
    rawBtn.hidden=!!item.plain||typeof rich!=='function';rawBtn.textContent='原文';rawBtn.setAttribute('aria-pressed','false')
    rawBtn.onclick=()=>{let offset=content.scrollTop/Math.max(1,content.scrollHeight-content.clientHeight);raw=!raw;paint();rawBtn.textContent=raw?'排版':'原文';rawBtn.setAttribute('aria-pressed',String(raw));content.scrollTop=offset*(content.scrollHeight-content.clientHeight)}
    if(item.source)make(content,'small','frRef','记录编号  '+item.source)
    content.scrollTop=0;prev.disabled=i===0;next.disabled=i===items.length-1
    near.replaceChildren();near.setAttribute('role','group');near.setAttribute('aria-label','前后各两条公开发言')
    for(let j=Math.max(0,i-2);j<=Math.min(items.length-1,i+2);j++){
      const x=items[j],b=action(near,'','',()=>draw(j),'第 '+(j+1)+' 条 · '+x.name)
      make(b,'small','',String(j+1).padStart(2,'0'));make(b,'span','',x.name)
      if(i===j)b.setAttribute('aria-current','true')
    }
    if(!initial&&move())frame.animate([{opacity:.5,transform:'translateX('+(Math.sign(direction)*19)+'px)'},{opacity:1,transform:'none'}],{duration:215,easing:'cubic-bezier(.16,.85,.3,1)'})
   }
   viewer.oncancel=e=>{e.preventDefault();leave()}
   viewer.onclick=e=>{if(e.target!==viewer)return;let r=viewer.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)leave()}
   viewer.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();draw(page+(e.key==='ArrowLeft'?-1:1))}}
   parent?.addEventListener('close',()=>leave(true),{once:true,signal:disposable.signal})
   const viewport=window.visualViewport
   function resize(){viewer.style.setProperty('--fr-vh',(viewport?.height||innerHeight)+'px')}
   viewport?.addEventListener('resize',resize,{signal:disposable.signal});resize()
   let drag=null
   header.onpointerdown=e=>{if(e.target.closest('button')||innerWidth>=690)return;drag=e.clientY;header.setPointerCapture(e.pointerId)}
   header.onpointermove=e=>{if(drag===null||!move())return;viewer.style.translate='0 '+Math.max(0,e.clientY-drag)+'px'}
   header.onpointerup=e=>{if(drag===null)return;let dy=e.clientY-drag;drag=null
    if(dy>68)leave();else{if(move())viewer.animate([{translate:viewer.style.translate},{translate:'0 0'}],{duration:180,easing:'ease-out'});viewer.style.translate=''}}
   header.onpointercancel=()=>{drag=null;viewer.style.translate=''}
   draw(idx,true);viewer.showModal();content.focus({preventScroll:true})
   if(move())anim=viewer.animate([{opacity:.35,transform:innerWidth<690?'translateY(55px) scale(.98)':'translateX(32px) scale(.985)'},{opacity:1,transform:'none'}],{duration:285,easing:'cubic-bezier(.2,.88,.25,1)'})
 }
 window.folioOriginal=showOriginal
 const allPosts=()=>[...doc.querySelectorAll('#body .msg')].filter(n=>readablePost(n.message)&&n.message.body?.trim())
 function openPost(msg,opener){
   if(privateNow()||!msg.isConnected)return
   const rows=allPosts()
   const items=rows.map(n=>{const m=n.message;return {name:q('.meta b',n)?.textContent||m.model||m.who,stage:m.kindText,at:m.ts,text:m.body,plain:m.role==='user'||m.sharedNote}})
   showOriginal(items,rows.indexOf(msg),opener)
 }
 function actions(msg,trigger){
   if(privateNow())return
   const wasOpen=trigger.getAttribute('aria-expanded')==='true'
   dismissActions?.();if(wasOpen)return
   const room=currentKey(),restore=restoreSelected||remember();restoreSelected=null
   const box=make(root(),'div','frActions')
   box.setAttribute('role','group');box.setAttribute('aria-label','这条消息的操作')
   const valid=()=>room===currentKey()&&msg.isConnected&&!privateNow()
   const dismiss=(focus=false)=>{
    box.remove();dismissActions=null;trigger.setAttribute('aria-expanded','false')
    if(focus&&valid()){trigger.focus({preventScroll:true});restore()}
   }
   dismissActions=dismiss;trigger.setAttribute('aria-expanded','true')
   const m=msg.message
   const details=[q('.host',msg)?.textContent,...[...msg.querySelectorAll('.turn-state,.turn-basis,.target')].map(e=>e.textContent),q('time',msg)?.title].filter(Boolean)
   if(details.length)make(box,'small','frMetaDetail',details.join('  ·  '))
   if(readablePost(m))action(box,'原话与前后文','',()=>{dismiss();if(valid()){restoreSelected=restore;openPost(msg,trigger)}})
   for(const orig of msg.querySelectorAll('.meta > button:not(.frToggle),.reading-links button')){
    if(orig.disabled||orig.hidden)continue
    const name=orig.classList.contains('hud-pin')?orig.title:orig.textContent.trim()||orig.title||orig.getAttribute('aria-label')
    if(!name)continue
    action(box,name,'',()=>{dismiss(true);if(valid())orig.click()},orig.title||name)
   }
   const r=trigger.getBoundingClientRect(),w=box.offsetWidth,h=box.offsetHeight
   box.style.left=Math.max(6,Math.min(innerWidth-w-6,r.right-w))+'px'
   const above=r.bottom+h+12>innerHeight&&r.top>h+8
   box.style.top=Math.max(5,Math.min(innerHeight-h-5,above?r.top-h-5:r.bottom+5))+'px'
   box.style.transformOrigin='right '+(above?'bottom':'top')
   if(move())box.animate([{opacity:0,transform:'scale(.9)'},{opacity:1,transform:'none'}],{duration:165,easing:'ease-out'})
   if(trigger.matches(':focus-visible'))q('button',box)?.focus({preventScroll:true})
 }
 window.folioMessage=(msg,m)=>{
  if(root().classList.contains('mini')||!msg.querySelector('.meta')||msg.dataset.folio)return
  msg.dataset.folio='message'
  const meta=q('.meta',msg),name=q('b',meta)
  if(name&&readablePost(m)&&m.body?.trim()){
    const label=name.textContent;name.textContent=''
    const b=action(name,label,'frAuthor',()=>openPost(msg,b),label+' · 查看原话与上下文')
    b.onpointerdown=()=>{restoreSelected=remember()}
  }
  let toggle=action(meta,'','frToggle',()=>actions(msg,toggle),'消息操作')
  toggle.onpointerdown=()=>{restoreSelected=remember()}
  toggle.innerHTML='<svg viewBox="0 0 20 20" width="17" height="17" fill="currentColor" aria-hidden="true"><circle cx="4" cy="10" r="1.55"/><circle cx="10" cy="10" r="1.55"/><circle cx="16" cy="10" r="1.55"/></svg>'
  toggle.setAttribute('aria-expanded','false')
  if(m.kindText===name?.textContent||m.kindText==='公开回稿')msg.classList.add('frOrdinary')
  if(m.privateNote||m.historical||m.missingPacket||m.corrects||m.withdrawn)msg.classList.add('frCaution')
  if(m.body?.length<105&&!m.files?.length)msg.classList.add('frShort')
 }
 function mount(){
  const sc=q('#scroll'),wrap=q('#body');if(!sc||!wrap||root().classList.contains('mini'))return
  const rail=make(q('main'),'nav','frSections');rail.setAttribute('aria-label','发言位置')
  let marks=[],raf=0,oldTop=-1,layout=0
  function track(){
   raf=0;if(!marks.length||rail.hidden)return
   const line=sc.getBoundingClientRect().top+Math.min(sc.clientHeight*.35,200)
   let i=marks.findLastIndex(a=>a.msg.getBoundingClientRect().top<line)
   if(sc.scrollHeight-sc.clientHeight-sc.scrollTop<6)i=marks.length-1
   i=Math.max(0,i);if(oldTop===i)return
   marks[oldTop]?.key.removeAttribute('aria-current');marks[i]?.key.setAttribute('aria-current','true');oldTop=i
  }
  function rebuild(){
   layout=0;rail.replaceChildren();marks=[];oldTop=-1
   if(privateNow()||!root().classList.contains('in-group')||sc.clientWidth<865||root().classList.contains('folioWide')){rail.hidden=true;return}
   const posts=allPosts(),count=Math.min(14,posts.length,Math.floor(sc.clientHeight/29))
   rail.hidden=count<2;if(rail.hidden)return
   for(let i=0;i<count;i++){
    const index=Math.round(i*(posts.length-1)/(count-1)),msg=posts[index],label=(index+1)+' · '+q('.meta b',msg)?.textContent
    const key=action(rail,'','',()=>{if(!privateNow()&&msg.isConnected)msg.scrollIntoView({behavior:move()?'smooth':'instant',block:'start'})},label)
    marks.push({msg,key})
   }
   track()
  }
  function schedule(){if(!layout)layout=requestAnimationFrame(rebuild)}
  window.folioLocate=schedule
  new ResizeObserver(schedule).observe(sc)
  new MutationObserver(()=>{dismissActions?.();if(privateNow()||!q('.msg',wrap))dismissReader?.(true);schedule()}).observe(wrap,{childList:true})
  new MutationObserver(()=>{if(privateNow()){dismissActions?.();dismissReader?.(true);restoreSelected=null;rail.hidden=true}schedule()}).observe(root(),{attributes:true,attributeFilter:['class']})
  doc.addEventListener('pointerdown',e=>{if(!e.target.closest('.frActions,.frToggle,.frAuthor')){dismissActions?.();restoreSelected=null}},true)
  doc.addEventListener('keydown',e=>{if(e.key==='Escape'&&dismissActions){e.preventDefault();e.stopImmediatePropagation();dismissActions(true)}},true)
  sc.addEventListener('scroll',()=>{dismissActions?.();if(!raf)raf=requestAnimationFrame(track)},{passive:true})
  addEventListener('resize',()=>dismissActions?.());schedule()
 }
 if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',mount,{once:true});else mount()
})()

/* Keep useful wayfinding when the sidebar folds. No cached chat labels. */
;(()=>{
 function attach(){
  const doc=document,b=doc.body,find=id=>doc.getElementById(id),toggle=find('collapse'),sc=find('scroll'),paper=find('body'),side=doc.querySelector('aside'),main=doc.querySelector('main')
  if(!toggle||!sc||!paper||!side||b.classList.contains('mini'))return
  const power=()=>{try{if(hudPrefRead('studio-v2-live')==='off')return false}catch{}
    return b.dataset.power==='ac'&&!doc.hidden&&!matchMedia('(prefers-reduced-motion:reduce)').matches}
  const quiet=()=>b.matches('.locked,.protected')
  const spine=doc.createElement('nav')
  spine.className='frSpine';spine.setAttribute('aria-label','收起的侧栏');side.after(spine)
  const add=(id,label,fn)=>{
   const source=find(id)
   if(!source)return
   const button=doc.createElement('button');button.type='button';button.title=label;button.setAttribute('aria-label',label)
   const svg=source.querySelector('svg')?.cloneNode(true)
   if(svg)button.append(svg)
   else button.textContent=label.slice(0,1)
   const caption=doc.createElement('span');caption.textContent=label;button.append(caption)
   button.onclick=()=>{if(!quiet())fn()};spine.append(button);return button
  }
  const back=add('collapse','展开侧栏',()=>toggle.click())
  add('find','查找会话',()=>{toggle.click();find('filter')?.focus({preventScroll:true})})
  if(find('teams')){const btn=add('teams','任务群聊',()=>{toggle.click();const task=find('byTask');if(task&&!task.closest('[hidden]'))task.click();else{find('teams')?.click();find('byTask')?.click()}})
   btn.firstChild.remove();btn.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16v13H9l-5 4zM8 9h8m-8 4h5"/></svg>')}
  const privacy=add('privacy','隐藏会话',()=>find('privacy').click());if(privacy)privacy.classList.add('frBottom')
  let fx=null,sfx=null,bfx=null,previous=b.classList.contains('noside'),selection,field,scrollLock=0
  function anchor(){
    const edge=sc.getBoundingClientRect().top
    const el=[...paper.querySelectorAll('.msg')].find(n=>n.getBoundingClientRect().bottom>edge+2)
    if(!el)return null
    const part=[...el.querySelectorAll('.prose>*,.meta')].find(n=>n.getBoundingClientRect().bottom>edge+2)||el
    return [part,part.getBoundingClientRect().top-edge,paper.getBoundingClientRect().left]
  }
  function restore(a){
    if(!a||!a[0].isConnected||quiet())return
    const delta=a[0].getBoundingClientRect().top-sc.getBoundingClientRect().top-a[1]
    if(Math.abs(delta)>.5)sc.scrollTop+=delta
  }
  const canToggle=()=>!toggle.hidden&&!quiet()
  const before=()=>{if(!canToggle())return
    const el=doc.activeElement
    if(main.contains(el)&&el.matches('input,textarea,[contenteditable=true]'))field=el
    const s=getSelection();if(s?.rangeCount&&!s.isCollapsed&&paper.contains(s.anchorNode))selection=s.getRangeAt(0).cloneRange()
  }
  for(const n of [back,toggle])n.addEventListener('pointerdown',before)
  function sync(){
   let folded=b.classList.contains('noside')
   if(quiet()){field=selection=null;return}
   if(folded===previous)return
   previous=folded
   if(folded&&field?.isConnected&&field.offsetWidth){field.focus({preventScroll:true});field=null}
   if(folded&&selection?.startContainer.isConnected){const sel=getSelection();sel.removeAllRanges();sel.addRange(selection);selection=null}
   if(folded&&back.offsetWidth&&doc.activeElement===toggle)back.focus({preventScroll:true})
   if(!folded&&doc.activeElement===back)toggle.focus({preventScroll:true})
   if(folded&&power()&&back.offsetWidth){bfx?.cancel();bfx=spine.animate([{opacity:.3,transform:'translateX(-9px)'},{opacity:1,transform:'none'}],{duration:230,easing:'ease-out'})}
  }
  const toggled=toggle.onclick
  toggle.onclick=e=>{
    if(quiet())return
    const a=anchor(),from=main.getBoundingClientRect().left
    fx?.cancel();sfx?.cancel()
    toggled?.call(toggle,e)
    restore(a)
    if(power()){
     const dx=a?a[2]-paper.getBoundingClientRect().left:from-main.getBoundingClientRect().left
     if(Math.abs(dx)>1)fx=paper.animate([{transform:'translateX('+dx+'px)'},{transform:'none'}],{duration:310,easing:'cubic-bezier(.2,.85,.25,1)'})
     if(!b.classList.contains('noside'))sfx=side.animate([{clipPath:'inset(0 80% 0 0 round 16px)',opacity:.68},{clipPath:'inset(0 0% 0 0 round 0px)',opacity:1}],{duration:255,easing:'cubic-bezier(.2,.85,.25,1)'})
    }
    sync()
  }
  new MutationObserver(sync).observe(b,{attributes:true,attributeFilter:['class']})
  side.addEventListener('click',e=>{
   if(!e.target.closest('#threads .row')||!matchMedia('(max-width:520px)').matches||quiet())return
   field=selection=null;side.querySelector('.hc-drawer-close')?.click()
  })
  doc.addEventListener('click',e=>{
    if(!e.target.closest?.('#theme')||parent!==window)return
    b.dataset.theme=b.classList.contains('dark')?'dark':'light';if(window.__HUDCHAT_SHIM__)window.__HUDCHAT_SHIM__.theme=b.dataset.theme
  })
  doc.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!b.classList.contains('noside')&&!quiet()&&!doc.querySelector('dialog[open]')&&e.target===find('filter')&&!e.target.value&&!main.inert){
      toggle.click();(back.offsetWidth?back:toggle).focus({preventScroll:true})
    }
  })
  doc.addEventListener('click',e=>{
   const pin=e.target.closest?.('.hud-pin');if(!pin||!power())return
   const to=pin.closest('.meta')?.querySelector('time')
   to?.animate([{opacity:.52,transform:'scale(.95)'},{opacity:1,transform:'scale(1.04)',offset:.67},{transform:'none'}],{duration:215,easing:'ease-out'})
  })
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',attach,{once:true});else attach()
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
 let mode=read('mode')||'oil',pic=Number(read('pic'))||0,depth=Number(read('depth'))||49
 const make=(tag,cls,label)=>{const e=d.createElement(tag);e.className=cls;if(tag==='button')e.type='button';if(label)e.textContent=label;return e}
 const key=make('button','olioDrop'),menu=make('section','olioMenu')
 key.title='工作台外观';key.setAttribute('aria-label',key.title);key.setAttribute('aria-expanded','false')
 key.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="4"/><circle cx="9" cy="9" r="1.4"/><path d="m4 17 5-4 3 2 4-5 5 6"/></svg>' 
 if(!parentHost){
  if(group){if(!hudViewKey)q('.foldKey').before(key)}
  else q('.topbar-right').before(key)
  menu.hidden=true;menu.setAttribute('aria-label','工作台外观');b.append(menu)
 }
 if(!group){
  const bar=q('.topbar'),nav=q('#mainSeg'),left=q('.topbar-left')
  const btn=make('button','oNav'),caption=make('span','oCaption'),deck=make('div','oBacking')
  const paths=['M4 5h16v12H9l-5 4Z','M3 12h6l3-8 3 16 2-8h4','M5 5v14m0-7h15m-8-7v7m7 0v7','M4 20V9m8 11V4m8 16v-7','M20 12a8 8 0 1 1-8-8m0 8 9-9m-4 0v4h4']
  const svg=p=>'<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" stroke-width="1.55" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="'+p+'"/></svg>'
  btn.innerHTML=svg('M5 3.5h3.5Q10 3.5 10 5v3.5Q10 10 8.5 10H5Q3.5 10 3.5 8.5V5Q3.5 3.5 5 3.5ZM15.5 3.5H19q1.5 0 1.5 1.5v3.5Q20.5 10 19 10h-3.5Q14 10 14 8.5V5q0-1.5 1.5-1.5ZM5 14h3.5q1.5 0 1.5 1.5V19q0 1.5-1.5 1.5H5q-1.5 0-1.5-1.5v-3.5Q3.5 14 5 14ZM15.5 14H19q1.5 0 1.5 1.5V19q0 1.5-1.5 1.5h-3.5Q14 20.5 14 19v-3.5q0-1.5 1.5-1.5Z')
  caption.addEventListener('click',()=>btn.click())
  btn.title='工作台侧栏';btn.setAttribute('aria-label',btn.title);btn.setAttribute('aria-controls','mainSeg')
  bar.prepend(btn,deck);nav.after(caption)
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
  function readMotion(){try{return !b.classList.contains('atelierStill')&&hudPrefRead('studio-v2-live')!=='off'}catch{return false}}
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
 function apply(){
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
  if(!group&&location.origin!=='null'){q('#hudchatFrame')?.contentWindow?.postMessage({olioStyle:[mode,pic,depth]},location.origin)}
  for(const el of menu.querySelectorAll('[data-mode]'))el.setAttribute('aria-pressed',el.dataset.mode===mode)
  for(const el of menu.querySelectorAll('[data-pic]'))el.setAttribute('aria-pressed',on&&Number(el.dataset.pic)===pic)
  requestAnimationFrame(()=>window.dispatchEvent(new Event('resize')))
 }
 function close(focus){menu.hidden=true;key.setAttribute('aria-expanded','false');if(focus)key.focus({preventScroll:true})}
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
 range.oninput=()=>{depth=Number(range.value);val.textContent=depth+'%';b.style.setProperty('--o-depth',depth/100);if(!group&&location.origin!=='null')q('#hudchatFrame')?.contentWindow?.postMessage({olioDepth:depth},location.origin)}
 range.onchange=()=>set('depth',depth)
 depthLabel.append(range,val);menu.append(line,cards,depthLabel)
 key.onclick=()=>{
  if(!menu.hidden)return close(true)
  menu.hidden=false;key.setAttribute('aria-expanded','true')
  const rect=key.getBoundingClientRect(),z=key.currentCSSZoom||1
  menu.style.right=Math.max(6,(innerWidth-rect.right)/z)+'px';menu.style.top=(rect.bottom/z+7)+'px'
  if(b.dataset.power==='ac'&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&(group?hudPrefRead('studio-v2-live')!=='off':b.classList.contains('st2')))
   menu.animate([{opacity:.1,transform:'translateY(-6px) scale(.95)',clipPath:'inset(0 0 83% 65% round 18px)'},{opacity:1,transform:'none',clipPath:'inset(0 round 18px)'}],{duration:285,easing:'cubic-bezier(.18,.78,.22,1)'})
  line.querySelector('[aria-pressed=true]')?.focus({preventScroll:true})
 }
 d.addEventListener('pointerdown',e=>{if(!menu.hidden&&!key.contains(e.target)&&!menu.contains(e.target))close(false)},true)
 d.addEventListener('keydown',e=>{if(!menu.hidden&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close(true)}},true)
 window.addEventListener('blur',()=>{if(!menu.hidden)close(false)})
 if(parentHost||hudViewKey)window.addEventListener('message',e=>{
  if(e.source!==parent||(hudViewKey?e.data?.frameKey!==hudViewKey:e.origin!==location.origin))return
  const style=e.data?.olioStyle
  if(Array.isArray(style)&&['oil','original'].includes(style[0])&&Number.isInteger(style[1])&&style[1]>=0&&style[1]<9&&Number.isFinite(style[2])){
    [mode,pic,depth]=style;apply()
  }
  if(Number.isFinite(e.data?.olioDepth))b.style.setProperty('--o-depth',Math.max(37,Math.min(87,e.data.olioDepth))/100)
 })
 if(parentHost)b.addEventListener('atelier-paper-sync',e=>{
  const v=e.detail
  if(Array.isArray(v)&&['oil','original'].includes(v[0])&&Number.isInteger(v[1])&&v[1]>=0&&v[1]<9&&Number.isFinite(v[2])){
   [mode,pic,depth]=v;apply()
  }
 })
 window.addEventListener('storage',e=>{if(!parentHost&&e.key?.startsWith('olio2-')){mode=read('mode')||'oil';pic=Number(read('pic'))||0;depth=Number(read('depth'))||49;range.value=depth;val.textContent=depth+'%';apply()}})
 apply()
}
function start(){mount();if(!ready){setTimeout(mount,100);setTimeout(mount,500)}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start()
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
 // A read-only projection in both local HUD readers. Never examine message bodies.
 function init(){
   const container=document.getElementById('body'), head=document.getElementById('heading');
   if(!container||!head||!window.__HUDCHAT_SHIM__?.token)return;
   const box=document.createElement('details');box.className='hg-reader-plan';box.hidden=true;
   container.before(box);
   let key='', seq=0, stamp='', busy=false;
   function active(){
     if(document.hidden||document.body.matches('.locked,.protected')||window.roomTools?.privateView?.()||
        document.querySelector('.privacy-shield:not([hidden])')||typeof current==='undefined'||!current||current.isPrivate||current.privateNote||current.noStore||current.withdrawn||current.outdated||current.visibility==="private"||current.private||current.incognito||current.isIncognito||current.archived||current.hidden)return '';
     if(/^task:[a-f0-9]{18}$/.test(current.id))return current.id;
     if(/^alma:[\w-]{5,96}$/.test(current.id))return current.id;
     if(current.source==='alma'&&/^[\w-]{5,96}$/.test(current.id))return 'alma:'+current.id;
     if(current.source==='codex'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(current.id))return 'codex:'+current.id;
     return '';
   }
   function clear(){box.hidden=true;box.open=false;box.replaceChildren();stamp='';}
   function show(p){
     if(!p?.goal||!Array.isArray(p.units)||!p.units.length||p.units.length>10)return clear();
     const rows=[['共同目标',p.goal],['保留',p.bounds],['分工规则',p.rule],['共同验收',p.check],...p.units.map(u=>[u.scope,u.deliver])].filter(r=>r[1]);
     if(rows.flat().some(t=>typeof t!=='string'||t.length>780||/[<>@\x00-\x1f\u202a-\u202e\u2066-\u2069]|https?:|www\.|\/Users\/|私密|私人批注|密钥|凭据|验证码|原话|口令|密码|token|secret|bearer|sentinel|canary|sk-|password|api[-_ ]?key|(?:\d[ -]?){8}|[a-z0-9_-]{28,}/i.test(t)))return clear();
     const next=JSON.stringify([rows,p.provisional]);if(next===stamp)return;
     stamp=next;
     const title=document.createElement('summary');title.textContent=(p.provisional?'本机暂拟 · ':'共同目标 · ')+p.goal;box.replaceChildren(title);
     for(const [label,text] of rows){const para=document.createElement('p'),b=document.createElement('strong');b.textContent=label+'　';para.append(b,text);box.append(para)}
     if(window.parent!==window){
       const more=document.createElement('button');more.type='button';more.textContent='打开目标工作簿';
       more.onclick=()=>{if(active()===key){parent.postMessage({type:'hudchat-active-task',id:key.startsWith('alma:')?key:current.id,isTask:key.startsWith('task:')},location.origin);parent.postMessage({type:'hud-open-current-goal',scope:key},location.origin)}};
       box.append(more);
     }
     box.hidden=false;
   }
   async function refresh(force=false){
     const id=active();
     if(id!==key){key=id;seq++;clear();busy=false}
     else if(!force)return;
     if(!id||busy)return;
     const tag=++seq;busy=true;
     try{
       const token=window.__HUDCHAT_SHIM__.token;
       const get=async(path,opt={})=>{
         const r=await fetch(path,{...opt,cache:'no-store',redirect:'error',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},signal:AbortSignal.timeout(6000)});
         if(r.status===404)return null;
         if(!r.ok)throw Error();
         return r.json();
       };
       const packet=async name=>{
         const a=await get('/api/packet?path='+encodeURIComponent('~/AI-Collab/'+name)+'&token='+encodeURIComponent(token));
         if(a?.ok&&a.content.length<=32000)return JSON.parse(a.content);
         return null;
       };
       const d=await packet('目标工作簿/'+id.replace(':','-')+'.json');
       let p=d?.schema===1&&d.scope===id&&Number.isSafeInteger(d.revision)&&d.revision>0?d.plan:null;
       if(id.startsWith('alma:')){
         const draft=await packet('目标工作簿/draft-'+id.replace(':','-')+'.json').catch(()=>null);
         if(draft?.schema===1&&draft.scope===id&&Number.isSafeInteger(draft.at)&&draft.at===draft.revision&&draft.at>(d?.at||0)&&draft.at<=Date.now()+5000)p={...draft.plan,provisional:true};
       }
       if(!d&&id.startsWith('task:')&&tag===seq&&active()===id){
         const meta=await packet('群聊/'+id.slice(5)+'/.任务.json');
         if(meta?.task===id&&meta.host_source==='alma'&&tag===seq&&active()===id){
           const t=(await get('/api/roundtable',{method:'POST',body:JSON.stringify({op:'read',room:id})}))?.current;
           if(t?.plan&&!t.stale&&!t.withdrawn&&(!t.room||t.room===id))p={...t.plan,rule:'围绕同一目标独立交稿，对照证据复核分歧。未经确认不替本人决定。',units:t.plan.units.map(x=>({scope:x.scope,deliver:[x.question,x.deliver].filter(Boolean).join(' · ')}))};
         }
       }
       if(tag===seq&&active()===id)show(p);
     }catch{if(tag===seq)clear()}
     finally{if(tag===seq)busy=false}
   }
   const obs=new MutationObserver(()=>refresh());
   obs.observe(head,{childList:true,subtree:true});obs.observe(document.body,{attributes:true,attributeFilter:['class']});
   document.addEventListener('visibilitychange',()=>refresh(true));
   window.addEventListener('focus',()=>refresh(true));
   document.addEventListener('click',()=>queueMicrotask(()=>refresh()),true);
   setInterval(()=>{if(!document.hidden)refresh(true)},1500);refresh();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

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

;(()=>{const s=document.createElement('style');s.textContent=".qh-dial .qh-wheel i{border-radius:1px!important;background:currentColor!important;box-shadow:none!important;opacity:.84}\n.qh-dial .qh-wheel{background:none!important;box-shadow:none!important}\n@media(max-width:560px){body.foldReady button.ovShortcut:not([hidden]){font-size:12px!important;padding:4px!important}body.foldReady .ovShortcut:before{display:none}}\n.orbitDesk{--bg:var(--paper);--odDim:var(--second)}\n.orbitDesk .ovCore,.orbitDesk .ovMode[aria-pressed=true],.orbitDesk .ovKey[aria-expanded=true]{background:var(--text)!important;color:var(--paper)!important}\n.orbitDesk .ovStar,.orbitDesk .ovStar strong,.orbitDesk .ovStar span,.orbitDesk .ovLane strong,.orbitDesk .ovRow strong,.orbitDesk .ovMeta strong{color:var(--text)!important}\n.orbitDesk .ovStar{background:var(--paper)!important;border:1px solid var(--line)!important}\n.orbitDesk .ovStar[aria-pressed=true]{outline:2px solid var(--accent);outline-offset:2px}\n.orbitDesk .odMember .odInfo strong{white-space:normal!important;overflow-wrap:anywhere;line-height:1.3}\n.orbitDesk .odMember .odTop .odRing button.otBtn{width:38px!important;height:38px!important;left:-7px!important;bottom:-7px!important;display:grid;place-items:center}\n.orbitDesk .otBtn .otWatch{width:18px;height:18px}\n.orbitDesk .otRows .otRow{font-variant-numeric:tabular-nums}\n";document.head.append(s)})();
// The reader mounts the same workboard for the selected conversation only.
function attachConversationBoard(){
 const scroll=document.getElementById('scroll'),heading=document.getElementById('heading')
 if(!scroll||!heading)return
 const disclosure=document.createElement('details'),summary=document.createElement('summary')
 const status=document.createElement('div'),mount=document.createElement('div')
 disclosure.className='conversationWorkboard'
 summary.textContent='工作板'
 status.setAttribute('role','status')
 disclosure.append(summary,status,mount);scroll.before(disclosure)
 const style=document.createElement('style')
 style.textContent='.conversationWorkboard{flex:0 1 auto;min-height:0;max-height:50vh;overflow:auto;color:inherit;padding:3px 12px;border-block-end:1px solid var(--edge,#8884)}.conversationWorkboard>summary{cursor:pointer;font:inherit;font-size:12px;width:fit-content;padding:4px 2px}.conversationWorkboard>[role=status]{font-size:12px}.conversationWorkboard[hidden]{display:none!important}'
 document.head.append(style)
 let selected='',controller,desk,timer,last,observed=new Map()
 function selection(){
   if(document.body.matches('.locked,.protected')||window.roomTools?.privateView?.()||document.querySelector('.privacy-shield:not([hidden])'))return ''
   if(typeof current==='undefined'||!current||current.private||current.isIncognito||current.incognito||current.archived||current.hidden||current.visibility==='private')return ''
   return current.id||''
 }
 function reset(){
   clearTimeout(timer);controller?.abort();controller=null;desk=null;last=null;observed.clear();mount.replaceChildren();status.textContent=''
 }
 function reconcile(){
   const id=selection()
   if(id!==selected){reset();selected=id;disclosure.open=false}
   disclosure.hidden=!id
 }
 async function refresh(){
   reconcile()
   if(!selected||!disclosure.open||controller||document.hidden||window.hudHistoryPaused)return
   const key=selected,request=new AbortController();controller=request
   const get=async path=>{
     const res=await fetch(path,{cache:'no-store',headers:{Authorization:'Bearer '+window.__HUDCHAT_SHIM__.token},signal:AbortSignal.any([request.signal,AbortSignal.timeout(6000)])})
     if(!res.ok)throw Error()
     return res.json()
   }
   const valid=()=>!request.signal.aborted&&key===selection()&&disclosure.open&&!document.hidden&&!window.hudHistoryPaused
   try{
     const live=await get('/api/workboard?conversation=1')
     if(!valid())return
     // Existing hosts may still serve the original board endpoint.
     const data=live.board||await get('/api/state')
     if(!valid())return
     const result=projectLiveBoard(data,live.rows||[],observed,false,Date.now())
     const matches=result.rows.filter(r=>r.room===key||r.id===key||r.id==='alma:'+key||'alma:'+r.id===key)
     const ops={}
     matches.forEach((r,i)=>{
       const index=result.rows.indexOf(r)
       Object.entries(result.ops).filter(([,o])=>o.i===index).forEach(([id,o])=>{ops[id]={...o,i}})
     })
     last=matches;desk??=createHUDWorkboard(mount,window.__HUDCHAT_SHIM__)
     desk.board.hidden=!matches.length
     desk.update(key,matches,{scope:key,ops,size:matches.length,allBoard:true,active:true,posts:[],locate:i=>{
       const r=matches[i]
       if(r?.room&&selection()===r.room)window.openRound?.(current,0,r.round)
       else{disclosure.open=false;summary.focus()}
     }})
     status.textContent=matches.length?'':'当前会话没有进行中的工作。'
   }catch{
     if(valid()){
       status.textContent=last?.length?'连接中断 · 保留上次记录':'工作状态暂不可用，正在重试。'
       if(last?.length)desk.update(key,last.map(r=>({...r,active:false,state:'连接待核'})),{scope:key,size:last.length,ops:{},posts:[],active:false,allBoard:true})
     }
   }finally{
     if(controller===request){controller=null;reconcile();if(disclosure.open&&selected)timer=setTimeout(refresh,3100)}
   }
 }
 disclosure.ontoggle=()=>{if(disclosure.open)refresh();else reset()}
 new MutationObserver(reconcile).observe(heading,{subtree:true,childList:true,characterData:true})
 new MutationObserver(reconcile).observe(document.body,{attributes:true,attributeFilter:['class']})
 document.addEventListener('visibilitychange',()=>{reconcile();clearTimeout(timer);if(!document.hidden)refresh()})
 window.addEventListener('hud-history-resume',()=>{reconcile();clearTimeout(timer);refresh()})
 window.addEventListener('message',()=>queueMicrotask(reconcile))
 reconcile()
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',attachConversationBoard,{once:true});else attachConversationBoard()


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
;(()=>{
  // Defer lookup until the host's own deferred chat scripts have initialized.
  Object.defineProperty(window,'atelierCurrentRoom',{get(){
    if(document.body?.matches('.locked,.protected,.covered,.shielded'))return '';
    try{return typeof current==='object'?current?.id||'':''}catch{return ''}
  }});
})();

/* Unified Atelier */
;document.addEventListener("DOMContentLoaded",()=>{
 const d=document, body=d.body, q=s=>d.querySelector(s);
 function safe(s){return s && !s.private && !s.isIncognito && !s.incognito && !s.hidden && !s.archived && s.visibility!=='private' && !s.noStore}
 function allowed(){
  return !body.matches('.locked,.protected,.covered,.shielded,[inert]')&&!q('.privacy-shield:not([hidden])')&&!window.roomTools?.privateView?.()&&typeof current!=='undefined'&&!!safe(current)
 }
 function articles(){return allowed()?[...d.querySelectorAll('#body article.msg')].filter(e=>!e.hidden&&!e.message?.privateNote&&!e.message?.private&&e.querySelector('.prose')):[]}
 function marker(e){return e.dataset.event||e.message?.mid||e.dataset.ref||e.message?.sharedID||e}
 // Keep a position within the line, not its text. Do not retain ranges or text nodes.
 function lineMark(root, top) {
  if(!root)return
  const box=root.getBoundingClientRect()
  if(box.top>=top-1||box.bottom<=top||!root.closest('.prose'))return
  const scan=d.createTreeWalker(root,NodeFilter.SHOW_TEXT),range=d.createRange()
  let base=0
  for(let t=scan.nextNode();t;t=scan.nextNode()){
   const len=t.length
   if(!len)continue
   range.selectNodeContents(t)
   const r=range.getBoundingClientRect()
   if(!r.height||r.bottom<=top){base+=len;continue}
   // The first glyph whose centre has not scrolled past the top.
   let low=0,high=len
   while(low<high){
    const mid=low+Math.floor((high-low)/2)
    range.setStart(t,mid);range.setEnd(t,mid+1)
    const rc=range.getBoundingClientRect()
    if(rc.top+rc.height*.5<top)low=mid+1
    else high=mid
   }
   if(low===len){base+=len;continue}
   range.setStart(t,low);range.setEnd(t,low+1)
   const ch=range.getBoundingClientRect()
   if(ch.height)return {at:base+low,dy:ch.top-top}
   base+=len
  }
 }
 function lineShift(root,mark,top){
  if(!mark||!root)return
  let off=mark.at
  const scan=d.createTreeWalker(root,NodeFilter.SHOW_TEXT)
  for(let t=scan.nextNode();t;t=scan.nextNode()){
   if(off>=t.length){off-=t.length;continue}
   const range=d.createRange()
   range.setStart(t,off);range.setEnd(t,off+1)
   const box=range.getBoundingClientRect()
   if(box.height)return box.top-top-mark.dy
   return
  }
 }
 function anchor(){
  const s=q('#scroll'); if(!s||!allowed())return
  const y=s.getBoundingClientRect().top, e=articles().find(a=>a.getBoundingClientRect().bottom>y+1)
  if(!e)return
  const lines=[...e.querySelectorAll('.prose p,.prose li,.prose pre,.prose h2')],i=lines.findIndex(a=>a.getBoundingClientRect().bottom>y)
  const l=lines[i]||e
  const prose=lines[i]||e.querySelector('.prose')
  return {room:current.id,id:marker(e),i,dy:l.getBoundingClientRect().top-y,line:lineMark(prose,y)}
 }
 function restore(a){
  if(!a||!allowed()||a.room!==current.id)return false
  const e=articles().find(x=>marker(x)===a.id),s=q('#scroll')
  if(!e||!s||!s.clientHeight)return false
  const part=e.querySelectorAll('.prose p,.prose li,.prose pre,.prose h2')[a.i]
  const y=s.getBoundingClientRect().top,off=lineShift(part||(a.i===-1?e.querySelector('.prose'):null),a.line,y)
  s.scrollTop+=off??((part||e).getBoundingClientRect().top-y-a.dy)
  return true
 }
 function listVisible(){
  if(!allowed()||typeof rows==='undefined'||!Array.isArray(rows))return []
  const permitted=new Map(rows.filter(safe).map(r=>[String(r.id),r]))
  return Array.from(d.querySelectorAll('#threads .row[data-id]')).filter(el=>!el.hidden&&!el.closest('[hidden]')&&(permitted.has(el.dataset.id)||(el.classList.contains('room')&&/^task:[a-f0-9]{18}$/.test(el.dataset.id)&&!el.matches('.private,.hidden,[data-private]')&&!el.closest('details:not([open])')))).map(el=>{
   const r=permitted.get(el.dataset.id)||{id:el.dataset.id}
   return {id:r.id,title:el.querySelector('.name b')?.textContent||'未命名会话',by:el.querySelector('.sub')?.textContent.split('·')[0]?.trim()||(el.classList.contains('room')?'协作':'会话'),time:el.querySelector('time')?.textContent||'',now:r.id===current.id,el}
  })
 }
 function jump(e){if(!articles().includes(e))return; e.scrollIntoView({block:'center'});e.classList.add('a7land');setTimeout(()=>e.classList.remove('a7land'),1400)}
 window.atelierReader=Object.freeze({allowed,anchor,restore,articles,jump,listVisible,id:()=>allowed()?current.id:null})
 body.classList.add('a7reader')
 const bar=d.createElement('div'); bar.className='a7place';bar.setAttribute('aria-hidden','true')
 const sc=q('#scroll')
 if(sc){
  sc.before(bar)
  let pending=false
  function place(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;const n=sc.scrollHeight-sc.clientHeight;bar.style.transform='scaleX('+(n>1?Math.min(1,Math.max(0,sc.scrollTop/n)):0)+')'})}
  sc.addEventListener('scroll',place,{passive:true});new ResizeObserver(place).observe(q('#body')||sc);place()
 }
},{once:true})

;document.addEventListener('DOMContentLoaded',()=>{
 const body=document.querySelector('#body');if(!body)return
 function dedup(node){
  if(node.nodeType!==1)return
  for(const article of node.matches('article.msg.user')?[node]:node.querySelectorAll('article.msg.user')){
   const m=article.message,by=article.querySelector('.meta > b')
   if(by && m?.role==='user'&&!m.sharedNote&&!m.dispatch&&!m.model&&!m.peer&&!m.mid&&!m.kind&&typeof current!=='undefined'&&!current?.group){
    by.title=by.textContent;by.textContent='我'
   }
  }
  for(const host of node.matches('.host')?[node]:node.querySelectorAll('.meta .host')){
   const model=host.parentElement.querySelector('b.mod')
   if(!model)continue
   host.hidden=host.textContent.trim()===model.textContent.trim()
  }
 }
 dedup(body)
 new MutationObserver(changes=>{for(const c of changes)for(const node of c.addedNodes)dedup(node)}).observe(body,{subtree:true,childList:true})
})

