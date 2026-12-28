import {ballotVersion} from './meetingReview'
import { HOME as profile,redactText as safeText } from './sanitize'
import fs from 'node:fs'
import crypto from 'node:crypto'
import path from 'node:path'
const store=path.join(profile,'.config','alma','hud-roundtables')
const base=path.join(profile,'AI-Collab','群聊')
const sha=(s:string)=>crypto.createHash('sha256').update(s).digest('hex')
export function atomic(file:string,obj:any){
 const tmp=file+'.'+crypto.randomUUID()
 fs.writeFileSync(tmp,JSON.stringify(obj),{mode:0o600,flag:'wx'})
 fs.renameSync(tmp,file)
}
export function mission(room:string){
 if(!/^task:[a-f0-9]{18}$/.test(room))return
 const d=path.join(base,room.slice(5))
 if(fs.existsSync(d)&&fs.realpathSync(d)===d)return d
}
export function seed(room:string){
 const d=mission(room)
 if(!d)return
 try{return JSON.parse(fs.readFileSync(path.join(d,'.会议准备.json'),'utf8'))}catch{}
}
// Match direct meeting imperatives only at the start of a native human turn.
// A question about the feature, an example, and a task framed as a question differ.
export function phrase(s:string){
 if(typeof s!=='string'||s.length>4096||safeText(s)!==s||/[<>]|https?:|\/Users\/|密钥|密码|验证码|令牌|私密|[\u0000-\u0008]|(?:sk-|ghp_|password|token=|手机号|家庭地址)/i.test(s))return
 const text=s.trim()
 if(/^(?:引用|转发|示例|假如|请问|如何|怎么|[“「"]|>|例子)|(?:^|\n)\s*(?:[>“「"]|(?:assistant|system|developer|tool|用户说|引用|转发)[:：])/i.test(text))return
 const result=text.match(/^(?:那|好|然后|我想让你|我想请你|我需要你|我希望你|现在|请|麻烦|帮我|你|直接|就|来|再|给我|一下|先|[，, \t]){0,16}(?:(?:开|发起|召集|召开|启动|组织)(?:一下|一场|一个|一次|场|个|次)?(?:五方|五发|多方|六方|全员)?(?:会谈|会议|会|群聊|多人协作|多方讨论)|多人协作|五方会谈|发起群聊|群聊讨论|群聊|拉个群|启动蜂群)(?:吧|试试吧|试试)?(?:[：:，,。！!\s]+|(?=讨论|分析|解决|帮我|研究|设计|看看|让他们|比较|评审|对比|给我|帮忙|检查|审查|优化|做|写|产出)|$)([\s\S]*)$/u)
 if(!result)return
 if(/^(?:是(?:否|什么)|怎么(?:用|开|设置|收费|关)|如何(?:使用|开启|设置|关闭)|为什么不|是什么意思|这个功能|有没有用|举例|是什么)/.test(result[1]))return
 return result
}
export async function summon(input:any,context:any){
 const thread=input?.threadId
 const match=phrase(input?.content)
 if(!match||!thread||input.isIncognito||input.automated||input.isSystem||input.replay||input.parts?.length!==1||input.parts[0].type!=='text')return
 const current=await context.chat.getActiveThread()
 if(current?.id!==thread||current.isIncognito||current.metadata?.isolated||current.metadata?.leadParentID||current.metadata?.leadParentId)return
 fs.mkdirSync(store,{recursive:true,mode:0o700})
 const file=path.join(store,'source-'+sha(thread)+'.json')
 const now=Date.now()
 const topic=match[1]?.trim()||''
 const hash=sha(input.content)
 try{const old=JSON.parse(fs.readFileSync(file,'utf8'));if(old.hash===hash&&now-old.at<300000)return old.room}catch{}
 const key=crypto.randomBytes(9).toString('hex'),room='task:'+key
 const dest=path.join(base,key)
 fs.mkdirSync(base,{recursive:true,mode:0o700})
 if(fs.realpathSync(base)!==base)return
 fs.mkdirSync(dest,{mode:0o700})
 const title='会谈 · '+new Date().toLocaleString('zh-CN',{hour12:false})
 const goal='每人解决一个不同的问题。分工收齐后一起讨论，保留分歧，最后由本人拍板。'
 atomic(path.join(dest,'.会谈进度.json'),{room,stage:'正在分工',state:'准备中',events:[],seats:[],updated:now})
 atomic(path.join(dest,'.会议准备.json'),{topicHash:sha(topic),room,at:now})
 atomic(path.join(dest,'.任务.json'),{task:room,host:crypto.randomUUID(),host_source:'alma',sourceHash:sha(thread),title,goal,started:now})
 atomic(file,{hash,room,at:now})
 return room
}
export const jobs=['拆解目标与落地','独立方案','找反例与风险','核实条件','比较取舍']
export function mirror(room:string,t:any){
 const d=mission(room)
 if(!d)return
 const metaFile=path.join(d,'.任务.json')
 if(t.plan?.goal&&fs.existsSync(metaFile)&&fs.realpathSync(metaFile)===metaFile){
  const m=JSON.parse(fs.readFileSync(metaFile,'utf8'))
  if(m.host_source==='alma'&&!m.namedByPlan&&/^会谈 · \d{4}/.test(m.title)){
   m.title='会谈 · '+t.plan.goal.slice(0,42);m.namedByPlan=true;atomic(metaFile,m)
  }
 }
 const events=t.imported?[]:[...(t.brief?[{i:-1,text:t.brief,at:t.at,stage:-1}]:[]),...t.posts.filter((p:any)=>!p.private&&!p.privateNote&&p.visibility!=='private')]
 const stage=['分头实作','汇合讨论','定向回应','汇总复盘','制作','返工'][t.stage]||'分工'
 const seats=[...t.people.map((p:any,i:number)=>({key:'worker'+i,name:p.name,state:t.memberState?.[i]||(t.state==='讨论中'?(t.stage<0?'等待分工':t.stage===3?'已回应':t.posts.some((m:any)=>m.i===i&&m.stage===t.stage)?'已回稿':stage):t.posts.some((m:any)=>m.i===i)?'已回稿':'未回稿'),duty:t.plan?.roles?.[i]||jobs[i]})),{key:'chair',name:t.coordinator.name,state:t.state==='讨论中'?stage:t.state,duty:'分工与复盘'}]
 const final=t.state==='待你决定'&&!t.stale
 const vote=t.vote||{question:'这次的讨论，接下来怎么处理？',options:['采纳整理建议','保留异议，继续讨论','暂不采用']}
 atomic(path.join(store,room.slice(5)+'.ballot.json'),{room,id:t.id,stage:final?'请你拍板':t.decisionType==='summary'||t.decision==='采纳整理建议'?'仅采纳整理':t.stale?'需复核':stage,state:t.state,choice:t.priorDecision&&t.stale?'原选择保留，依据已变':t.decision||'',version:ballotVersion(t),supplement:!!t.addendum,stale:!!t.stale,missing:(t.gaps||[]).length+(t.desktopMissing||[]).length,received:t.posts.filter((p:any)=>p.stage===0&&!p.withdrawn).length,expected:t.people.length+(t.desktopMissing||[]).filter((seat:string)=>!t.people.some((a:any)=>a.id==='relay:'+seat)).length,question:final?vote.question:'',options:final?vote.options:[]})
 atomic(path.join(d,'.会谈进度.json'),{room,id:t.id,updated:Date.now(),stage,state:t.state,seats,work:t.execution?{state:t.execution.state,reason:t.execution.reason}:undefined,events:events.map((p:any,i:number)=>({name:(p.i<0?t.coordinator:t.people[p.i]).name,sharedID:p.boardId||p.receivedFrom||'',body:(p.withdrawn?'〔已撤回，原文仅供核对〕\n':p.outdated?'〔依据已变，需复核〕\n':p.late?'〔迟到回稿，未进入原决定〕\n':'')+p.text,time:p.at,phase:p.stage,mid:sha(t.id+'-'+i).slice(0,12)})),decision:t.decision,delivery:t.delivery?.accepted?t.delivery:undefined,decidedAt:t.decidedAt,decisionType:t.decisionType||(t.decision==='采纳整理建议'?'summary':''),stale:!!t.stale,addendum:!!t.addendum})
}
