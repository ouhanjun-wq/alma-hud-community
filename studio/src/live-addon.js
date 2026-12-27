/* Alma Studio 2.0 · local HUD reader add-on. Only projects existing, visible
   rows. It never loads message text, saves chat data or uses a network API. */
(()=>{
 'use strict'
 if(window.__almaStudioInstalled2)return
 window.__almaStudioInstalled2=true
 const safe=()=>!document.hidden&&!document.querySelector('body.locked,body.protected,body.mini,.privacy-shield:not([hidden])')
 const $=q=>document.querySelector(q)
 const make=(type,text,cls)=>{let n=document.createElement(type);if(text)n.textContent=text;if(cls)n.className=cls;return n}
 function init(){
  if(!$('#threads')||!$('#collapse')||document.body.classList.contains('mini'))return
  const btn=make('button','四视图','st2-trigger');btn.title='浏览当前已显示的会话或任务群'
  $('#collapse').after(btn)
  const veil=make('dialog',null,'st2-panel')
  const header=make('div',null,'st2-top'),filter=make('input'),list=make('div',null,'st2-cards')
  filter.type='search';filter.placeholder='筛选当前可见记录';filter.setAttribute('aria-label','筛选当前可见记录')
  let sort=0,records=[],cards=new Map(),q='',raf=0
  const modes=['星图','网格','日历','索引'].map((x,i)=>{let b=make('button',x);b.onclick=()=>{sort=i;draw(true)};header.append(b);return b})
  const close=make('button','关闭 ×');close.onclick=()=>veil.close();header.append(close)
  const count=make('div',null,'st2-count')
  veil.append(header,filter,count,list);document.body.append(veil)
  function draw(moving=false){
   if(!safe()){veil.close();return}
   const before=new Map();for(const [id,b] of cards)if(b.isConnected)before.set(id,b.getBoundingClientRect())
   let data=records.filter(r=>[r.name,r.group,r.tool].join(' ').toLowerCase().includes(q))
   if(sort===0)data.sort((a,b)=>a.tool.localeCompare(b.tool)||b.ts-a.ts)
   if(sort===2)data.sort((a,b)=>b.ts-a.ts)
   if(sort===3)data.sort((a,b)=>a.name.localeCompare(b.name,'zh'))
   modes.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===sort)))
   count.textContent=data.length+' 条 · 原会话只读索引 · 点击回到原文'
   let fragment=document.createDocumentFragment(),last=''
   list.dataset.layout=sort
   for(const r of data){
    const day=r.ts&&Number.isFinite(r.ts)?new Date(r.ts).toLocaleDateString('zh-CN'):'日期未提供'
    let section=sort===0?r.tool:sort===2?day:sort===3?r.name[0]?.toUpperCase():''
    if(section&&section!==last)fragment.append(make('strong',section,'st2-key'))
    last=section
    let b=cards.get(r.id)
    if(!b){b=make('button',null,'st2-item');b.append(make('small',r.tool),make('b',r.name),make('small',day));b.onclick=()=>{
     const target=Array.from(document.querySelectorAll('#threads button.row[data-id]')).find(x=>x.dataset.id===r.id&&x.getClientRects().length)
     if(!safe()||!target){veil.close();return}
     veil.close();target.click()
    };cards.set(r.id,b)}
    fragment.append(b)
   }
   list.replaceChildren(fragment)
   if(!data.length)list.append(make('p','当前没有匹配项。可先在原侧栏展开项目或切换到按会话。'))
   const target=data.map(r=>[cards.get(r.id),before.get(r.id),cards.get(r.id).getBoundingClientRect()])
   if(moving&&document.body.dataset.power==='ac'&&!matchMedia('(prefers-reduced-motion: reduce)').matches)target.forEach(([b,a,z],i)=>{
    if(!a||!z.width||!a.width||i>100)return
    b.animate([{transform:'translate('+(a.x-z.x)+'px,'+(a.y-z.y)+'px) scale('+a.width/z.width+','+a.height/z.height+')'},{transform:'none'}],{duration:510,delay:Math.min(i,12)*10,easing:'cubic-bezier(.2,.7,.22,1)',fill:'backwards'})
   })
  }
  btn.onclick=()=>{
    if(!safe()||veil.open)return
    const by=new Map()
    if(typeof rows!=='undefined'&&Array.isArray(rows))for(const item of rows)if(item&&item.id&&!item.private&&!item.incognito&&!item.hidden)by.set(item.id,item)
    records=Array.from(document.querySelectorAll('#threads button.row[data-id]')).filter(b=>b.getClientRects().length&&b.getAttribute('aria-hidden')!=='true').map(b=>{
      const r=by.get(b.dataset.id)
      return {id:b.dataset.id,name:b.querySelector('.name b')?.textContent||'未命名会话',tool:b.classList.contains('room')?'任务群聊':b.dataset.tool||'本机',ts:Number(r?.ts||b.dataset.studioDate)||0}
    })
    veil.showModal();draw();filter.focus({preventScroll:true})
  }
  filter.oninput=()=>{q=filter.value.trim().toLowerCase();cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>draw(true))}
  veil.onclose=()=>{records=[];cards.clear();list.replaceChildren();filter.value=q='';count.textContent=''}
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
  document.head.append(style)
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init()
})()
