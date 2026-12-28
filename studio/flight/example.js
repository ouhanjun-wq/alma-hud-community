  {
  // Only synthetic data. The viewer cannot send commands to the host.
  Object.assign(AVATARS,/*DEMO_MARKS*/{})
  const roles=['Codex','Gemini Neon','Gemini Carbon','DeepSeek','Claude','豆特']
  const topics=['确定范围','界面布局','动效曲线','数据接口','交互复核','发布说明','验收清单','版本对照']
  const hosts=['codex','gemini','gemini','deepseek','claude','alma']
  const nodes=Array.from({length:37},(_,i)=>{
    const k=i===0?0:i%6
    const parentIds=i===0?[]:i<=6?['n0']:i===36?['n31','n32','n33','n34','n35']:['n'+(1+(i-7)%6)]
    const label=i===36?'汇总回稿':i===0?'设计评审':topics[i%topics.length]
    const host=hosts[k],col=HOST_COLORS[host]
    return {id:'n'+i,order:i+1,parentIds,stage:'s',host,modelKey:host,modelName:roles[k],shortModel:roles[k],avatarKey:host,lightColor:col[0],darkColor:col[1],tsMs:i*1000,time:'',timeRange:'',durationLabel:'示例记录',status:'done',statusLabel:'已回稿',roleTag:label,actionTitle:label+' · '+String(i+1).padStart(2,'0'),details:[label],summary:label,speed:{value:null,unit:'tok/s',basis:'示例'},tokens:null}
  })
  const edges=nodes.flatMap(n=>n.parentIds.map(from=>({from,to:n.id,kind:n.id==='n36'?'reply':'parent',id:from+n.id})))
  state.activeGraph={scope:'live',nodes,edges,stages:[{id:'s',label:'设计评审',shortLabel:'评审'}],vflowPlan:[],runningCount:0,totalTokens:0,title:'设计评审'}
  state.view='flow';state.flowLayout='orbit';state.motion='auto';state.powerAC=true;state.theme='light';filmMode=false
  const baseGraph=state.activeGraph
  function sampleGraph(size,pairs,scope,title){
    const list=Array.from({length:size},(_,i)=>({...nodes[i%nodes.length],id:'v'+i,order:i+1,parentIds:[]}))
    const links=pairs.map(([a,b,back],i)=>{
      if(!back)list[b].parentIds.push('v'+a)
      return {id:'e'+i,from:'v'+a,to:'v'+b,kind:back?'reply':'parent'}
    })
    return {...baseGraph,nodes:list,edges:links,title,scope}
  }
  const groups=[sampleGraph(7,Array.from({length:6},(_,i)=>[0,i+1]),'live','全局任务'),sampleGraph(5,[[0,1],[0,3],[1,2],[3,4],[4,0,true]],'task:000000000000000001','旧聊天 · 评审'),sampleGraph(6,[[0,2],[0,1],[0,4],[2,3],[1,3],[4,5]],'task:000000000000000002','旧聊天 · 排版')]
  state.activeGraph=groups[0];state.data={graph:groups[0],onAC:true,tasks:groups.slice(1).map(g=>({id:g.scope,title:g.title}))}
  window.alma.postMessage=msg=>{if(msg.type==='setScope'){const graph=groups.find(g=>g.scope===msg.scope);if(graph)onMessage({type:'scopeData',scope:msg.scope,graph})}}
  applyPrefs();renderFlow()
  }
