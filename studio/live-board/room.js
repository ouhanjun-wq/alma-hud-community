const boardRuns=new Map()
function collectLive(room,t){
 if(!t||!t.people||t.private||t.incognito||t.privateNote||t.visibility==='private')return
 const hidden=new Set((t.posts||[]).filter(x=>x.private||x.privateNote||x.withdrawn||x.outdated||x.visibility==='private').map(x=>x.op))
 const people=t.people.map((p,i)=>[p,i])
 if(t.coordinator)people.push([t.coordinator,-1])
 const rows=[]
 for(const [p,i] of people){
  if(p.private||p.hidden||p.isIncognito)continue
  const op=Object.entries(t.ops||{}).filter(([k,o])=>!hidden.has(k)&&o&&o.i===i&&!o.private&&!o.privateNote&&!o.outdated&&!o.withdrawn&&o.visibility!=='private').map(x=>x[1]).at(-1)
  const step=t.rows?.[i]
  const label=step?.state||t.memberState?.[i]||''
  const running=step?label==='处理中':!!(op&&!op.ended&&/^(sent|submitted|waiting|running|prepared)$/.test(op.state))
  if(!running&&!/待核|等待|需要|未回|未收|未执行|排队/.test(label))continue
  rows.push({id:room+'-'+i,name:p.name||p.id,state:label||'进行中',active:running,title:'任务 '+room.slice(-6)+' · '+(step?.job||t.plan?.units?.[i]?.scope||(i===-1?'主持与复核':'协作任务')),metric:{at:op?.at||step?.liveStart,tokens:op?.tokens}})
 }
 boardRuns.set(room,rows)
}
const boardRecent=new Map()
function endRecord(room,t){
 if(!t||t.private||t.incognito||t.privateNote||t.visibility==='private')return
 for(const [k,r] of boardRecent)if(Date.now()-r.at>300000)boardRecent.delete(k)
 if(boardRecent.size>=24)boardRecent.delete(boardRecent.keys().next().value)
 const done=t.rows?.filter(r=>r.draft).length
 boardRecent.set(room,{room,at:Date.now(),name:'群聊 · '+room.slice(-6),label:t.rows?(done+' / '+t.rows.length+' 份首稿 · '+(t.mode==='checks'?'本机检查':'查看回稿')):'本轮已停 · 核对回执'})
}
function currentRecent(){
 return Array.from(boardRecent.values()).filter(x=>Date.now()-x.at<300000).sort((a,b)=>b.at-a.at).slice(0,8)
}
