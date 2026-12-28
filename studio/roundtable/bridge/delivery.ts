/** Local, deterministic execution lane. Generated text never becomes executable code.
 * Only primitives in this file may write to the room's work area.
 */
import fs from 'node:fs'
import path from 'node:path'
import {atomic,mission} from './mission'
import {accepted,publicText,validRoom} from './history'
import {page,verifyOffline} from './offlinePage'
import {sum,reviewMemo} from './meetingReview'
export const pipeline='2026.12.28.2'
type Unit='record'|'report'|'page'
const requires:Record<Unit,Unit[]>={record:[],report:['record'],page:['record','report']}
const files:Record<Unit,string>={record:'evidence.json',report:'report.md',page:'index.html'}
const safe=(s:any)=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]||''))
function literal(s:any){
 return String(s??'').replace(/\r/g,'').split('\n').map(t=>'> '+t.replace(/[\\<>`*_{}\[\]()#!|]/g,'\\$&')).join('\n')
}
export function deliverDir(room:string,t:any){
 const d=mission(room)
 if(!validRoom(room)||!d||!t?.id||!/^[a-zA-Z0-9-]{6,88}$/.test(t.id))throw Error('invalid run')
 const dst=path.join(d,'交付',t.id)
 for(const p of [path.dirname(dst),dst]){
  if(!fs.existsSync(p))fs.mkdirSync(p,{mode:0o700})
  if(fs.realpathSync(p)!==p)throw Error('unexpected path')
 }
 return dst
}
function cleanRecord(t:any){
 const people=t.people.map((p:any,i:number)=>({name:p.name,channel:p.id,duty:t.plan?.roles?.[i]||'独立建议',state:t.memberState?.[i]||'未回'}))
 const posts=t.posts.filter((p:any)=>!p.privateNote&&!p.private&&!p.withdrawn&&p.visibility!=='private'&&publicText(p.text)).map((p:any)=>{
   const author=p.i===-1?t.coordinator.name:people[p.i]?.name
   if(!author||!p.source)throw Error('missing attribution')
   return {id:p.source,author,stage:p.stage,work:!!p.work,citations:p.citations||[],text:p.text,time:p.at,version:sum(p.text),supplement:!!p.late,outdated:!!p.outdated}
 })
 const refs=new Set(posts.map((p:any)=>p.id))
 const latest=posts.filter((x:any)=>x.stage===3&&!x.outdated).at(-1)
 const output=posts.filter((x:any)=>x.work&&!x.outdated).at(-1)
 const label=accepted(t)
 const choice=!t.stale&&(label==='choice'||label==='final')?t.decision:null
 const decision={type:label,selection:choice,stale:!!t.stale,recorded:t.decision||'',basis:(t.decisionBasis||[]).filter((k:string)=>refs.has(k))}
 const memo=reviewMemo(t)
 const missing=[...new Set([...memo.missing,...(t.desktopMissing||[]).map((k:string)=>k==='neon'?'桌面 Gemini':'桌面 Claude')])]
 return {schema:1,round:t.id,goal:t.plan?.goal||'待确认',check:t.plan?.check||'',members:people,posts,decision,work:output?.id||null,workState:t.execution?.state||null,workReason:t.execution?.reason||'',missing,omitted:memo.omitted,summary:latest?.id||null,amended:t.amendments?.map((x:any)=>x.source)||[],question:!t.stale?t.vote?.question:null,options:!t.stale?t.vote?.options||[]:[]}
}
function manifest(doc:any){
 const names=doc.members.map((p:any)=>'- '+[p.name,p.duty,p.state].map(x=>literal(x).slice(2)).join(' · ')).join('\n')
 const prev=doc.decision
 const output=doc.posts.find((p:any)=>p.id===doc.work)
 const status=prev.stale?'依据已变更，请重新核对':prev.selection?'已明确选择':'未决定具体方案'
 const steps=doc.posts.map((p:any)=>'### '+literal(p.author).slice(2)+' · '+p.id+' '+(p.supplement?'〔补收〕':'')+(p.outdated?'〔已过期〕':'')+'\n\n'+literal(p.text)).join('\n\n')
 return ['# '+literal(doc.goal).slice(2),'## 验收条件',literal(doc.check),output?'## 本轮交付\n\n'+literal(output.text):doc.workReason&&literal(doc.workReason),'## 本人决定',status,prev.recorded&&literal(prev.recorded),'## 参与者',names,doc.missing.length?'缺少完整回复：'+doc.missing.join('、'):'','## 公开依据',steps].filter(Boolean).join('\n\n')+'\n'
}
function verify(unit:Unit,text:string,doc:any){
 if(!text.length||Buffer.byteLength(text)>5000000)return false
 if(unit==='record'){
  const other=JSON.parse(text)
  return other.round===doc.round&&other.schema===1&&other.posts.length===doc.posts.length&&
    new Set(other.posts.map((p:any)=>p.id)).size===other.posts.length&&other.posts.every((p:any)=>sum(p.text)===p.version&&p.author&&/^[a-f0-9]{18}$/.test(p.id))&&
    (other.decision.type!=='summary'||other.decision.selection===null)
 }
 if(unit==='report')return text.includes('## 验收条件')&&doc.posts.every((p:any)=>text.includes(p.id)&&text.includes(literal(p.text)))
 return verifyOffline(text)&&doc.posts.every((p:any)=>text.includes('id="src-'+p.id+'"')&&text.includes(safe(p.text)))&&text.includes('default-src')
}
function immutable(p:string,s:string){
 const tmp=p+'.'+process.pid+'-'+Date.now()+'.tmp'
 try{
  fs.writeFileSync(tmp,s,{mode:0o600,flag:'wx'})
  fs.linkSync(tmp,p)
 }finally{try{fs.unlinkSync(tmp)}catch{}}
}
export function deliver(room:string,t:any){
 const folder=deliverDir(room,t)
 const doc=cleanRecord(t)
 if(!doc.posts.length)throw Error('empty output')
 const plan:Unit[]=['record','report','page']
 const states:any={}
 const output:any={record:()=>JSON.stringify(doc,null,2),report:()=>manifest(doc),page:()=>page(doc)}
 for(const unit of plan){
  const data=output[unit](),want=sum(data),parents=requires[unit].map(x=>states[x].version)
  const op=sum(JSON.stringify([room,t.id,unit,pipeline,want,parents])).slice(0,20)
  if(!verify(unit,data,doc))throw Error(unit+' acceptance')
  let dest=path.join(folder,op+'-'+files[unit])
  let state='生成并验收'
  if(fs.existsSync(dest)){
    if(fs.realpathSync(dest)!==dest||!fs.lstatSync(dest).isFile())throw Error('unsafe output')
    if(sum(fs.readFileSync(dest,'utf8'))===want)state='原件复验通过'
    else{
     // Retain manual changes. A repair gets its own path; never clobber the input.
     let attempt=1
     for(;;){
      dest=path.join(folder,op+'-repair'+attempt+'-'+files[unit])
      if(!fs.existsSync(dest))break
      if(fs.realpathSync(dest)!==dest||!fs.lstatSync(dest).isFile())throw Error('invalid path')
      if(sum(fs.readFileSync(dest,'utf8'))===want)break
      if(++attempt>24)throw Error('repair limit')
     }
     state='保留修改，另存修复版'
    }
  }
  if(!fs.existsSync(dest))immutable(dest,data)
  if(fs.realpathSync(dest)!==dest)throw Error('invalid path')
  const actual=fs.readFileSync(dest,'utf8')
  if(sum(actual)!==want||!verify(unit,actual,doc))throw Error('output drift')
  states[unit]={operation:op,version:want,parents,file:path.basename(dest),state}
 }
 const entry={round:t.id,room,version:pipeline,items:states,accepted:true,checked:Date.now()}
 atomic(path.join(folder,'manifest.json'),entry)
 return entry
}
export function artifact(room:string,t:any,kind:string){
 if(!['report','page','record'].includes(kind))throw Error('unknown type')
 const folder=deliverDir(room,t)
 const unit=t.delivery?.items[kind]
 if(!unit||path.basename(unit.file)!==unit.file)throw Error('no artifact')
 const p=path.join(folder,unit.file)
 if(fs.realpathSync(p)!==p||!fs.lstatSync(p).isFile()||fs.statSync(p).size>5000000)throw Error('unavailable')
 const source=fs.readFileSync(p,'utf8')
 if(sum(source)!==unit.version)throw Error('output drift')
 return {name:files[kind as Unit],source,hash:unit.version}
}
