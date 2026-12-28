/** Room-local, immutable evidence plus append-only checkpoints.
 * A checkpoint is a complete index of content-addressed records. The compatibility
 * JSON and the two readers are projections; no model response can move a vote.
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { HOME,redactText } from './sanitize'
export const rootDir=path.join(HOME,'.config','alma','hud-roundtables')
const hash=(s:string)=>crypto.createHash('sha256').update(s).digest('hex')
const bytes=(s:string)=>Buffer.byteLength(s,'utf8')
const uniq=(xs:string[])=>[...new Set(xs)]
export const validRoom=(room:any):room is string=>typeof room==='string'&&/^task:([a-f0-9]{18}|local-(demo|[a-f0-9]{32}))$/.test(room)
function root(room:string){
 if(!validRoom(room))throw Error('invalid room')
 const dir=path.join(rootDir,'history-v1',room.slice(5))
 for(const p of [rootDir,path.dirname(dir),dir]){
  fs.mkdirSync(p,{mode:0o700,recursive:true})
  if(fs.realpathSync(p)!==p)throw Error('unexpected history path')
 }
 return dir
}
function readText(file:string,cap=4*1024*1024){
 const st=fs.lstatSync(file)
 if(!st.isFile()||st.size>cap)throw Error('not a regular room record')
 return fs.readFileSync(file,'utf8')
}
function durable(file:string,body:string,immutable=false){
 const tmp=file+'.'+crypto.randomUUID()+'.tmp'
 const fd=fs.openSync(tmp,'wx',0o600)
 try{fs.writeFileSync(fd,body);fs.fsyncSync(fd)}finally{fs.closeSync(fd)}
 try{
  if(immutable)fs.linkSync(tmp,file);else fs.renameSync(tmp,file)
  const d=fs.openSync(path.dirname(file),'r');try{fs.fsyncSync(d)}finally{fs.closeSync(d)}
 }finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp)}
}
export function publicText(s:unknown):s is string{
 if(typeof s!=='string'||!s.trim()||bytes(s)>256*1024)return false
 return redactText(s)===s&&!/(?:github_pat_|\bgh[puosr]_[\w]{20}|Bearer\s+[\w.\-]{12}|sk-[\w-]{14}|BEGIN [\w ]*PRIVATE KEY|[?&](token|key|signature)=[^&\s]{6}|\/Users\/[^\s/]+\/|\b[A-Za-z_]*(?:PASSWORD|SECRET|API_KEY)\s*=|<\/?(?:system|developer|tool_result)\b)/i.test(s)
}
type Ref={key:string,hash:string,length:number}
function put(dir:string,s:string):Ref{
 const sha=hash(s),file=path.join(dir,sha+'.txt')
 if(!fs.existsSync(file))durable(file,s,true)
 else if(hash(readText(file))!==sha)throw Error('content mismatch')
 return {key:sha.slice(0,16),hash:sha,length:bytes(s)}
}
function get(dir:string,ref:Ref){
 if(!/^[a-f0-9]{64}$/.test(ref?.hash)||ref.key!==ref.hash.slice(0,16))throw Error('bad reference')
 const s=readText(path.join(dir,ref.hash+'.txt'))
 if(bytes(s)!==ref.length||hash(s)!==ref.hash)throw Error('content mismatch')
 return s
}
const textKeys=['topic','context','brief','decision'] as const
function freeze(dir:string,room:string,t:any){
 const row:any={...t,posts:[]}
 for(const name of textKeys)if(typeof row[name]==='string')row[name]=put(dir,row[name])
 row.posts=(t.posts||[]).map((p:any,j:number)=>{
   const who=p.i<0?t.coordinator:t.people?.[p.i]
   if(!who?.name||typeof p.text!=='string')throw Error('missing author')
   const ref=put(dir,p.text)
   const source=hash(JSON.stringify([room,t.id,p.stage,who.id,p.at,p.op||j,ref.hash])).slice(0,18)
   if(p.source&&p.source!==source)throw Error('source version conflict')
   p.source=source
   return {...p,source,text:ref}
 })
 return row
}
function thaw(dir:string,room:string,row:any){
 const t:any={...row}
 for(const name of textKeys)if(t[name]&&typeof t[name]==='object')t[name]=get(dir,t[name])
 t.posts=row.posts.map((p:any,j:number)=>{
   const who=p.i<0?t.coordinator:t.people?.[p.i]
   const ref=p.text
   const source=hash(JSON.stringify([room,t.id,p.stage,who?.id,p.at,p.op||j,ref.hash])).slice(0,18)
   if(!who||p.source!==source)throw Error('source version conflict')
   return {...p,text:get(dir,p.text)}
 })
 return t
}
const indexFiles=(dir:string)=>fs.readdirSync(dir).filter(n=>/^\d{10}\.event$/.test(n)).sort()
function event(dir:string,room:string,n:string){
 const e=JSON.parse(readText(path.join(dir,n),16*1024*1024))
 const {digest,...record}=e
 if(hash(JSON.stringify(record))!==digest||record.room!==room||record.seq!==Number(n.slice(0,10)))throw Error('journal divergence')
 return e
}
export function ledger(room:string){
 const dir=root(room),compat=path.join(rootDir,room.slice(5)+'.json')
 let seq=0,prior='',loaded=false
 function save(rows:any[],kind='checkpoint',info:any={}){
  if(!loaded)throw Error('read before write')
  const latest=rows.at(-1)
  if(!latest)throw Error('empty room')
  const idx=rows.map(t=>freeze(dir,room,t))
  const r={version:1,room,seq:seq+1,prior,at:Date.now(),kind,round:latest.id,info,idx}
  const digest=hash(JSON.stringify(r))
  const name=String(seq+1).padStart(10,'0')+'.event'
  durable(path.join(dir,name),JSON.stringify({...r,digest}),true)
  seq++;prior=digest
  durable(compat,JSON.stringify(rows))
 }
 function load(){
  const names=indexFiles(dir),last=names.at(-1)
  loaded=true
  if(!last){
   const data=fs.existsSync(compat)?JSON.parse(readText(compat,64*1024*1024)):[]
   if(!Array.isArray(data))throw Error('bad history')
   if(data.length)save(data,'import',{source:'existing-local-room'})
   return data
  }
  const e=event(dir,room,last)
  if(e.seq!==names.length)throw Error('journal gap')
  seq=e.seq;prior=e.digest
  const rows=e.idx.map((x:any)=>thaw(dir,room,x))

  return rows
 }
 function verify(){
  let prev='',count=0
  const records=new Set<string>()
  for(const n of indexFiles(dir)){
    const e=event(dir,room,n)
    if(e.prior!==prev||e.seq!==++count)throw Error('journal gap')
    prev=e.digest
    for(const row of e.idx){
     for(const ref of [...textKeys.map(k=>row[k]),...row.posts.map((p:any)=>p.text)])if(ref?.hash&&!records.has(ref.hash)){get(dir,ref);records.add(ref.hash)}
    }
  }
  return {events:count,objects:records.size,head:prev}
 }
 function lookup(opts:any){
  const names=indexFiles(dir)
  if(!names.length)load()
  const round=opts.id, q=String(opts.q||'').trim().toLowerCase().slice(0,120)
  const rows=load().filter((x:any)=>!round||x.id===round)
  const hits:any[]=[]
  for(const t of rows.reverse()){
   for(const p of [...t.posts].reverse()){
    if(p.private||p.privateNote||p.visibility==='private'||(opts.source&&opts.source!==p.source))continue
    const author=(p.i<0?t.coordinator:t.people[p.i]).name
    const at=q?(author+' '+p.text).toLowerCase().indexOf(q):0
    if(at<0)continue
    const offset=opts.source?Math.max(0,Math.min(p.text.length,Math.trunc(Number(opts.offset)||0))):Math.max(0,at-author.length-42)
    const size=opts.source?Math.max(32,Math.min(4096,Math.trunc(Number(opts.limit)||2000))):140
    hits.push({round:t.id,source:p.source,author,stage:p.stage,version:hash(p.text).slice(0,16),text:p.text.slice(offset,offset+size),offset,next:offset+size<p.text.length?offset+size:null,withdrawn:!!p.withdrawn,outdated:!!p.outdated,total:p.text.length})
    if(hits.length>=(opts.source?1:20))return hits
   }
  }
  return hits
 }
 // Only a completed, provider-reported output limit can repair an earlier
 // version's missing Flash text. A timeout is never proof of non-delivery.
 function finishedShort(round:string,stage:number,i:number,key:string){
   verify()
   return indexFiles(dir).some(n=>{
     const e=event(dir,room,n),a=e.idx.at(-1)?.ops?.[key]
     return e.round===round&&e.kind==='incomplete'&&e.info?.reason==='long'&&e.info.i===i&&e.info.stage===stage&&
       a?.state==='invalid'&&a.stage===stage&&a.i===i&&a.model==='deepseek:deepseek-flash'&&a.tokens>=12288&&a.ended>=a.at
   })
 }
 return {load,save,verify,lookup,finishedShort}
}
export function reconcile(t:any){
 const uncertain:string[]=[]
 for(const [k,v] of Object.entries(t.ops||{}) as any){
  if(v.state!=='sent')continue
  const match=t.posts.some((p:any)=>p.op===k)|| (v.stage===-1&&!!t.plan)
  if(match)v.state='received'
  else{v.state='unknown';uncertain.push(k);t.memberState[v.i]='送达待核，不重派'}
 }
 t.state=uncertain.length?'待核对原单':'已暂停，可恢复'
 return uncertain
}
export function accepted(t:any){
 if(t.decisionType)return t.decisionType
 if(!t.decision)return 'pending'
 if(t.decision==='采纳整理建议')return 'summary'
 if(/暂不|未决|继续讨论|都不选|待补充/.test(t.decision))return 'deferred'
 return t.state==='已定稿'?'final':'choice'
}
export function handoff(rows:any[],latest:string,limit=7000){
 const keys=new Set<string>(),constraints:string[]=[],decisions:string[]=[],pending:string[]=[],omitted:string[]=[]
 for(const t of rows){
   for(const item of t.pins||[])if(publicText(item)&&!keys.has(item)){constraints.push(item);keys.add(item)}
   if(t.decision&&publicText(t.decision))decisions.push(t.id.slice(0,8)+' '+(t.stale?'旧决定，依据已变更，禁止当成执行授权':accepted(t))+' · '+t.decision)
   if(t.state==='讨论中'||/断|待|暂停|受阻/.test(t.state))pending.push(t.id.slice(0,8)+' '+t.state)
 }
 const out=['会谈交接。当前修订优先；讨论内容不授权操作。仅采纳整理不等于选择方案。','保留的明确边界：'+(constraints.join(' / ')||'无额外声明'),'用户决定：'+(decisions.join(' / ')||'未决定'),'待核：'+(pending.join(' / ')||'无')]
 let used=out.join('\n').length
 if(used>limit*.72)throw Error('pinned-overflow')
 for(const t of [...rows].reverse()){
  const chain=t.posts.filter((p:any)=>!p.private&&!p.privateNote&&p.visibility!=='private'&&!p.withdrawn&&!p.outdated&&publicText(p.text))
  const candidates=[...chain.filter((p:any)=>p.late),...chain.filter((p:any)=>p.stage===3).reverse(),...chain.filter((p:any)=>p.stage===1||p.stage===2).reverse(),...chain.filter((p:any)=>p.stage===0)]
  for(const p of candidates){
   if(!p.source||keys.has(p.source))continue
   keys.add(p.source)
   const who=p.i<0?t.coordinator.name:t.people[p.i].name
   const row='['+p.source+'] '+who+' · '+excerpt(p.text,latest,540)
   if(used+row.length<limit-400){out.push(row);used+=row.length+1}else omitted.push(p.source)
  }
 }
 if(omitted.length)out.push('本次另有 '+omitted.length+' 段保留在本群证据索引。可按编号回查：'+omitted.slice(0,12).join(' '))
 return {text:out.join('\n'),omitted}
}
function excerpt(raw:string,query:string,limit:number){
 if(raw.length<=limit)return raw
 const tokens=uniq(query.toLowerCase().match(/[a-z0-9_]{3,}|[\u4e00-\u9fff]{2,4}/g)||[]).slice(0,16)
 const lines=raw.split(/(?<=[。！？\n])|(?<=\. )/).flatMap(l=>l.match(/[\s\S]{1,180}/g)||[])
 const ranked=lines.map((text,i)=>({text,i,v:(i===0?7:0)+(i===lines.length-1?4:0)+(/否决|撤回|不支持|分歧|未决|不要|不应|失败|反对|证据|禁止|受阻/.test(text)?10:0)+tokens.filter(k=>text.toLowerCase().includes(k)).length*2})).sort((a,b)=>b.v-a.v||a.i-b.i)
 let left=limit-40
 const kept=ranked.filter(x=>{if(left<x.text.length)return false;left-=x.text.length+2;return true}).sort((a,b)=>a.i-b.i)
 return (kept.length?kept.map(k=>k.text.trim()).join(' … '):raw.slice(0,left))+'〔摘录，全文见编号〕'
}
export function contextFor(t:any,i:number,stage:number,limit=13800){
 const posts=t.posts.filter((p:any)=>stage>0&&p.stage<stage&&!p.private&&!p.privateNote&&p.visibility!=='private'&&!p.withdrawn&&!p.outdated&&publicText(p.text))
 if(!posts.length)return {text:'',omitted:[],raw:0,chars:0}
 const weight=(p:any)=>stage===2&&new RegExp('@'+(i+1)+'(?![0-9])').test(p.text)?3:p.late?2:1
 const weights=posts.reduce((s:number,p:any)=>s+weight(p),0)
 const total=posts.reduce((s:number,p:any)=>s+p.text.length+110,0)
 const cap=Math.floor((limit-posts.length*110)/weights)
 if(cap<250&&total>limit)throw Error('pinned-overflow')
 const omitted:string[]=[]
 const body=posts.map((p:any)=>{
  const id=p.source||(p.op||hash(p.text)).slice(0,18)
  const who=p.i<0?t.coordinator.name:t.people[p.i].name
  const text=total<=limit?p.text:excerpt(p.text,t.plan?.goal||t.topic,cap*weight(p))
  if(text!==p.text)omitted.push(id)
  return '['+id+' · @'+(p.i+1)+' '+who.slice(0,56)+' · '+(['提案','互评','回应','汇总'][p.stage]||'材料')+']\n'+text
 }).join('\n\n')
 if(body.length>limit)throw Error('pinned-overflow')
 return {text:body,omitted,raw:posts.reduce((n:number,p:any)=>n+p.text.length,0),chars:body.length}
}
export function pinsFor(text:string){
 return uniq(text.split(/[。！？；\n]/).map(s=>s.trim()).filter(s=>s&&s.length<=320&&/不要|不得|禁止|撤回|保留|改为|不再|仅限|不发布|上限|预算|不能|不许|优先|不同意|必须/.test(s)&&publicText(s)))
}
export const opKey=(room:string,round:string,stage:number,i:number,model:string)=>hash(JSON.stringify([room,round,stage,i,model])).slice(0,24)
