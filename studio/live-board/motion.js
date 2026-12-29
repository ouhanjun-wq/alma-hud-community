;(()=>{
 const saved=new WeakMap(),playing=new WeakMap()
 let origin=null
 const enabled=()=>document.body.dataset.power==='ac'&&!document.hidden&&!document.body.matches('.locked,.protected,.studio-still,.still')&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&localStorage.getItem('studio-v2-live')!=='off'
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
