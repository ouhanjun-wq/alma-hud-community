import {verifiedReply} from './meetingRelay'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import {publicText,accepted,opKey} from './history'
import {mission,atomic} from './mission'

export const sum=(s:string)=>crypto.createHash('sha256').update(s).digest('hex')
export function jsonReply(text:string):any{
 // Extract balanced objects without treating braces in JSON strings as structure.
 let quoted=false,slash=false,depth=0,start=0
 for(let j=0;j<text.length;j++){
  const c=text[j]
  if(!depth){if(c==='{'){depth=1;start=j};continue}
  if(slash){slash=false;continue}
  if(quoted&&c==='\\'){slash=true;continue}
  if(c==='"'){quoted=!quoted;continue}
  if(!quoted&&c==='{')depth++
  if(!quoted&&c==='}'&&--depth===0){
    try{const o=JSON.parse(text.slice(start,j+1));if(o.goal||o.question||o.choices)return o}catch{}
  }
 }
}
const txt=(s:any,n=270)=>typeof s==='string'&&publicText(s)&&s.length<=n?s.trim():''
const sentence=(s:any)=>txt(s,490)||txt(s?.duty||s?.role||s?.task||s?.focus||s?.description,490)
export function parsePlan(s:string,n:number,goal:string,activities:string[]){
 const v=jsonReply(s)
 const check=(Array.isArray(v?.check)?v.check.map(sentence).filter(Boolean).join('；'):sentence(v?.check))||'核对目标、原文引用、分歧和验证缺口'
 const roles=Array.isArray(v?.roles)?v.roles.map(sentence):[]
 const fixed=roles.length!==n||roles.some((x:any)=>!x)
 const topic=txt(v?.goal,1200)
 if(!topic)throw Error('plan')
 return {goal:topic,roles:fixed?activities.slice(0,n):roles,check,tools:txt(v.tools),bounds:txt(v.bounds,900),adjusted:fixed,requestVersion:sum(goal)}
}
export function parseBallot(text:string){
 const lines=text.trim().split('\n')
 const o=lines.map(jsonReply).reverse().find(x=>x?.question)||jsonReply(text)
 if(!o||!txt(o.question,190)||!Array.isArray(o.options)||o.options.length!==2||o.options.some((v:any)=>!txt(v,360))||o.options[0]===o.options[1])return
 // Keep the full alternatives. Native UI shows readable labels with full text on hover.
 return {question:o.question.trim(),options:[...o.options.map((q:string)=>q.trim()),'都不选，继续讨论'],type:'choice'}
}
export function ballotVersion(t:any){
 return sum(JSON.stringify([t.id,t.vote,t.posts.map((p:any)=>[p.source||sum(p.text),!!p.withdrawn,!!p.outdated,!!p.late]),t.stale||false,t.decision||''])).slice(0,20)
}
export function vote(t:any,b:any){
 if(t.id!==b.id||t.state!=='待你决定'||t.stale||b.confirm!==true||!Number.isInteger(b.index)||b.version!==ballotVersion(t))throw Error('stale')
 const opts=t.vote?.options||['采纳整理建议','保留异议，继续讨论','暂不采用']
 if(!opts[b.index]||b.index<0)throw Error('invalid choice')
 t.choiceIndex=b.index;t.decision=opts[b.index];t.decidedAt=Date.now()
 t.decisionType=t.vote&&b.index<2?'choice':!t.vote&&b.index===0?'summary':'deferred'
 t.state=t.decisionType==='deferred'?'待补充':'已选择'
 t.decisionBasis=t.posts.filter((p:any)=>!p.late&&!p.withdrawn).map((p:any)=>p.source)
}
export function invalidate(t:any,id:string,reason:string){
 const p=t.posts.find((p:any)=>p.source===id)
 if(!p||p.withdrawn)return false
 p.withdrawn=true
 t.amendments=[...(t.amendments||[]),{source:id,reason,at:Date.now()}]
 const changed=new Set([id])
 for(const post of t.posts){
  if(post===p)continue
  if((post.depends||[]).some((x:string)=>changed.has(x))||(post.stage>p.stage&&!post.depends&&!post.late)){
    post.outdated=true;changed.add(post.source)
  }
 }
 const priorUsed=t.decision&&(!t.decisionBasis||t.decisionBasis.some((x:string)=>changed.has(x)))
 t.amendments.at(-1).impacted=[...changed]
 if(t.execution?.used?.some((x:string)=>changed.has(x))){t.execution.state='stale';t.execution.reason='引用的依据已更新'}
 if(priorUsed||p.stage===3||t.posts.some((x:any)=>x.outdated&&x.stage===3)){
   t.stale=true;t.priorDecision=t.decision; t.state='依据已变，待复核'
 }
 return true
}
function safeRead(p:string){
 try{if(!fs.existsSync(p)||fs.realpathSync(p)!==p||fs.statSync(p).size>1000000)return
  return JSON.parse(fs.readFileSync(p,'utf8'))
 }catch{}
}
export function desktopQueue(room:string,t:any,stage:number){
 const folder=mission(room)
 if(!folder||!t.desktop||t.imported)return
 const target=path.join(folder,'接力请求')
 fs.mkdirSync(target,{recursive:true,mode:0o700})
 if(fs.realpathSync(target)!==target)return
 const prompt=(t.plan.bounds?'已核对的任务边界 · '+t.plan.bounds+'\n':'')+(stage===0?t.plan.goal+'。你最想怎么做？指出一个能实际验证的细节。':
 t.plan.goal+'。请回应一位伙伴或指出一个会改变结论的条件。\n'+t.posts.filter((p:any)=>p.stage===0&&publicText(p.text)&&!p.withdrawn&&!p.outdated&&!p.private&&!p.privateNote&&p.visibility!=='private').map((p:any)=>'@'+(p.i+1)+' '+t.people[p.i].name+'：'+p.text.slice(0,260)).join('\n'))
 for(const seat of t.desktopSeats||['neon','sonnet']){
  const id=opKey(room,t.id,stage,-1,seat)
  const p=path.join(target,id+'.json')
  if(fs.existsSync(p))continue
  atomic(p,{room,round:t.id,stage,seat,id,revision:'r'+id,state:'等待桌面主持接力',prompt,createdAt:Date.now(),share:'本群公开发言，勿转交聊天原文'})
 }
}
// Only completed, explicitly reviewed desktop receipts matched to a room and a round enter the ledger.
export function collectInbox(room:string,t:any,stage:number,late=false){
 const d=mission(room)
 if(!t.desktop||!d||t.imported)return 0

 let total=0
 for(const seat of t.desktopSeats||['neon','sonnet']){
  const id=opKey(room,t.id,stage,-1,seat)
  const job=safeRead(path.join(d,'接力请求',id+'.json'))
  const x=job&&verifiedReply(d,job)
  if(!x?.verified||job?.id!==id||job.room!==room||job.stage!==stage||job.seat!==seat||job.round!==t.id||x?.id!==id||x?.seat!==seat||x?.round!==t.id||x?.room!==room||x?.stage!==stage||x?.reviewed!==true||!publicText(x.text)||x.digest!==sum(x.text)||typeof x.source!=='string'||!x.source.trim()||x.source.length>350)continue
  if(t.posts.some((p:any)=>p.op===id))continue
  let i=t.people.findIndex((p:any)=>p.id==='relay:'+seat)
  if(i===-1){
   if(stage===1)continue
   i=t.people.length;t.people.push({id:'relay:'+seat,name:seat==='sonnet'?'桌面 Claude Sonnet 5.6':'桌面 Gemini Neon'})
   t.plan.roles.push('桌面独立评审')
  }
  t.posts.push({op:id,at:x.at||Date.now(),i,stage,text:x.text,late,receivedFrom:x.source,depends:stage?t.posts.filter((p:any)=>p.stage===0&&!p.late&&!p.withdrawn&&!p.outdated).map((p:any)=>p.source):[]})
  if(late){t.addendum=true;t.desktopMissing=(t.desktopMissing||[]).filter((s:string)=>s!==seat)}
  t.memberState[i]=late?'迟到，待补充核对':stage?'已互评':'已提交首稿'
  total++
 }
 return total
}
export function reviewMemo(t:any){
 return {goal:t.plan?.goal||'等待明确目标',checks:t.plan?.check||'',decision:accepted(t),decisionText:t.decision||'',stale:!!t.stale,addendum:!!t.addendum,
  missing:t.people.filter((_:any,i:number)=>!t.posts.some((p:any)=>p.i===i&&p.stage===0&&!p.withdrawn)).map((x:any)=>x.name),
  omitted:[...new Set((Object.values(t.ops||{}) as any[]).flatMap(o=>o.omitted||[]))],
  notices:t.amendments||[],latest:t.posts.at(-1)?.source||'',recoveries:t.recoveries||0,
  usage:t.usage||{},estimate:t.estimated||0}
}
