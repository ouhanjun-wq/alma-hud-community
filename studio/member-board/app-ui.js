  let localGoal='',planBusy=false
  const planner=b=>transport.api('/api/natural-plan',{method:'POST',body:JSON.stringify(b)})
  async function updatePlans(){
    if(planBusy||document.hidden||!state.data)return
    const c=goalContext()
    if(!c.threadId&&!c.scope.startsWith('task:local-'))return
    planBusy=true
    try{
      const r=await planner({...c,op:'list'})
      if(r.enabled)window.HUDGoals?.importPlans?.(c,r.entries)
    }catch(e){console.warn('目标同步暂不可用')}
    finally{planBusy=false}
  }
  setInterval(()=>{if(state.view==='goals')updatePlans()},3500)
  window.addEventListener('message',e=>{
    if(e.source!==document.getElementById('hudchatFrame')?.contentWindow||e.origin!==state.baseOrigin||!/^task:local-[0-9a-f]{32}$/.test(e.data?.goalRoom||''))return
    localGoal=e.data.goalRoom;goalSignature=''
    if(e.data.openGoals){pushPosition();setView('goals')}
    mountGoals();updatePlans()
  })
  function helperButton(field){
    if(field.dataset.assisted||field.disabled||field.readOnly)return
    field.dataset.assisted='1'
    const btn=document.createElement('button')
    btn.type='button';btn.className='ls-btn';btn.textContent='AI 填写'
    btn.title='使用本机模型生成草稿，已有内容保留'
    field.after(btn)
    btn.onclick=async e=>{
      e.preventDefault()
      const context=goalContext(),before=field.value
      const snap=window.HUDGoals?.snapshot(context)
      const seed=before.trim()||document.querySelector('#dmPrompt')?.value?.trim()||snap?.title||state.data?.tasks?.find(t=>t.id===context.scope)?.title
      if(!seed){btn.textContent='先写一句要求再点这里';return}
      btn.disabled=true;btn.textContent='整理中…'
      try{
        const r=await planner({op:'fill',field:field.getAttribute('aria-label')||field.placeholder||field.parentNode.textContent.slice(0,30),seed})
        if(!field.isConnected||before!==field.value||JSON.stringify(goalContext())!==JSON.stringify(context))return
        if(!r.value){btn.textContent=r.error||'请检查本地模型';return}
        if(r.value.trim()===before.trim()){btn.textContent='模型建议保留原文';return}
        if(before&& !confirm('采用这份 AI 草稿？取消可保留原文。\n\n'+r.value))return
        field.value=r.value.slice(0,field.maxLength>0?field.maxLength:3000);field.dispatchEvent(new Event('input',{bubbles:true}))
      }catch{btn.textContent='模型未就绪，重试'}
      finally{btn.disabled=false;if(btn.textContent==='整理中…')btn.textContent='AI 填写'}
    }
  }
  const wireInputs=()=>document.querySelectorAll('#pane-goals textarea,#pane-goals input:not([type]),#pane-legion textarea,#dispatchBackdrop textarea,#dmTitle').forEach(helperButton)
  new MutationObserver(wireInputs).observe(document.body,{childList:true,subtree:true})
