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
