import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {execFile} from 'node:child_process'
import {HOME} from './sanitize'
const hash=(q:string)=>createHash('sha256').update(q).digest('hex')
export function initializeBoard(folder:string,room:string){
 if(!/^task:[a-f0-9]{18}$/.test(room)||!path.isAbsolute(folder||'')||!fs.existsSync(path.join(HOME,'.ai-collab','board.py')))return
 const helper=path.join(folder,'bridge/roomArchive.py')
 if(!fs.existsSync(helper)||fs.realpathSync(helper)!==helper)return
 execFile('/usr/bin/python3',['-IB',helper,room],{timeout:20000,maxBuffer:256000},()=>{})
}
function readOnly(p:string){
 if(!fs.existsSync(p)||fs.realpathSync(p)!==p||!fs.statSync(p).isFile()||fs.statSync(p).size>2000000)throw Error('invalid receipt')
 return fs.readFileSync(p,'utf8')
}
export function matchReceipt(room:string,d:string,seat:string,rev:string,question:string){
 try{
  if(!/^task:[a-f0-9]{18}$/.test(room)||!['neon','sonnet'].includes(seat)||!/^[-a-zA-Z0-9_.]{1,48}$/.test(rev))return
  if(d!==path.join(HOME,'AI-Collab','群聊',room.slice(5)))return
  const key=hash('['+[room,seat,rev,question].map(v=>JSON.stringify(v)).join(', ')+']').slice(0,16)
  const r=JSON.parse(readOnly(path.join(d,'.桌面交接',key+'.json')))
  if(r.status!=='complete'||r.task!==room||r.seat!==seat||r.historical||r.rev!==rev||r.question!==question||!r.answer||!r.end||!r.aid||r.token!=='desktop:'+key||!r.source)return
  const body={...r};delete body.seal
  const entries=Object.keys(body).sort().map(k=>[k,body[k]])
  if(hash(JSON.stringify(Object.fromEntries(entries))).slice(0,12)!==r.seal)return
  const folder=path.join(d,'桌面交接',key)
  const doc=JSON.parse(readOnly(path.join(folder,'回执.json')))
  const raw=readOnly(path.join(folder,'回稿.md'))
  if(doc.status!=='complete'||doc.task!==room||doc.token!==r.token||doc.answer?.sha256!==hash(raw)||doc.question?.sha256!==hash(question.trim()+'\n')||raw.trim()!==r.answer.trim())return
  return {source:r.aid,text:raw.trim(),digest:hash(raw.trim()),at:r.end,verified:true}
 }catch{return}
}
export function verifiedReply(d:string,job:any){
 const proof=matchReceipt(job.room,d,job.seat,'r'+job.id,job.prompt)
 if(proof)return {...proof,seat:job.seat,id:job.id,round:job.round,stage:job.stage,reviewed:true,room:job.room}
}
