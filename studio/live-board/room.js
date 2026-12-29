const boardRuns=new Map()
const boardRecent=new Map()
function publicBoardName(room,t){
 const title=t.boardName||t.plan?.goal
 return typeof title==='string'&&title.length<=120&&!/[<>@\n]|https?:|\/Users\/|密码|密钥|私人|私密|token|bearer|(?:\d[ -]?){9}/i.test(title)?title.trim().slice(0,42):'群聊 · '+room.slice(-6)
}
const publicRow=x=>!!x&&!x.private&&!x.isIncognito&&!x.incognito&&!x.privateNote&&!x.hidden&&!x.withdrawn&&!x.outdated&&x.visibility!=='private'
function collectLive(room,t){
 if(!publicRow(t)||!t.people){boardRuns.delete(room);for(const [k,r] of boardRecent)if(r.room===room)boardRecent.delete(k);return}
 const hidden=new Set((t.posts||[]).filter(x=>!publicRow(x)).map(x=>x.op))
 const people=t.people.map((p,i)=>[p,i])
 if(t.coordinator)people.push([t.coordinator,-1])
 const rows=[]
 for(const [p,i] of people){
  const step=t.rows?.[i]
  if(!publicRow(p)||step&&!publicRow(step))continue
  const op=Object.entries(t.ops||{}).filter(([k,o])=>!hidden.has(k)&&publicRow(o)&&o.i===i).map(x=>x[1]).at(-1)
  const label=step?.state||t.memberState?.[i]||''
  const running=step?['处理中','互评中'].includes(label):!!(op&&!op.ended&&['sent','submitted','waiting','running','prepared'].includes(op.state))
  const blocked=['unknown','cancelled','invalid','failed','truncated','blocked'].includes(op?.state)||/核原单|未收|未回|停止|失败|异常|出错|超时|中断|受阻|未执行|待核/.test(label)
  if(!running&&!blocked&&!/等待|需要|排队|确认/.test(label))continue
  rows.push({id:room+'-'+t.id+'-'+i,room,round:t.id,name:p.name||p.id,state:label||(blocked?'需核原单':'进行中'),active:running&&!blocked,title:publicBoardName(room,t)+' · '+(step?.job||t.plan?.units?.[i]?.scope||(i===-1?'主持与复核':'协作任务')),metric:{at:op?.at||step?.liveStart,tokens:op?.tokens}})
 }
 boardRuns.set(room,rows)
}
function endRecord(room,t){
 if(!publicRow(t)||!t.id||t.rows?.some(x=>!publicRow(x))){boardRuns.delete(room);for(const [k,r] of boardRecent)if(r.room===room)boardRecent.delete(k);return}
 const now=Date.now(),id=room+'/'+t.id
 for(const [k,r] of boardRecent)if(now-r.at>1800000)boardRecent.delete(k)
 const prior=boardRecent.get(id),at=prior?.at||Number(t.finished||t.ended||t.decidedAt||t.updated||t.posts?.at(-1)?.at||t.at)
 if(!Number.isFinite(at)||at<=0||at>now+3000||now-at>1800000)return
 const steps=t.rows||[],posts=(t.posts||[]).filter(publicRow)
 const n=steps.length||t.people?.length||0
 const count=stage=>new Set(posts.filter(x=>x.stage===stage&&x.i>=0).map(x=>x.i)).size
 const drafts=steps.length?steps.filter(x=>x.draft).length:count(0)
 const reviews=steps.length?steps.filter(x=>x.review).length:count(1)
 const checks=t.mode==='checks',stopped=/停止|取消/.test(t.state||'')||steps.some(x=>/停止|取消/.test(x.state))
 const issue=stopped||!n||drafts<n||!checks&&reviews<n||t.stale||/中断|异常|失败|暂停|待核/.test(t.state||'')
 const result=stopped?'已停止 · 需核原单':drafts<n?'首稿未齐':!checks&&reviews<n?'互评未齐':t.stale?'依据已变 · 待核':checks?'本机检查已返回':'回稿已齐 · 待验收'
 const review=checks?'本机检查无需互评':drafts<n&&!reviews?'互评未开始':'互评 '+reviews+'/'+n
 if(!prior&&boardRecent.size>=64)boardRecent.delete(boardRecent.keys().next().value)
 boardRecent.set(id,{room,round:t.id,at,name:publicBoardName(room,t),issue,label:result+'　'+drafts+' / '+n+' 份首稿 · '+review})
}
function currentRecent(){
 return Array.from(boardRecent.values()).filter(x=>Date.now()-x.at<1800000).sort((a,b)=>b.at-a.at)
}
