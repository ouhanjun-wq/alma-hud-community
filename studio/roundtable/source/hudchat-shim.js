/* ==========================================================================
 * Embedded Original HUDChat Native WebKit Shim v3.0
 * - Maps window.webkit.messageHandlers.hud.postMessage({ op, key }) to /api/hudchat
 * - Removes retired coordinator label/avatar references completely
 * - Upgrades real-time group-chat auto-refresh with scroll anchor preservation
 * - Deduplicates legacy static 7-field shared context using Alma live native context
 * ========================================================================== */
(function () {
  'use strict';

  const SHIM = window.__HUDCHAT_SHIM__ || { token: '', palette: 'linen', theme: 'auto', motion: 'auto', mini: false };
  const TOKEN = SHIM.token || '';
  const tokQ = encodeURIComponent(TOKEN);
  const EXCLUDED_RE = /豆特|奶蛙|协调员|dot[-_\s]?coordinator|\bcoordinator\b/i;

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

  function applyPrefs() {
    if (!document.body) return;
    const { palette = 'linen', theme = 'auto', motion = 'auto', onAC } = SHIM;
    const isDark = theme === 'dark' || (theme === 'auto' && Boolean(sysDark?.matches));
    const enabled = motion !== 'off';
    const plugged = onAC === true;
    const reduced = Boolean(sysReduced?.matches);
    const enhanced = enabled && plugged && !reduced;
    document.body.dataset.palette = palette;
    document.body.dataset.theme = isDark ? 'dark' : 'light';
    document.body.dataset.power = enhanced ? 'ac' : 'battery';
    if (typeof window.theme === 'function') window.theme(isDark);
    else document.body.classList.toggle('dark', isDark);

    window.setDesktopPower?.({
      ac: plugged,
      enabled,
      glass: enhanced,
      reduced,
      size: Number(localStorage.getItem('hud-text')) || 15.5,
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
  function advanceReadGeneration(){
    epoch=Math.max(Date.now(),epoch+1);revision++;
    directoryRead=null;pendingLoads.clear();roomReads.clear();warmRequest=null;preload=null;presentedRoom='';
    window.hudReadGenerationDiscarded?.();
    clearTimeout(warmTimer);
    if(page){
      delete page.snapshot.complete;
      // Keep the visible tail and its button, but invalidate both kinds of
      // history jobs. Old completions cannot append or clear the new job.
      page={...page,request:null,loading:false};
      page.top.textContent='载入更早消息 ↑';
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
    top.textContent='载入更早消息 ↑'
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
    }catch{if(valid())job.top.textContent='点此重试 ↑';return}
    finally{if(valid())job.loading=false}
    if(valid())job.top.textContent='载入更早消息 ↑'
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
    }).catch(()=>false).finally(()=>{if(valid()){job.request=null;job.top.textContent='载入更早消息 ↑'}})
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
  window.hudLocalRoom = async (request) => {
    const response = await apiPost({op: 'localRoom', key: JSON.stringify(request)});
    if (!response || response.error) throw new Error(response?.error || '本地群聊读取失败');
    return response;
  };
  async function roomRead(op,key){
    if(privatePane())return Promise.resolve({error:'本机阅读已暂停，请开启后刷新。'});
    const issued=revision;
    if (key.startsWith('task:local-')) return window.hudLocalRoom({action:'detail', id:key, tail:op==='load'&&current?.id===key&&!data&&!window.hudSkipTail?.()});
    if (key === 'task:list') {
      if(op==='load'&&freshReads.delete(key))op='syncList';
      const [legacy, local] = await Promise.allSettled([apiPost({op,key}), window.hudLocalRoom({action:'list'})]);
      const base = legacy.value?.tasks ? legacy.value : {tasks:[]};
      if (!local.value && !legacy.value?.tasks) throw new Error('群聊列表读取失败');
      const rooms = local.value?.tasks || [];
      const active = rooms.filter(g => g.id !== 'task:local-demo' || g.count);
      const extra = base.tasks.length || active.length ? active : rooms;
      return {...base, tasks:[...base.tasks,...extra].sort((a,b)=>b.ts-a.ts)};
    }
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

  function scrubCoordinatorUi() {
    document.querySelectorAll('.seat-cell, .person, .row, option').forEach((el) => {
      if (el.closest('.group-lines') || el.matches('.seat-cell,.person,.row'))return;
      if (EXCLUDED_RE.test(el.textContent || '')) el.remove();
    });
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
        delete names.coordinator;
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
      scrubCoordinatorUi();
    });
    obs.observe(document.documentElement, { childList: true, subtree: true });
    document.querySelectorAll('img').forEach(fixImg);
    document.querySelectorAll('.group-lines.brief').forEach(injectSharedContextCard);
    scrubCoordinatorUi();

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

    // Add compact "思维流 ↗" jump pill in header
    const header = document.querySelector('main > header');
    if (header && !document.getElementById('hudFlowJump')) {
      const btn = document.createElement('button');
      btn.id = 'hudFlowJump';
      btn.type = 'button';
      btn.textContent = '思维流 ↗';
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
      if(!/^task:(?:[a-f0-9]{18}|local-(?:demo|[0-9a-f]{32}))$/.test(tid))return;
      if(msg.automatic && typeof current!=='undefined' && current?.id===tid)return;
      // Overlap the authorized host room read with the index, but only display
      // through the normal list selection. Drop stale reads on user navigation.
      if(msg.automatic && !pendingLoads.has(tid) && !document.querySelector('#threads .room')){
        const entry=preload={key:tid,request:(tid.startsWith('task:local-')?window.hudLocalRoom({action:'detail',id:tid}):head(tid)).catch(()=>null)};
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
 const sync=e=>{if(document.body)document.body.dataset.focus=!document.hidden&&e?.type!=='blur'&&document.hasFocus()?'focus':'blur'};
 window.addEventListener('focus',sync);window.addEventListener('blur',sync);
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
  $('#collapse').after(btn)
  const veil=make('dialog',null,'st2-panel')
  const header=make('div',null,'st2-top'),filter=make('input'),list=make('div',null,'st2-cards')
  filter.type='search';filter.placeholder='筛选当前可见记录';filter.setAttribute('aria-label','筛选当前可见记录')
  let sort=0,records=[],cards=new Map(),q='',raf=0
  let month=0,fan=true,part=0
  const aux=make('div',null,'st2-aux')
  const modes=['星图','网格','日历','索引'].map((x,i)=>{let b=make('button',x);b.onclick=()=>{sort=i;month=0;draw(true,true)};header.append(b);return b})
  const float=make('button','抽出 ↗')
  header.append(float)
  const independent=make('button','独立窗口 ↗')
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
    float.textContent=floating?'放回 ↙':'抽出 ↗'
  }
  rail.onpointerdown=e=>{
    if(!floating)return
    const dx=e.clientX-veil.offsetLeft,dy=e.clientY-veil.offsetTop
    rail.setPointerCapture(e.pointerId)
    rail.onpointermove=ev=>position(ev.clientX-dx,ev.clientY-dy)
    rail.onlostpointercapture=()=>rail.onpointermove=null
  }
  window.addEventListener('resize',()=>{if(floating)position(veil.offsetLeft,veil.offsetTop)})
  const close=make('button','关闭 ×');close.onclick=()=>veil.close();header.append(close)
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
  label.textContent=names[(drag.index+drag.amount+4)%4]
  if(allowed()){wheel.getAnimations().forEach(a=>a.cancel());wheel.style.transform='rotate('+(angle+Math.max(-270,Math.min(270,distance*3.2)))+'deg)'}
 })
 button.addEventListener('pointerup',e=>{
  if(drag?.id!==e.pointerId)return
  const last=drag;drag=null
  if(!last.moved)return
  ignore=true;setTimeout(()=>ignore=false,350)
  label.textContent='四视图'
  if(last.amount)select((last.index+last.amount+4)%4)
  else turn(angle)
 })
 function stop(){if(drag){drag=null;label.textContent='四视图';turn(angle)}}
 button.addEventListener('pointercancel',stop)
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
  const notify=()=>{if(window.parent!==window)window.parent.postMessage({type:'qh-views-state',mode:sort,open:veil.open,seq:ticket},location.origin)}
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
    if(e.source!==parent||parent===window||e.origin!==location.origin||e.data?.type!=='qh-open-views')return
    const {target,seq}=e.data
    if(!Number.isInteger(seq)||seq<=ticket||!(target===null||Number.isInteger(target)&&target>=0&&target<4))return
    ticket=seq;openViews(target)
  })
  veil.addEventListener('close',notify)
  if(parent!==window)parent.postMessage({type:'qh-ready'},location.origin)

  function draw(moving=false,reset=false){
   list.removeAttribute('aria-busy');captionHint()
   if(!safe()){veil.close();return}
   const animate=moving&&document.body.dataset.power==='ac'&&!matchMedia('(prefers-reduced-motion: reduce)').matches
   const before=new Map()
   if(animate){
    const cells=new Map()
    for(const [id,b] of cards)if(b.isConnected){
     let box=b.getBoundingClientRect()
     if(!box.width&&b.parentElement.classList.contains('st2-day')){
      const cell=b.parentElement
      if(!cells.has(cell))cells.set(cell,cell.lastElementChild.getBoundingClientRect())
      box=cells.get(cell)
     }
     before.set(id,box)
    }
   }
   for(const b of cards.values())b._stMotion?.cancel()
   if(reset)list.scrollTop=0
   let data=records.filter(r=>[r.name,r.group,r.tool].join(' ').toLowerCase().includes(q))
   if(sort===0)data.sort((a,b)=>a.tool.localeCompare(b.tool)||b.ts-a.ts)
   if(sort===2)data.sort((a,b)=>b.ts-a.ts)
   float.hidden=sort!==3||innerWidth<540||solo;independent.hidden=sort!==3||solo
   if(sort!==3&&floating)float.click()
   aux.replaceChildren()
   if(sort===3)data=data.filter(r=>r.room)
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
     b.append(make('small',r.tool),title,make('small',r.ts?new Date(r.ts).toLocaleDateString('zh-CN'):'日期未提供'))
     b.title=r.name
     b.onclick=()=>{const target=[...document.querySelectorAll('#threads button.row[data-id]')].find(x=>x.dataset.id===r.id&&x.getClientRects().length&&x.getAttribute('aria-hidden')!=='true')
       veil.close();if(target&&safe())target.click()}
     cards.set(r.id,b)
    }
    return b
   }
   if(sort===2){
    const key=t=>{let d=new Date(t);return d.getFullYear()*12+d.getMonth()}
    const months=[...new Set(data.filter(r=>r.ts).map(r=>key(r.ts)))]
    month=Math.min(month,Math.max(0,months.length-1))
    if(months.length){
     const m=months[month],year=Math.floor(m/12),mon=m%12
     for(const [label,step] of [['‹',1],[year+' 年 '+(mon+1)+' 月',0],['›',-1]]){
      let v=make(step?'button':'strong',label);v.disabled=!months[month+step];v.onclick=()=>{if(step){month+=step;part=0;draw(true,true)}};aux.append(v)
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
        if(dir){pg.disabled=part+dir<0||part+dir>=pages;pg.onclick=()=>{part+=dir;draw(true,true)}}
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
        if(over===i)return;over=i
        batch.forEach((el,k)=>{
          const distance=k-i
          el.style.setProperty('--dx',i<0||!distance?'0px':Math.sign(distance)*Math.max(0,46-Math.abs(distance)*6)+'px')
          el.classList.toggle('st5-pick',k===i)
        })
        const r=papers[i];caption.textContent=r?new Date(r.ts).toLocaleDateString('zh-CN')+'   ／   '+r.name:''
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
      deck.append(caption);fragment.append(deck)
     }else{
     for(const day of '一二三四五六日')fragment.append(make('small',day))
     for(let i=0;i<offset;i++)fragment.append(make('span'))
     for(let i=1;i<=days;i++){
      const day=make('section',null,'st2-day'),stack=piles[i]
      day.append(make('small','· '+String(i).padStart(2,'0')))
      if(stack.length>1){let toggle=make('button',stack.length+' 条');toggle.onclick=()=>{day.classList.toggle('spread');toggle.textContent=day.classList.contains('spread')?'收起':stack.length+' 条'};day.append(toggle)}
      stack.forEach((r,j)=>{let b=tile(r);b.classList.toggle('st2-deep',j<stack.length-4);b.style.setProperty('--k',Math.max(0,j-Math.max(0,stack.length-4))/Math.min(3,Math.max(1,stack.length-1)));day.append(b)})
      fragment.append(day)
     }
    }
    }
    const rest=data.filter(r=>!r.ts)
    if(rest.length){fragment.append(make('strong','日期未提供','st2-key'));for(const r of rest){let cell=make('section',null,'st2-day spread');cell.append(tile(r));fragment.append(cell)}}
   }else if(sort===0){
    const clusters=new Map()
    for(const r of data){if(!clusters.has(r.tool))clusters.set(r.tool,[]);clusters.get(r.tool).push(r)}
    const width=Math.max(256,list.clientWidth-22),cols=Math.max(1,Math.floor(width/464))
    for(const [tool,items] of clusters){
     for(let start=0;start<items.length;start+=12){
      const sub=items.slice(start,start+12),cluster=make('section',null,'st5-galaxy')
      const cap=make('strong',tool+'  ·  '+(start+1)+'–'+(start+sub.length))
      cluster.append(cap);fragment.append(cluster)
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
      svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');cluster.append(svg)
      sub.forEach((r,j)=>{
       const x=j%3===0?17:j%3===1?50:83,y=10+Math.floor(j/3)*26+(j%3===1?3:0)
       const line=document.createElementNS(svg.namespaceURI,'path')
       line.setAttribute('d','M50,50 Q'+(x*.58+21)+','+(y*.48+26)+' '+x+','+y);svg.append(line)
       const star=tile(r);star.style.setProperty('--sx',x+'%');star.style.setProperty('--sy',y+'%');cluster.append(star)
      })
     }
    }
   }else for(const r of data){
    const initial=r.name[0]?.toUpperCase()
    if(sort===3&&last!==initial){fragment.append(make('strong',initial,'st2-key'));last=initial}
    fragment.append(tile(r))
   }
   list.replaceChildren(fragment)
   if(!data.length&&sort===3&&!records.some(r=>r.room)&&!$('#teams')?.classList.contains('on')){
    count.textContent='群聊索引'
    float.hidden=true
    const go=make('button','切到 AI 协作并查看群聊 →','st2-groups')
    list.append(make('p','当前侧栏显示个人会话。群聊按任务归档，可切换后查看。'),go)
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
   if(!animate)return
   const box=list.getBoundingClientRect()
   const visible=r=>r&&r.width&&r.bottom>=box.top&&r.top<=box.bottom&&r.right>=box.left&&r.left<=box.right
   const target=[]
   for(const r of data){
    const b=cards.get(r.id)
    if(!b?.isConnected)continue
    let a=before.get(r.id)
    if(!a?.width&&sort===2)a={x:box.left+box.width*.5,y:box.top+box.height*.48,width:28,height:38}
    if(!a?.width)continue
    const z=b.getBoundingClientRect()
    if(!z.width||!z.height||(!visible(z)&&!visible(a)))continue
    if(a.width&&a.height&&visible(z)&&(a.y>box.bottom||a.y<box.top-a.height)){
     a={...a,x:Math.max(box.left,Math.min(a.x,box.right-a.width)),y:Math.max(box.top-a.height,Math.min(a.y,box.bottom)),width:a.width,height:a.height}
    }
    target.push([b,a,z,visible(z)])
   }
   target.sort((a,b)=>Number(b[3])-Number(a[3])).slice(0,48).forEach(([b,a,z],i)=>{
    b._stMotion=b.animate([{transform:'translate('+(a.x-z.x)+'px,'+(a.y-z.y)+'px) scale('+a.width/z.width+','+a.height/z.height+')'},{transform:'none'}],{duration:420,delay:Math.min(i,8)*6,easing:'cubic-bezier(.2,.7,.22,1)',fill:'backwards'})
   })
  }
  function collect(){
    const by=new Map()
    if(typeof rows!=='undefined'&&Array.isArray(rows))for(const item of rows)if(item&&item.id&&!item.private&&!item.incognito&&!item.hidden)by.set(item.id,item)
    records=Array.from(document.querySelectorAll('#threads button.row[data-id]')).filter(b=>b.getClientRects().length&&b.getAttribute('aria-hidden')!=='true').map(b=>{
      const r=by.get(b.dataset.id)
      if(by.has(b.dataset.id)===false&&!b.classList.contains('room'))return null;return {room:b.classList.contains('room'),id:b.dataset.id,name:b.querySelector('.name b')?.textContent||'未命名会话',tool:b.classList.contains('room')?'任务群聊':b.dataset.tool||'本机',ts:Number(r?.ts||b.dataset.studioDate)||0}
    })
    records=records.filter(Boolean)
  }
  btn.onclick=()=>{
    if(!safe()||veil.open)return
    if(document.body.classList.contains('noside'))$('#collapse').click()
    collect();month=0;part=0;veil.showModal();draw(false,true);filter.focus({preventScroll:true})
    if(!records.length){
     if(!q&&sort!==3){count.textContent='正在读取会话…';list.replaceChildren();list.setAttribute('aria-busy','true')}
     const pending=new MutationObserver(()=>{if(!safe()||!veil.open){pending.disconnect();return};collect();if(records.length){pending.disconnect();list.removeAttribute('aria-busy');draw(false,true)}})
     pending.observe($('#threads'),{childList:true,subtree:true});setTimeout(()=>{pending.disconnect();if(veil.open&&safe()&&list.hasAttribute('aria-busy')){list.removeAttribute('aria-busy');collect();draw(false,true)}},6000)
    }
  }
  filter.oninput=()=>{month=0;part=0;q=filter.value.trim().toLowerCase();cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>draw(true))}
  veil.onclose=()=>{if(veil.dataset.parked)return;cancelAnimationFrame(raf);if(floating)float.click();records=[];cards.clear();list.replaceChildren();filter.value=q='';count.textContent=''}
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
    shrink.className='st5-min';shrink.textContent='－';shrink.title='缩回入口，保留当前位置';shrink.setAttribute('aria-label','缩回入口')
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
async function compose(){
 clear()
 el(main,'h3','说一句话，就能开会')
 note(main,'请先启用插件设置中的多人协作。需要桌面两席时另启专用窗口接入。在 Alma 里说「开个会，帮我把首次使用流程拆开评审」。先各自完成一个问题，收齐再讨论。桌面成员需要独立空白窗口和对应型号，遇到其他对话会暂停。')
 note(main,'整理建议和你的决定分开保存。需要停下就说「停止会谈」。')
}
function phaseName(s){return ['分头实作','汇合讨论','定向回应','汇总与复盘','执行结果','定向返工'][s]||'分工'}
function cleanTitle(t){return t.plan?.goal||t.topic}
function disclosure(node,title){
 const d=el(node,'details');el(d,'summary',title);return d
}
function sourceTag(root,source){const mark=el(root,'code',source.slice(0,8),'stamp');mark.title=source;return mark}
// Present a complete passage from a public draft. Keep its full source reachable without a second request.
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
    if(output&&v.execution.state==='verified')el(exec,'div',output.text,'text')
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
async function render(id){
 const gen=clear(),r=await request('read',{id})
 if(gen!==generation)return
 latest=r.items.at(-1)?.id||''
 history.replaceChildren();option(history,'','历史讨论')
 const caption=(v,i)=>'第 '+i+' 轮 · '+v.state
 for(const [j,x] of r.items.slice().reverse().entries()){
   const o=option(history,x.id,caption(x,r.items.length-j))
   o.title=x.title
 }
 const t=r.current
 if(!t)return compose()
 history.value=t.id
 const head=el(main,'div','','titleblock')
 const pageTitle=el(head,'h3',cleanTitle(t))
 const ordered=r.items.findIndex(x=>x.id===t.id)+1
 const breakpoint=matchMedia('(max-width:530px)')
 const state=el(head,'div','','by'),progress=el(el(head,'div','','track'),'div')
 const early=el(head,'section','','early')
 early.setAttribute('aria-label','阶段回稿')
 const lineup=el(head,'div','','rr')
 const dutyGrid=el(head,'div','','duty-grid')
 const bridge=el(head,'div','','duty-meet')
 let grouped=false

 const details=disclosure(head,'分工与共同依据')
 const roster=details.querySelector('summary')
 const brief=el(details,'div',t.brief||'等待分工','text')
 if(t.context)el(details,'div',t.context,'text')
 const panel=el(main,'div')
 const feed=el(main,'div'),action=row(main)
 let n=0,last=-2
 const stop=button(action,'停止后续派发',async()=>{await request('stop',{id:t.id});await render(t.id)})
 async function paint(v){
   if(!v||v.id!==t.id||gen!==generation)return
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
   for(const p of v.posts.slice(n)){
     if(last!==p.stage){last=p.stage;el(feed,'h3',phaseName(last))}
     const box=el(feed,'section','','card'+(p.i<0?' result':'')),line=row(box)
     if(v.continuityVersion===2&&p.i>=0&&v.plan?.units?.[p.i]){
       const u=v.plan.units[p.i],a=(v.agenda||v.collected)?.ask?.find(o=>o.i===p.i)
       if(p.stage===0)note(box,u.code+' · '+u.question)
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
     el(line,'span',p.i<0?v.coordinator.name:'@'+(p.i+1)+' '+v.people[p.i].name,'by')
     if(p.late||p.withdrawn||p.outdated)el(line,'span',p.withdrawn?'已撤回':p.outdated?'依据变更':'补收','status')
     el(line,'span',new Date(p.at).toLocaleTimeString('zh-CN',{hour12:false}),'stamp')
     const body=p.text.length>660||p.withdrawn||p.outdated?disclosure(box,'查看原文 · '+p.text.length+' 字'):box
     if(body!==box&&!p.withdrawn&&!p.outdated){
       if(p.stage===3)body.open=true
       else box.insertBefore(el(box,'div',p.text.slice(0,136)+'…','muted text'),body)
     }
     el(body,'div',p.text,'text')
     const source=row(box)
     if(p.source){sourceTag(source,p.source).title=p.source;source.firstChild.textContent=p.source}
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

window.openRound=(g)=>{
 if(modal.open||document.body.matches('.locked,.protected')||!g?.group)return
 room=g.id;title=g.title;modal.replaceChildren()
 const head=el(modal,'div','','head'),a=row(head)
 el(a,'strong','一起讨论 · '+title).style.flex='1'
 button(a,'关闭',()=>modal.close())
 const b=row(head);button(b,'最新一轮',()=>render())


 history=el(b,'select');history.setAttribute('aria-label','历史讨论');history.onchange=()=>render(history.value).catch(e=>warn.textContent=e.message)
 warn=el(modal,'div','','warn');warn.setAttribute('role','status')
 main=el(modal,'div','','main');document.body.append(modal);modal.showModal()
 render().catch(e=>warn.textContent=e.message)
}
modal.onclose=()=>{layout?.abort();clearTimeout(timer);generation++;modal.replaceChildren();modal.remove();room=''}
const protect=()=>new MutationObserver(()=>{if(modal.open&&!valid())modal.close()}).observe(document.body,{attributes:true,attributeFilter:['class']})
if(document.body)protect();else document.addEventListener('DOMContentLoaded',protect,{once:true})
})()
