  {
  // Only synthetic data. The viewer cannot send commands to the host.
  const roles=['Codex','Gemini Neon','Gemini Carbon','DeepSeek','Claude','豆特']
  const topics=['确定范围','界面布局','动效曲线','数据接口','交互复核','发布说明','验收清单','版本对照']
  const hosts=['codex','gemini','gemini','deepseek','claude','alma']
  const nodes=Array.from({length:37},(_,i)=>{
    const k=i===0?0:i%6
    const parentIds=i===0?[]:i<=6?['n0']:i===36?['n31','n32','n33','n34','n35']:['n'+(1+(i-7)%6)]
    const label=i===36?'汇总回稿':i===0?'设计评审':topics[i%topics.length]
    const host=hosts[k],col=HOST_COLORS[host]
    AVATARS[host]= 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><circle cx="16" cy="16" r="15" fill="'+col[0]+'"/><text x="16" y="21" text-anchor="middle" fill="white" font-size="15">'+roles[k][0]+'</text></svg>')
    return {id:'n'+i,order:i+1,parentIds,stage:'s',host,modelKey:host,modelName:roles[k],shortModel:roles[k],avatarKey:host,lightColor:col[0],darkColor:col[1],tsMs:i*1000,time:'',timeRange:'',durationLabel:'示例记录',status:'done',statusLabel:'已回稿',roleTag:label,actionTitle:label+' · '+String(i+1).padStart(2,'0'),details:[label],summary:label,speed:{value:null,unit:'tok/s',basis:'示例'},tokens:null}
  })
  const edges=nodes.flatMap(n=>n.parentIds.map(from=>({from,to:n.id,kind:n.id==='n36'?'reply':'parent',id:from+n.id})))
  state.activeGraph={scope:'live',nodes,edges,stages:[{id:'s',label:'设计评审',shortLabel:'评审'}],vflowPlan:[],runningCount:0,totalTokens:0,title:'设计评审'}
  state.view='flow';state.flowLayout='orbit';state.motion='auto';state.powerAC=true;state.theme='light';filmMode=true
  applyPrefs();renderFlow()
  }
