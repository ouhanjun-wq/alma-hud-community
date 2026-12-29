  let desk,liveHost,remoteRows=[],lastFetch=0,fetching=false,serialBoard=0,offlineBoard=false;
  let singleReceipts=[],boardProblem="",pastGroups=[],boardBefore=new Map();const boardEnded=new Map();
  const sinceBoard=new Map();
  let lastBoardRequest=0,boardProbe=false,boardCounts=null
  function liveShortcut(){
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
    if(!active&&state.data&&!boardProbe&&!transport.isPanel&&Date.now()-lastBoardRequest>6500){
      lastBoardRequest=Date.now();boardProbe=true
      transport.api('/api/workboard',{cache:'no-store',signal:AbortSignal.timeout(5800)}).then(x=>{
        if(state.view==='workboard'||document.hidden)return
        remoteRows=x.rows||[];boardProblem='';liveShortcut()
      }).catch(()=>{if(state.view!=='workboard'){remoteRows=[];boardProblem='群聊状态待核'}}).finally(()=>boardProbe=false)
    }
  }
  setInterval(()=>{if(!document.hidden&&state.view!=='workboard')liveShortcut()},7500)
  document.addEventListener('visibilitychange',liveShortcut)

  function syncBoard(){
    const root=document.getElementById('pane-workboard')
    liveShortcut()
    if(document.body.matches('.locked,.protected')){boardEnded.clear();pastGroups=[];singleReceipts=[];boardBefore.clear()}
    if(!root||state.view!=='workboard'||document.hidden||document.body.matches('.locked,.protected')){
      if(liveHost){liveHost.remove();liveHost=null;desk=null;remoteRows=[];serialBoard++;fetching=false;lastFetch=0}
      return
    }
    if(!liveHost){
      liveHost=document.createElement('div');liveHost.className='allWork';root.replaceChildren(liveHost)
      liveHost.innerHTML='<div class="boardLead"><strong tabindex="-1">实时工作板</strong><span role="status"></span><button class="boardWait" hidden>定位等待项</button></div><div class="boardBlank"></div>'
      desk=workbench(liveHost);const last=document.createElement("section");last.className="lastWork";liveHost.append(last)
    }
    const d=state.data||{},now=Date.now(),graph=d.graph||{},map=new Map(),privateIds=new Set()
    const allowed=x=>x&&!x.archived&&!x.hidden&&!x.private&&!x.isIncognito&&!x.incognito&&x.visibility!=='private'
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
      map.set(id,{id,room:metric?.room,round:metric?.round,name:name||'型号待核',state:stateText,active:active&&!offlineBoard,group,metric,
       steps:[{key:0,name:group?'群聊':'单聊',detail:(group?'群聊 · ':'单聊 · ')+String(title||'当前任务').slice(0,80),done:false}]})
    }
    for(const r of remoteRows)if(allowed(r))add(r.id,r.name,r.state,r.active,true,r.title,{...r.metric,room:r.room,round:r.round})
    for(const n of graph.nodes||[]){
       if(!allowed(n)||!['running','waiting','waitingForApproval','blocked','starting','working'].includes(n.status))continue
       const id=n.sessionId||n.id
       const group=!!(n.parentIds?.length||n.leadNo||id.startsWith('subagent:')||d.tasks?.some(t=>t.hasBoard&&t.sources?.includes(id)))
       add(id,n.modelName||n.shortModel||n.host,n.statusLabel||n.status,['running','working','starting'].includes(n.status),group,names.get(id)||n.actionTitle,{sessionTokens:n.tokens?.total})
    }
    for(const a of d.almaThreads||[])if(allowed(a)&&a.isGenerating&&!map.has(a.id))add('alma:'+a.id,a.model,'生成中',true,false,a.title)
    for(const a of d.agents||[])if(allowed(a)&&a.id&&!map.has(a.id)&&!['done','failed','completed','stopped','idle'].includes(a.state||a.status))add('subagent:'+a.id,a.model||a.name,'协作中',true,true,a.title,{at:a.startedAt})
    for(const id of sinceBoard.keys())if(!map.has(id))sinceBoard.delete(id)
    const rows=[...map.values()],ops={}
    rows.forEach((x,i)=>{
      const op=x.metric||{},at=Number(op.at)||sinceBoard.get(x.id);
      ops[i]={i,at,state:x.active?'running':'waiting-check',ended:op.ended,tokens:op.tokens,stage:0,name:!x.active?'等待观察':op.at?'本步':'本次观察',sessionTokens:op.sessionTokens}
      delete x.metric
    })
    const count=rows.filter(x=>x.active).length
    boardCounts=[count,rows.length-count];liveShortcut()
    const summary=liveHost.querySelector('.boardLead span')
    summary.textContent=offlineBoard?'连接中断 · 保留上次记录':count+' 项工作中　'+(rows.length-count)+' 项当前等待或待核'
    const empty=liveHost.querySelector('.boardBlank')
    empty.hidden=!!rows.length
    empty.textContent=offlineBoard?'暂时无法刷新，正在重新连接。':!d.graph?'正在读取工作状态…':'未看到正在运行的任务。回稿与验收请回原会话核对。'
    desk.board.hidden=!rows.length
    desk.update('all-live',rows,{allBoard:true,ops,size:rows.length,active:!offlineBoard,posts:[]})
    desk.board.querySelector('.odTotal').textContent=rows.length+' 项'
    function jump(r){
      if(typeof window.hudSampleJump==='function')return window.hudSampleJump(r)
      if(!r.room&&!r.id)return
      pushPosition();autoOpened=true;setView('hudchat')
      const frame=document.getElementById('hudchatFrame')
      const select=()=>{if(state.view==='hudchat')frame.contentWindow?.postMessage({type:'hud-locate',boardRound:r.round,taskId:r.room,sessionId:r.room?undefined:r.id},location.origin)}
      if(state.hudchatLoaded)select();else frame.addEventListener('load',select,{once:true})
    }
    if(boardProblem){summary.textContent+=' · '+boardProblem;if(!rows.length)empty.textContent='正在等待可核实的状态。'}
    const cards=desk.board.querySelectorAll('.odGrid>.odMember:not(.odLeaving)')
    rows.forEach((x,i)=>{
      const c=cards[i];if(!c)return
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
      if(!id||!allowed(y)||privateIds.has(id)||map.has(id)||offlineBoard||!Number.isFinite(at)||at<=0||now-at>1800000||at>now+3000)continue
      const end={done:'活动结束',completed:'已完成',failed:'失败',stopped:'已停止',cancelled:'已取消',error:'异常'}[y.status]
      if(!end)continue
      boardEnded.set(id,{id,at,name:y.modelName||y.host,label:end+' · '+(names.get(id)||y.actionTitle||'查看记录').slice(0,55),issue:!['done','completed'].includes(y.status)})
    }
    for(const [id,item] of boardEnded)if(now-item.at>1800000||map.has(id)||privateIds.has(id))boardEnded.delete(id)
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
    if(!fetching&&now-lastFetch>=3000&&!transport.isPanel){
      const seq=serialBoard
      lastFetch=now;fetching=true
      transport.api('/api/workboard',{cache:'no-store',signal:AbortSignal.timeout(6500)}).then(result=>{
        if(seq!==serialBoard)return
        boardProblem='';if(state.data?.connection?.state!=='offline')offlineBoard=false;remoteRows=result.rows||[];pastGroups=(result.recent||[]).filter(allowed);singleReceipts=(result.single||[]).filter(allowed);
        if(state.data&&result.threads)state.data.almaThreads=result.threads
        syncBoard()
      }).catch(e=>{if(seq===serialBoard){boardProblem=e.message==='HTTP 404'?'群聊服务尚未更新，重启后再试':'群聊连接中断 · 状态待核';remoteRows=[];syncBoard()}}).finally(()=>{if(seq===serialBoard)fetching=false})
    }
  }
  setInterval(()=>{if(state.view==='workboard')syncBoard()},3100)
  document.addEventListener('visibilitychange',syncBoard)
