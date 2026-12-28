import {request} from 'node:http'
import {readAttachment} from './desktopMeeting'
import {ports,seats} from './meetingPort'
import {mirror,seed,jobs,mission} from './mission'
import {deliver,artifact} from './delivery'
// One local transcript per HUD group. Nothing is sent until the host chooses the participants and confirms.
import {legion} from './legion'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { HOME } from './sanitize'
const active=new Map<string,AbortController>()
const dir=path.join(HOME,'.config','alma','hud-roundtables')
const label=['独立提案','交叉讨论','回应','综合结论']
// The agent can still be doing useful work when a normal fetch reaches its
// implicit five-minute response-header timeout. Bound localhost completions
// only by their own signal. Do not change global transport settings or retry.
export function completion(port:number,body:any,signal:AbortSignal){
 if(!Number.isSafeInteger(port)||port<1||port>65535||body?.hudConference!==1||body?.stream!==false||!signal)throw Error('channel')
 signal.throwIfAborted()
 const bytes=Buffer.from(JSON.stringify(body))
 return new Promise<any>((resolve,reject)=>{
   const req=request({host:'127.0.0.1',path:'/api/chat/completions',port,method:'POST',agent:false,signal,
     headers:{'content-type':'application/json','content-length':bytes.length}},res=>{
     if(res.statusCode!==200){res.resume();return reject(Error('response'))}
     const chunks:Buffer[]=[]
     let total=0
     res.on('error',reject)
     res.on('data',(chunk:Buffer)=>{
       if((total+=chunk.length)>2097152){req.destroy(Error('large'));return reject(Error('long'))}
       chunks.push(chunk)
     })
     res.once('end',()=>{
       if(!res.complete)return reject(Error('response'))
       try{resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))}catch{reject(Error('response'))}
     })
   })
   req.on('error',reject)
   req.end(bytes)
 })
}
async function alma(endpoint:string,body?:any,signal?:AbortSignal){
 const port=Number(process.env.ALMA_PORT||23001)
 if(!Number.isInteger(port)||port<1024||port>65535)throw Error()
 if(endpoint==='chat/completions'&&body?.hudConference===1&&signal)return completion(port,body,signal)
 const r=await fetch('http://127.0.0.1:'+port+'/api/'+endpoint,{method:body?'POST':'GET',redirect:'error',headers:{'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal})
 if(!r.ok)throw Error()
 return await r.json() as any
}
async function inventory(){
 const {data}=await alma('models',undefined,AbortSignal.timeout(8000))
 return data.filter((m:any)=>m.id&&m.providerId&&(['codex-acp:gpt-6.3-astra','antigravity-acp:gemini-4-neon','antigravity-acp:gemini-4-carbon','antigravity-acp:claude-opus-5-5'].includes(m.providerId+':'+m.id)||['openai','anthropic','google','aihubmix','openrouter','deepseek','moonshot','volcengine','copilot','claude-subscription','azure','zai-coding-plan','kimi-coding-plan','opencode-go','cloudflare-ai-gateway','ollama','custom','plugin'].includes(m.providerType)||String(m.providerId).startsWith('plugin:'))&&!m.capabilities?.imageOutput).map((m:any)=>({id:m.providerId+':'+m.id,name:(m.name||m.id)+' · '+m.providerName}))
}
const clean=(x:any)=>typeof x==='string'&&x.trim().length>0&&x.length<=12000&&!/(?:gh[pousr]_[\w]{20}|github_pat_|sk-[a-zA-Z0-9_-]{20}|BEGIN [\w ]*PRIVATE KEY|[?&]token=[\w-]{16})/i.test(x)
import {ledger,validRoom,reconcile,accepted,handoff,pinsFor,publicText} from './history'
import {parseBallot,reviewMemo,vote,ballotVersion,invalidate,collectInbox} from './meetingReview'
import {runMeeting,models,flash,boundedRepair} from './meetingOps'
export const nativeCall=Symbol('local-committed-request')
export {inventory}
export async function meeting(b:any,access?:symbol):Promise<any>{
 const {room,op}=b
 if(!validRoom(room))return {error:'请先打开一个任务群'}
 const trusted=access===nativeCall
 const journal=ledger(room)
 if(op==='resources'){
   const [a,b,c]=await Promise.allSettled([legion('squads'),legion('active'),alma('herdr/swarms',undefined,AbortSignal.timeout(7000))])
   return {squads:a.status==='fulfilled'?a.value.squads.map((v:any)=>({name:v.name,active:v.activeOp,budget:v.orders?.budget,slots:v.slots?.length})):null,ops:b.status==='fulfilled'?b.value.ops.map((v:any)=>({id:(v.op||v).id,state:(v.op||v).state,task:(v.op||v).task,progress:v.progress})):null,swarms:c.status==='fulfilled'?c.value.swarms:null}
 }
 if(op==='board'&&typeof b.target==='string'){
   const view=await alma('herdr/swarm?id='+encodeURIComponent(b.target),undefined,AbortSignal.timeout(8000))
   return {members:view.members.map((m:any)=>({name:m.name,state:m.state,agent:m.agent,model:m.model})),posts:view.posts.map(({seq,agent,text}:any)=>({seq,agent,text}))}
 }
 if(['post','deploy','halt','resume'].includes(op)&&b.confirm===true&&typeof b.target==='string'&&b.target&&b.target.length<180){
   if(['deploy','post'].includes(op)&&!clean(b.text))return {error:'请检查公开内容'}
   const key=crypto.createHash('sha256').update(JSON.stringify([room,op,b.target,b.text,b.id])).digest('hex')
   const receipt=path.join(dir,key+'.receipt')
   try{fs.writeFileSync(receipt,'待核对',{flag:'wx',mode:0o600})}catch{return {error:'已提交过，请检查原单'}}
   let result
   if(op==='post'){
      const r=await alma('herdr/swarm/post',{id:b.target,as:'you',text:b.text},AbortSignal.timeout(20000))
      if(!r.post?.seq)throw Error()
      result='已发布到蜂群 · #'+r.post.seq
   }else if(op==='deploy'){
      const a=await legion('deploy',{squad:b.target,task:b.text})
      result='军团行动 · '+a.op.id
   }else{
      const v=await alma(op==='halt'?'legion/stop':'legion/pause',{op:b.target,paused:false},AbortSignal.timeout(45000))
      if(!v.op||v.op.id!==b.target)throw Error()
      result='行动状态 · '+(v.op.pausedWhy||v.op.state)
   }
   fs.writeFileSync(receipt,result);return {result}
 }

 if(op==='models')return {models:await inventory()}
 if(op==='evidence')return {hits:journal.lookup(b)}
 if(op==='verify')return journal.verify()
 const history:any[]=journal.load(),last=history.at(-1)
 function save(kind:string,info:any={}){
   journal.save(history,kind,info)
   const t=history.at(-1)
   if(t.posts?.length&&(!t.continuityVersion||t.continuityVersion!==2||!t.gaps?.length&&t.posts.some((p:any)=>p.stage===3))&&['supplement','withdrawn','user-choice','user-final','recheck','settled'].includes(kind)&&mission(room)){
     try {
      t.delivery=deliver(room,t)
      delete t.deliveryFailed
     }catch {
      t.deliveryFailed=true; delete t.delivery
     }
     journal.save(history,t.deliveryFailed?'check-failed':'checked',{round:t.id,items:Object.keys(t.delivery?.items||{})})
   }
   mirror(room,t)
 }
 if(last&&!active.has(room)){
  if(last.state==='讨论中'){const pending=reconcile(last);save('reconcile',{pending})}
  for(const row of history.filter(x=>x.continuityVersion!==2&&x.desktop&&x.desktopSeats?.length)){
   const count=collectInbox(room,row,0,true)+collectInbox(room,row,1,true)
   if(count){
    if(row===last)save('supplement',{count})
    else {
     try{row.delivery=deliver(room,row)}catch{delete row.delivery;row.deliveryFailed=true}
     journal.save(history,'supplement-to-prior',{count,previous:row.id})
    }
   }
  }
 }
 if(op==='source-file'){
   const t=history.find(x=>x.id===b.id)
   const post=t?.posts.find((p:any)=>p.source===b.source&&!p.private&&!p.privateNote&&p.visibility!=='private'&&!p.withdrawn&&!p.outdated)
   if(!post||post.artifact?.kind!=='local-html'||post.artifact?.hash!==t.ops?.[post.op]?.artifact?.hash)return {error:'原件不可用'}
   try{return {name:post.artifact.name+'.txt',source:readAttachment(room,post.artifact),hash:post.artifact.hash}}
   catch{return {error:'原件已更改，未导出'}}
 }
 if(op==='artifact'){
   const t=history.find(x=>x.id===b.id)
   if(!t?.delivery?.accepted||t.delivery.failed)return {error:'文件尚未通过核对'}
   try{return artifact(room,t,b.kind)}catch{return {error:'文件已改动或找不到，先复核再取用'}}
 }
 if(op==='recheck'&&last?.id===b.id&&last.posts.length&&b.confirm===true&&!active.has(room)&&b.version===ballotVersion(last)){
   journal.verify();save('recheck',{by:'local'})
   return last.deliveryFailed?{error:'未通过文件复核，原件已保留'}:{ok:true,checks:last.delivery}
 }
 if(op==='read'){
   const row=b.id?history.find(x=>x.id===b.id):last
   const current=row?{...row,collected:row.collected?{key:row.collected.key,refs:row.collected.refs,ask:row.collected.ask}:undefined,execution:row.execution?{state:row.execution.state,reason:row.execution.reason,route:row.execution.route,count:row.execution.attempts?.length}:undefined,topic:row.plan?.goal||'整理议题中',pins:undefined,ops:undefined,sourceMessage:undefined,memo:reviewMemo(row),version:ballotVersion(row),posts:row.posts.filter((p:any)=>!p.private&&!p.privateNote&&p.visibility!=='private')}:null
   return {current,items:history.map(x=>({id:x.id,title:(x.plan?.goal||'会谈').slice(0,45),state:x.state,at:x.at}))}
 }
 if(op==='vote'){
   if(active.has(room)||!last)return {error:'还在收信或已换轮'}
   try{vote(last,b)}catch{return {error:'原问题已处理或依据已更新，请查看最新问题'}}
   save('user-choice',{type:accepted(last),index:b.index,version:b.version})
   return {ok:true}
 }
 if(op==='decide'&&b.confirm===true&&publicText(b.text)&&b.text.length<=12000&&last?.id===b.id&&b.version===ballotVersion(last)&&!active.has(room)&&!last.stale&&last.state==='待你决定'){
   last.decision=b.text;last.decisionType=b.summaryOnly?'summary':'final';last.state=b.summaryOnly?'已采纳整理':'已定稿';last.decidedAt=Date.now();last.decisionBasis=last.posts.filter((p:any)=>!p.withdrawn&&!p.outdated).map((p:any)=>p.source)
   save('user-final');return {ok:true}
 }
 if(op==='withdraw'&&last?.id===b.id&&!active.has(room)&&b.confirm===true&&b.version===ballotVersion(last)){
   if(!invalidate(last,b.source,'本人撤回这条依据'))return {error:'依据不存在或已撤回'}
   save('withdrawn',{source:b.source});return {ok:true}
 }
 if(op==='stop'&&last?.id===b.id&&active.has(room)){
  active.get(room)!.abort();return {ok:true}
 }
 if(op==='resume-round'&&trusted&&last?.id===b.id&&!active.has(room)&&last.continuityVersion===2&&['已暂停，可恢复','待收齐分工结果','待收齐讨论意见','待核对原单'].includes(last.state)){
   if(last.desktop&&!b.desktopEnabled)return {error:'桌面接入已关闭'}
   const pending=Object.keys(last.ops||{}).filter(k=>!String(last.ops[k].model).startsWith('relay:')&&['unknown','sent','cancelled','invalid'].includes(last.ops[k].state))
   if(last.stale||last.decision||pending.some(k=>!boundedRepair(room,last,k,journal.finishedShort)))return {error:'先核对未知的原单'}
   for(const k of pending){
     const a=last.ops[k];a.state='truncated';a.finish='length';a.beforeRepair='legacy-limit';save('limit-confirmed',{id:k,i:a.i,stage:a.stage})
   }
   last.state='讨论中';last.gaps=[];delete last.delivery;save('resume')
   return start(last)
 }
 if(op!=='start'||!trusted||b.confirm!==true||active.has(room)||!publicText(b.topic)||b.topic.length>6000||(b.context&&!publicText(b.context))||
 !Array.isArray(b.ids)||b.ids.length<2||b.ids.length>5||new Set(b.ids).size!==b.ids.length||b.ids.some((x:string)=>!models.includes(x))||
 typeof b.id!=='string'||!/^[-a-f0-9]{36}$/.test(b.id)||history.some(x=>x.id===b.id)||(last?.id||'')!==b.previous||b.coordinator!==flash)
 return {error:'原单可能仍在处理，或当前任务范围不符，未重复派发'}
 const gate=new AbortController()
 active.set(room,gate)
 try{
  const options=await inventory()
  const people=b.ids.map((id:string)=>options.find((x:any)=>x.id===id))
  const coordinator=options.find((x:any)=>x.id===flash)
  if(people.some((x:any)=>!x)||!coordinator)throw Error('channel')
  const carry=b.continue?handoff(history,b.topic):{text:'',omitted:[]}
  const desktopSeats=b.desktopEnabled?[...seats]:[]
  for(const k of desktopSeats)people.push({id:ports[k].id,name:ports[k].name})
  if(new Set(people.map((x:any)=>x.id)).size!==people.length)throw Error('channel')
  const now=Date.now()
  const t:any={desktop:!!desktopSeats.length,desktopSeats,action:b.action,estimated:b.continue?last?.estimated||0:0,memberState:{},coordinator,id:b.id,topic:b.topic,context:carry.text,omittedBefore:carry.omitted,people,posts:[],state:'讨论中',stage:-1,at:now,updatedAt:now,previous:last?.id,focus:b.focus,pins:[],ops:{},usage:{},sourceMessage:b.sourceMessage,lesson:b.lesson||'',project:b.project||'',continuityVersion:2}
  history.push(t)
  save('opened',{round:t.id,previous:last?.id})
  return start(t,gate)
 }catch(e:any){active.delete(room);return {error:e.message==='pinned-overflow'?'关键边界超出本轮容量，已保留原稿':'本机通道或资料未就绪，未自动更换模型'}}
 function start(t:any,ctrl=new AbortController()){
   active.set(room,ctrl)
   void runMeeting(room,t,ctrl,alma,save).catch(()=>{t.state='存档不完整，需核对原单';try{mirror(room,t)}catch{}}).finally(()=>{if(active.get(room)===ctrl)active.delete(room)})
   return {id:t.id}
 }
}
export function closeMeetings(){for(const g of active.values())g.abort()}
