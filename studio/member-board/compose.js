async function groupPanel(){
 const gen=clear(),key=room; parent.postMessage({goalRoom:key},location.origin)
 const send=async(op,more={})=>{
  const res=await fetch('/api/group-checks',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+window.__HUDCHAT_SHIM__.token},body:JSON.stringify({room:key,op,...more})})
  const data=await res.json()
  if(key!==room||gen!==generation||!valid())throw Error("已离开原群")
  if(!valid()||gen!==generation||key!==room)throw Error('会话已切换')
  if(!res.ok||data.error)throw Error(data.error||'无法读取记录，请重新打开原群核对。')
  return data
 }
 note(main,'正在核对本机成员…')
 const cfg=await send('options')
 main.replaceChildren()
 const recent=el(main,'section'),form=el(main,'section')
 const mode=el(row(form),'select');mode.setAttribute('aria-label','派单方式')
 option(mode,'checks','本机规则检查 · 不调用 AI')
 option(mode,'ollama','Ollama · 本机模型')
 option(mode,'desktop','桌面 Claude 与 Gemini')
 const hint=note(form,''),pick=row(form),draft=input(form,'本轮公开议题')
 draft.maxLength=3000;draft.style.width='100%';draft.id='groupTopic'
 const consent=el(form,'label'),agree=el(consent,'input')
 agree.type='checkbox';agree.id='shareRound';consent.append(document.createTextNode(' 允许向所选成员发送本轮议题和首稿，自动收回互评'))
 const actions=row(form),members=[]
 const launch=button(actions,'开始检查',async()=>{
  if(draft.value.trim().length<3)throw Error('请先填写至少三个字的议题')
  if(mode.value!=='checks'&&!agree.checked)throw Error('请确认分享范围')
  const data=await send('dispatch',{id:crypto.randomUUID(),previous:prior,confirm:true,topic:draft.value.trim(),mode:mode.value,members:members.map(m=>m.value)})
  draft.value='';agree.checked=false;warn.textContent='';paint(data.records);main.scrollTop=0
 })
 const help=el(form,'div','','rr')
 const auto=el(form,'label')
 const enable=el(auto,'input');enable.type='checkbox'
 auto.append(document.createTextNode(' 用本机模型自动整理目标板'))
 auto.hidden=!cfg.models.length
 const status=el(auto,'small')
 const configure=async body=>{
   const res=await fetch('/api/natural-plan',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+window.__HUDCHAT_SHIM__.token},body:JSON.stringify(body)})
   return res.json()
 }
 if(cfg.models.length) {
   const settings=await configure({op:'settings'})
   enable.checked=!!settings.model&&settings.enabled
   enable.onchange=async()=>{
    const model=members[0]?.value||cfg.models[0]
    if(enable.checked&&!confirm('对今后普通会话和本群的任务句启用本机模型 '+model+'？只在这台设备处理，隐私会话跳过。可在外观与通道里关闭。')){enable.checked=false;return}
    try{const r=await configure({op:'set',model:enable.checked?model:'',enabled:true});if(!r.ok)throw Error();status.textContent=enable.checked?' · '+model:' · 本机规则'}catch{enable.checked=!enable.checked;status.textContent='未保存'}
   }
 }

 button(help,'AI 填写议题',async()=>{
  const seed=draft.value.trim()||title
  const res=await fetch('/api/natural-plan',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+window.__HUDCHAT_SHIM__.token},body:JSON.stringify({op:'fill',field:'会议议题与验收要求',seed})})
  const r=await res.json()
  if(!valid()||generation!==gen||!draft.isConnected||(draft.value.trim()||title)!==seed)return
  if(!r.value)throw Error(r.error||'本地模型不可用')
  if(!draft.value||confirm('是否采用草稿？\n'+r.value))draft.value=r.value.slice(0,3000)
 })
 button(help,'本群目标板',()=>{modal.close();parent.postMessage({goalRoom:key,openGoals:true},location.origin)})
 const teams=disclosure(form,'军团与 Herdr 蜂群')
 const teamList=el(teams,'div')
 teams.ontoggle=async()=>{
  if(!teams.open)return
  teamList.replaceChildren();note(teamList,'读取本机可用队伍…')
  try{
   const roster=await request('resources')
   if(!valid()||gen!==generation)return
   teamList.replaceChildren()
   const select=el(teamList,'select');select.setAttribute('aria-label','队伍或蜂群');select.style.maxWidth='100%'
   const entries=[]
   for(const s of roster.squads||[])if(s?.name&&!s.active)entries.push({type:'deploy',key:s.name,label:'军团 · '+s.name})
   for(const s of roster.swarms||[])if(s?.id)entries.push({type:'post',key:s.id,label:'Herdr 蜂群 · '+(s.name||s.id)})
   if(!entries.length){select.remove();note(teamList,'没有可用队伍。先在 Alma 配置军团或启动 Herdr 蜂群。');return}
   entries.forEach((x,i)=>option(select,String(i),x.label))
   const result=note(teamList,'沿用上方公开议题。军团会启动行动，蜂群将收到一条消息。可能使用已配置服务和额度。')
   button(teamList,'核对并发送',async()=>{
    const text=draft.value.trim(),e=entries[Number(select.value)]
    if(!text)throw Error('请先填写上方议题')
    if(!confirm('请确认接收方、内容与可能的模型费用。\n'+e.label+'\n'+text))return
    const r=await request(e.type,{target:e.key,text,confirm:true,id:'group-'+key})
    result.textContent=r.result+' · 实际完成情况请按原单核对'
   })
   button(teamList,'查看进展',async()=>{
    const e=entries[Number(select.value)]
    if(e.type==='post'){
     const r=await request('board',{target:e.key})
     result.textContent=(r.posts||[]).slice(-5).map(p=>p.agent+' · '+p.text).join('\n')||'尚无回稿'
    }else{
     const r=await request('resources')
     result.textContent=(r.ops||[]).map(o=>o.id+' · '+o.state).join('\n')||'没有进行中的行动。请在原任务查看历史。'
    }
   })
  }catch{teamList.replaceChildren();note(teamList,'读取失败，收起后可重试。')}
 }

 function prepare(){
  const local=mode.value==='checks',desk=mode.value==='desktop'
  consent.hidden=local;agree.checked=false;members.length=0;pick.replaceChildren()
  launch.disabled=desk?!cfg.desktop:!local&&cfg.models.length<2
  launch.textContent=local?'开始检查':'确认派单'
  hint.textContent=local?'分两项检查交付要求和风险关键词，结果只存本群。':desk?(cfg.platform!=='darwin'?'当前桌面接力依赖 macOS 辅助功能。Windows 可选 Ollama。':cfg.desktop?'请准备 Claude Sonnet 5.6 中等与 Gemini Neon 的独立空白窗口。使用已登录服务，可能消耗额度。':'请先在插件设置中同时开启多人协作和桌面接力。'):(cfg.models.length<2?'请先启动 Ollama 并安装两个不同的本地聊天模型，再点「最新一轮」刷新。':'成员先独立作答，再交换首稿。仅连接本机 Ollama。')
  if(!local&&!desk&&cfg.models.length>=2){
   function more(){const i=members.length
   const s=el(pick,'select');s.setAttribute('aria-label',i?'风险复核模型':'交付方案模型');s.style.maxWidth='100%';cfg.models.forEach(n=>option(s,n,n));s.selectedIndex=i;members.push(s)
   }
   more();more()
   if(cfg.models.length>2){
    button(pick,'增加成员',()=>{if(members.length<cfg.models.length)more()})
    button(pick,'移除末位',()=>{if(members.length>2)members.pop().remove()})
   }
  }
 }
 mode.onchange=prepare;prepare()
 let prior='',previous='',misses=0
 async function refreshRound(){
  if(!valid()||gen!==generation)return
  if(document.hidden){timer=setTimeout(refreshRound,1600);return}
  try{
   const response=await send('view')
   if(misses){warn.textContent='';misses=0}
   paint(response.records)
  }catch{
   if(!valid()||gen!==generation)return
   misses++
   warn.textContent='暂未连上，正在回查原单。已到内容保留，不重复派发。'
   board.board.dataset.paused='1'
   timer=setTimeout(refreshRound,Math.min(12000,800*2**Math.min(4,misses)))
  }
 }
 function paint(records){
  if(!valid()||gen!==generation)return
  const t=records.at(-1)
  prior=t?.id||'';form.hidden=!!t?.running
  const stamp=JSON.stringify(records)
  if(previous!==stamp){
   previous=stamp;recent.replaceChildren()
   if(t){
    for(const [i,item] of [...records].reverse().entries()){
     const wrap=i?disclosure(recent,'第 '+(records.length-i)+' 轮 · '+item.topic.slice(0,30)):recent
     el(wrap,'h3',item.topic);note(wrap,'回稿待你核验 · 不代表已采纳')
     if(item.interrupted)note(wrap,'运行中断。请核对原单，不会自动补发。')
     for(const x of item.rows){
      const card=el(wrap,'div','','duty');el(card,'strong',x.name+' · '+x.state,'agent');note(card,x.job)
      if(x.draft)el(card,'div',x.draft,'text')
      if(x.review){el(card,'strong','交叉复核','agent');el(card,'div',x.review,'text')}
     }
    }
    if(t.running)button(recent,'停止本轮',async()=>{await send('cancel',{id:t.id})})
    else el(recent,'h3','再开一轮')
   }else el(recent,'h3','给这个群分工')
  }
  board.board.dataset.paused='0'
  if(t?.running)timer=setTimeout(refreshRound,900)
 }
 paint(cfg.records)
}
