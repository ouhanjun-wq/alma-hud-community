  let desk,liveHost,remoteRows=[],lastFetch=0,fetching=false,serialBoard=0,offlineBoard=false;
  let pastGroups=[],boardBefore=new Map();const boardEnded=new Map();
  const sinceBoard=new Map();
  function syncBoard(){
    const root=document.getElementById('pane-workboard')
    if(!root||state.view!=='workboard'||document.hidden||document.body.matches('.locked,.protected')){
      if(liveHost){liveHost.remove();liveHost=null;desk=null;remoteRows=[];serialBoard++;fetching=false;lastFetch=0}
      return
    }
    if(!liveHost){
      liveHost=document.createElement('div');liveHost.className='allWork';root.replaceChildren(liveHost)
      liveHost.innerHTML='<div class="boardLead"><strong>实时工作板</strong><span role="status"></span></div><div class="boardBlank"></div>'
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
      map.set(id,{id,name:name||'型号待核',state:stateText,active:active&&!offlineBoard,group,metric,
       steps:[{key:0,name:group?'群聊':'单聊',detail:(group?'群聊 · ':'单聊 · ')+String(title||'当前任务').slice(0,80),done:false}]})
    }
    for(const r of remoteRows)if(allowed(r))add(r.id,r.name,r.state,r.active,true,r.title,r.metric)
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
      ops[i]={i,at,state:x.active?'running':'waiting-check',ended:op.ended,tokens:op.tokens,stage:0,name:op.at?'本步':'本次观察',sessionTokens:op.sessionTokens}
      delete x.metric
    })
    const count=rows.filter(x=>x.active).length
    const summary=liveHost.querySelector('.boardLead span')
    summary.textContent=offlineBoard?'连接中断 · 保留上次记录':count+' 项工作中　'+(rows.length-count)+' 项等待或待核'
    const empty=liveHost.querySelector('.boardBlank')
    empty.hidden=!!rows.length
    empty.textContent=offlineBoard?'暂时无法刷新，正在重新连接。':!d.graph?'正在读取工作状态…':'目前没有运行中的任务。单聊和群聊开始工作后会自动显示。'
    desk.board.hidden=!rows.length
    desk.update('all-live',rows,{allBoard:true,ops,size:rows.length,active:!offlineBoard,posts:[]})
    desk.board.querySelector('.odTotal').textContent=rows.length+' 项'
    const recent=liveHost.querySelector('.lastWork')
    for(const [id,x] of boardBefore)if(!map.has(id)&&!x.group&&!privateIds.has(id)&&!offlineBoard&&graph.nodes?.some(y=>y.sessionId===id&&allowed(y)&&['done','completed','failed','stopped'].includes(y.status)))boardEnded.set(id,{id,at:now,name:x.name,label:'活动已结束 · 查看记录'})
    if(!offlineBoard)boardBefore=new Map(map)
    for(const [id,item] of boardEnded)if(now-item.at>300000||map.has(id)||privateIds.has(id))boardEnded.delete(id)
    const last=[...pastGroups,...boardEnded.values()].filter(x=>now-x.at<300000&&(!x.room||!remoteRows.some(y=>y.id.startsWith(x.room+'-')))).sort((a,b)=>b.at-a.at).slice(0,8)
    const fingerprint=JSON.stringify(last)
    if(recent.dataset.state!==fingerprint){
      recent.dataset.state=fingerprint;recent.replaceChildren();recent.hidden=!last.length
      if(last.length){
        const title=document.createElement('strong');title.textContent='刚刚结束 · 近 5 分钟';recent.append(title)
        for(const r of last){
          const key=document.createElement('button');key.type='button'
          key.textContent=r.name+'　'+r.label+(r.room?'　返回原群':'　打开会话')
          key.onclick=()=>{
            pushPosition();autoOpened=true;setView('hudchat')
            const frame=document.getElementById('hudchatFrame')
            const select=()=>{if(state.view==='hudchat')frame.contentWindow?.postMessage({type:'hud-locate',taskId:r.room,sessionId:r.id},location.origin)}
            if(state.hudchatLoaded)select();else frame.addEventListener('load',select,{once:true})
          }
          recent.append(key)
        }
      }
    }
    if(last.length&&!rows.length)empty.textContent='当前没有进行中的工作。最近的回执在下方。'
    if(!fetching&&now-lastFetch>=3000&&!transport.isPanel){
      const seq=serialBoard
      lastFetch=now;fetching=true
      transport.api('/api/workboard',{cache:'no-store',signal:AbortSignal.timeout(6500)}).then(result=>{
        if(seq!==serialBoard)return
        remoteRows=result.rows||[];pastGroups=result.recent||[]
        if(state.data&&result.threads)state.data.almaThreads=result.threads
        syncBoard()
      }).catch(e=>{if(seq===serialBoard&&e.message!=='HTTP 404'){offlineBoard=true;syncBoard()}}).finally(()=>{if(seq===serialBoard)fetching=false})
    }
  }
  setInterval(()=>{if(state.view==='workboard')syncBoard()},3100)
  document.addEventListener('visibilitychange',syncBoard)
