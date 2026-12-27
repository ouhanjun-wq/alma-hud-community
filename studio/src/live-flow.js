/* Keep event IDs, replay cursors, ingest, and original native data intact. */
;(()=>{
 const find=id=>document.getElementById(id)
 function ready(){
  const header=find('mainSeg')
  if(!header||document.getElementById('studio2-toggle'))return
  let on=true;try{on=localStorage.getItem('studio-v2-live')!=='off'}catch{}
  const control=document.createElement('button')
  control.type='button';control.id='studio2-toggle';control.title='Studio 2 · 切换原版和增强过渡'
  function apply(){document.body.classList.toggle('st2',on);control.textContent=on?'2.0':'原版';control.setAttribute('aria-pressed',String(on))}
  control.onclick=()=>{on=!on;apply();try{localStorage.setItem('studio-v2-live',on?'on':'off')}catch{}}
  document.querySelector('.topbar-right')?.prepend(control);apply()
  const play=()=>on&&document.body.dataset.power==='ac'&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.hidden
  let transition
  header.addEventListener('click',e=>{
   const b=e.target.closest('[data-view]')
   if(!b||!play()||b.getAttribute('aria-current')==='page'||!document.startViewTransition||!e.isTrusted)return
   const box=document.querySelector('.main-views')
   if(!box)return
   e.stopImmediatePropagation();transition?.skipTransition()
   const views=Array.from(header.querySelectorAll('[data-view]'))
   document.documentElement.dataset.back16=views.indexOf(b)<views.indexOf(header.querySelector('[aria-current=page]'))?'1':'0'
   box.style.viewTransitionName='book'
   const active=document.startViewTransition(()=>{b.click()})
   transition=active;active.ready.catch(()=>{});active.finished.finally(()=>{if(transition===active){box.style.viewTransitionName='';delete document.documentElement.dataset.back16;transition=null}})
  },true)
  const emit=(id)=>{
   if(!play()||document.body.dataset.view!=='flow')return
   const node=Array.from(document.querySelectorAll('#nodeLayer .branch')).find(b=>b.dataset.id===id)
   if(!node)return
   for(const path of document.querySelectorAll('#edgeLayer .route .thread-line')){
    let g=path.parentElement;if(g.dataset.to!==id)continue
    const length=path.getTotalLength()
    path.animate([{strokeDasharray:length+' '+length,strokeDashoffset:length},{strokeDasharray:length+' '+length,strokeDashoffset:0}],{duration:310,easing:'ease-out'})
   }
   node.animate([{opacity:0,transform:'translateY(-3px) scale(.985)'},{opacity:1,transform:'none'}],{duration:250,delay:310,fill:'backwards',easing:'ease-out'})
   node.querySelector('img')?.animate([{transform:'scale(.88)'},{transform:'scale(1.1)'},{transform:'none'}],{duration:330,delay:390})
  }
  let baseline=null,scheduled=0
  const sync=()=>{
   scheduled=0
   const items=[...document.querySelectorAll('#nodeLayer .branch[data-id]')]
   const known=new Map(items.map(n=>[n.dataset.id,n]))
   const liveReplay=!!find('replayHud')&&!find('replayHud').hidden
   for(const g of document.querySelectorAll('#edgeLayer .route[data-from]')){
    const pending=[g.dataset.to,g.dataset.from].some(id=>known.get(id)?.classList.contains('is-future-replay'))
    g.classList.toggle('st2-wait',liveReplay&&pending)
   }
   const now=new Set(items.filter(n=>!n.classList.contains('is-future-replay')).map(n=>n.dataset.id))
   if(baseline&&liveReplay&&now.size>baseline.size&&now.size-baseline.size<=3)for(const id of now)if(!baseline.has(id))emit(id)
   baseline=now
  }
  const queue=()=>{if(!scheduled)scheduled=requestAnimationFrame(sync)}
  const nodes=find('nodeLayer')
  if(nodes){new MutationObserver(queue).observe(nodes,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});queue()}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready()
})()
