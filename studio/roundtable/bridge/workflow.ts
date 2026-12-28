/** One native task owns one turn. A prompt transform is scoped by both the
 * saved message and the chat, never by a global "last active" selection.
 * Unshared work stores counters and digests only. */
import path from 'node:path'
import fs from 'node:fs'
import {sum} from './meetingReview'
import {atomic} from './mission'
import {rootDir} from './history'
const policy:Record<string,string>={
 design:'对照当前版本和保留项，验证窄屏、操作顺序与回退。',
 engineering:'先核实当前实现，改动后运行与本次有关的检查；根据失败原因只重做相关部分。',
 review:'区分原始材料、推测和已验证结论。保留能改变选择的反例。',
 general:'按任务交付，核对结果和保留项，不把尝试当成成功。'
}
type Item={key:string;thread:string;kind:string;focus:string;began:number;source:string;id:string;steps:string[];events:any[];complete?:boolean;room?:string}
const pending=new Map<string,Item>()
const unit=(id:string,mid:string)=>sum(JSON.stringify([id,mid]))
const eventLimit=48
export function registerTask(id:string,mid:string,text:string,kind:string,focus:string){
 const now=Date.now()
 for(const [k,v] of pending)if(now-v.began>21600000||pending.size>80)pending.delete(k)
 const key=unit(id,mid)
 if(pending.has(key))return
 const i:Item={key,thread:sum(id),id:sum(mid),source:sum(text),kind,focus,began:now,steps:['识别目标',kind==='local'?'原会话处理':'协调本群','核对回执','记录结果'],events:[{type:'received',at:now}]}
 pending.set(key,i)
 save(i)
}
function save(i:Item){
 const dir=path.join(rootDir,'turns',i.thread)
 fs.mkdirSync(dir,{mode:0o700,recursive:true})
 if(fs.realpathSync(dir)!==dir)throw Error('unsafe turn')
 atomic(path.join(dir,i.key+'.json'),i)
}
export function observeRoom(id:string,mid:string,room:string){
 const i=pending.get(unit(id,mid));if(!i||i.kind==='local')return
 i.room=room;i.events.push({type:'room',at:Date.now()});save(i)
}
function find(input:any){
 if(!input?.threadId||!input?.originMessageId||input.isIncognito||input.isSystem||input.automated||input.replay||input.context?.isIncognito)return
 const r=pending.get(unit(input.threadId,input.originMessageId))
 if(r&&!r.complete&&Date.now()-r.began<21600000)return r
}
export function steer(input:any,output:any){
 const i=find(input)
 if(!i||typeof input.systemPrompt!=='string'||!output)return
 const instruction=i.kind==='local'
  ?'本次在当前聊天直接完成，不另开会或派发。'+(policy[i.focus]||policy.general)
  :'多方讨论的建群、收发与汇总由 HUD 处理。请只简短说明可在当前聊天或 HUD 查看分工与拍板，避免重复解同一道题、重复派单或代替他人作答。不要声称已送达或已完成。'
 if(!input.systemPrompt.includes(instruction))output.systemPrompt=input.systemPrompt+'\n\n'+instruction
 if(i.events.at(-1)?.type!=='prepared'){
   if(i.events.length<eventLimit)i.events.push({type:'prepared',at:Date.now(),model:sum(String(input.model||''))})
   save(i)
 }
}
export function finish(input:any){
 const i=find(input)
 if(!i||input.message?.role!=='assistant'||!input.response)return
 const r=input.response,body=typeof r.content==='string'?r.content.trim():''
 const stop=r.finishReasonNormalized||r.finishReason||'unknown'
 const state=!body?'empty':['stop','end_turn','end-turn'].includes(stop)?'reply':['length','error','cancelled','content-filter'].includes(stop)?'incomplete':'unconfirmed'
 const tokens=r.usage?.totalTokens
 i.events.push({type:state,at:Date.now(),observed:body?sum(body):undefined,chars:body.length,tokens:Number.isSafeInteger(tokens)&&tokens>=0?tokens:undefined})
 i.complete=true
 save(i);pending.delete(i.key)
}
export function disposeTurns(){pending.clear()}
