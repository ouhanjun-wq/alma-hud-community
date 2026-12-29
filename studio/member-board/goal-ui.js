  // Only import immutable extracts; never turn a plan into execution evidence.
  function importPlans(context,entries){
    const ctx=identify(context)
    if(!ctx||!activeContext(ctx)||!entries.length||[...panels.values()].some(p=>p.key===ctx.key&&p.busy()))return
    const {data,items}=read(ctx.key)
    const seen=new Set(data.autoSeen||[])
    let dirty=false
    for(const e of entries){
      if(seen.has(e.key))continue
      seen.add(e.key);dirty=true
      const head=Array.from(items.values()).find(x=>x.kind==='main')
      data.lastPlan={route:e.route,source:e.source,suggestion:safeName(e.suggestion,''),question:e.action==='question'?safeName(e.main,''):''}
      if(e.action==='question')continue
      function add(kind,value,replace){
        const text=safeName(value,'')
        if(!text||Array.from(items.values()).some(i=>i.text===text))return
        const id=replace?.id||newId()
        const change=revise(data,items,{id,kind,text,state:'review',deps:replace?.deps||[]},replace?'更新自动目标':'提取'+kinds[kind],e.source)
        apply(items,change)
        data.autoVersions??={};data.autoVersions[id]=change.v
      }
      if(!head)add('main',e.main)
      else if(e.action==='revise'&&head.v===data.autoVersions?.[head.id]&&head.state==='review')add('main',e.main,head)
      else add('child',e.main)
      for(const x of e.children)add('child',x)
      for(const x of e.keep)add('keep',x)
    }
    if(dirty){data.autoSeen=[...seen].slice(-300);write(ctx.key,data);refresh(ctx.key)}
  }
