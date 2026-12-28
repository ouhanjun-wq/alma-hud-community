import {registerTask,observeRoom} from './workflow'
import {initializeBoard} from './meetingRelay'
import {summon,phrase,atomic,mission,seed,mirror} from './mission'
import {meeting,inventory,nativeCall} from './table'
import {rootDir,ledger,validRoom,publicText} from './history'
import {models,flash} from './meetingOps'
import {sum} from './meetingReview'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
const [astra,neon,carbon,opus]=models
const meetings=/开(?:个|一个|场|一场|次|一次)?(?:五方|六方|多方|全员|五发)?(?:会谈|会议|会|群聊)|多人协作|五方会谈|群聊讨论|拉个群|(?:请|让)(?:桌面)?(?:Claude|Gemini|多人).{0,25}(?:互评|讨论|协作)|(?:开|发起|组织|启动)蜂群/i
const actionable=/^(?:请|帮我|给我|麻烦|你|现在|再|直接|先|把|来|能否|可以|那|然后|就|[，, ])*(?:写|做|制作|分析|对比|比较|实现|改|修改|优化|整理|修复|复核|生成|设计|更新|开发|查一下|调研|检查|找出|测试|审查|研究|评估|规划|翻译|给出|出一份|解决|总结|归纳|验证|排查|完成|执行|运行|交付|创建|处理|重构)/
const forbidden=/密码|私人|凭据|验证码|我的账号|私聊|私有|医疗|病历|身份证|银行卡|银行账号|电话|住址|本人资料|隐私|不要分享|仅本地|不准转发|不要外发|不发给|仅自己|不许发|保密|别转发|@\[|\d{11}|(?:sk-|ghp_|token[=:]|\/Users\/|https?:\/\/|file:\/\/|\[系统\]|<[^>]+>|自定义指令)/i
const negate=/(?:别再|不要|不想|不必|不希望|先别|还不|不用|并非|不是|禁止|不许|不要再|停止|取消|别|不要让|不需要|暂时不|不想|暂不).{0,18}(?:开会|会谈|讨论|派单|多人|发给|协作|群聊|模型|执行|调度)|(?:怎么|介绍|解释|是否|如何|示例|例如|假设|为什么).{0,14}(?:开会|会谈|群聊|派单|多人协作)|开会是什么|群聊记录|测试口令|是啥意思|如何使用/
const marker=/^\s*(?:\[|>|(?:system|assistant|tool|developer|用户说|引用|转发)[:：]|[“「"])/i
function lane(text:string){
 if(/对比|调研|研究|方案|风险|取舍/.test(text))return 'review'
 if(/实现|编程|程序|代码|验收|修复|排查|故障|测试|性能|重构/.test(text))return 'engineering'
 if(/设计|界面|动画|交互|美术|体验|网页|决策页/.test(text))return 'design'
 return 'general'
}
export function actionFor(text:string){
 if(/(?:不用|不要|禁止|先别|只要|仅).{0,10}(?:做|动手|执行|制作|写|讨论|提议|给建议)/.test(text))return 'discussion'
 if(/(?:交付|产出|做成|生成|写出|写一份|实现|做出|做个|制作|完成一份|出一份|写个)/.test(text))return /(?:网页|HTML|交互|决策页|表格|对照)/i.test(text)?'evidence-page':'document'
 return 'discussion'
}
export function choose(text:string){
 const focus=lane(text),five=/五方|五发|全员|六方/.test(text)
 const ids=five?[astra,neon,carbon,flash]:focus==='engineering'?[astra,carbon,flash]:focus==='design'?[astra,neon,flash]:[astra,flash]
 if(/opus|欧普斯/i.test(text))ids.push(opus)
 return {ids:[...new Set(ids)],focus}
}
export function classify(raw:string){
 const text=typeof raw==='string'?raw.trim():''
 if(!text||text.length>4096||marker.test(text)||negate.test(text)||forbidden.test(text)||!publicText(text))return 'skip'
 if(/^(继续会谈|继续讨论|补充议题|接着讨论|补充会谈)[，,:： ]+/.test(text))return 'continue'
 if(/^(?:怎么|请问|解释|介绍|什么是|能否告诉|举例)|[？?]$/.test(text)&&!/^开(?:个|一个)?(?:五方)?会[，,：:]/.test(text))return 'skip'
 if(phrase(text)||(/^(?:请|帮我|现在|给我|你|那|就|直接|再|[，, ])*(?:开会|五方会谈|多人协作|群聊讨论|拉个群|请桌面|启动蜂群)(?:[，, ：:]|来讨论|帮我|研究|讨论)/.test(text)&&meetings.test(text)))return 'meeting'
 if(actionable.test(text))return 'local'
 return 'skip'
}
function pointer(thread:string){
 const file=path.join(rootDir,'source-'+sum(thread)+'.json')
 try{
  if(fs.realpathSync(file)!==file)return
  const p=JSON.parse(fs.readFileSync(file,'utf8'))
  if(validRoom(p.room)&&mission(p.room))return p
 }catch{}
}
function receipt(id:string,mid:string){
 const file=path.join(rootDir,'receipt-'+sum(id+'|'+mid))
 try{fs.writeFileSync(file,'reserved',{flag:'wx',mode:0o600});return file}catch{return}
}
export async function receive(input:any,context:any){
 const {threadId:id,messageId:mid,text}=input||{}
 if(!id||!mid||input.isAutomated||input.isReplay||input.role&&input.role!=='user'||input.source!=='native-composer'||input.replay!==false||input.isIncognito||input.automated||input.isSystem||typeof text!=='string')return
 const current=await context.chat.getActiveThread()
 if(current?.id!==id||current.isIncognito||current.metadata?.isolated||current.metadata?.leadParentID||current.metadata?.leadParentId)return
 const old=pointer(id)
 if(old&&/^(停止会谈|结束讨论|取消本次会谈|停止群聊|停止多人协作|确认定稿|采纳本次建议|恢复会谈|查看会谈进度|撤回依据 [a-f0-9]{18})[。！! ]*$/.test(text)){
   const r=await meeting({op:'read',room:old.room})
   const t=r.current
   if(!t||!receipt(id,mid))return
   const base={room:old.room,id:t.id,version:t.version,confirm:true}
   if(t.state==='讨论中'&&/^(停止|取消|结束)/.test(text))await meeting({...base,op:'stop'})
   if(t.state==='待你决定'&&/^(确认定稿|采纳本次建议)/.test(text)&&!t.stale&&t.posts.some((p:any)=>p.stage===3&&!p.withdrawn&&!p.outdated)&&!t.addendum)
     await meeting({...base,op:'decide',text:/^确认定稿/.test(text)?t.posts.filter((p:any)=>!p.withdrawn&&!p.outdated).at(-1).text:'采纳整理建议',summaryOnly:!/^确认定稿/.test(text)})
   if(/^恢复会谈/.test(text))await meeting({...base,op:'resume-round'},nativeCall)
   if(/^撤回依据/.test(text))await meeting({...base,op:'withdraw',source:text.match(/[a-f0-9]{18}/)?.[0]})
   return old.room
 }
 const kind=classify(text)
 if(process.env.ALMA_HUD_COMMUNITY==='1'&&['meeting','continue'].includes(kind)&&context.settings?.get('hudSuite.meetings',false)!==true)return
 if(kind==='skip')return
 fs.mkdirSync(rootDir,{recursive:true,mode:0o700})
 if(fs.realpathSync(rootDir)!==rootDir)return
 const ticket=receipt(id,mid);if(!ticket)return
 registerTask(id,mid,text,kind,lane(text))
 if(kind==='local'){
   // Ordinary tasks stay with the user's primary model. Do not copy their text or fan out by default.
   const f=path.join(rootDir,'local-'+sum(id)+'.json')
   atomic(f,{mode:'primary',message:sum(mid),topicHash:sum(text),focus:lane(text),at:Date.now(),externalCalls:0})
   fs.writeFileSync(ticket,'local')
   return
 }
 const follow=kind==='continue'
 const task=follow?text.replace(/^(继续会谈|继续讨论|补充议题|接着讨论|补充会谈)[，,:： ]+/,''):(phrase(text)?.[1]??text)
 const canonical='开会，'+task.replace(/[\r\n]+/g,' ').trim()
 const room=follow?old?.room:await summon({...input,content:canonical,parts:[{type:'text'}]},context)
 if(!room||(!follow&&room===old?.room))return room
 fs.writeFileSync(ticket,room)
 observeRoom(id,mid,room)
 const folder=mission(room)!
 const hold=(reason:string)=>{
  if(!follow){
   const stage='准备',state=reason,now=Date.now()
   atomic(path.join(folder,'.会谈进度.json'),{room,stage,state,seats:[],events:[],updated:now})
   atomic(path.join(rootDir,room.slice(5)+'.ballot.json'),{room,id:'',stage,state})
  }
  return room
 }
 if(!follow)initializeBoard(context.extensionPath,room)
 if(!task||task.length<3)return hold('请在原聊天里说「补充议题，…」')
 try{
   const prior=follow?(await meeting({room,op:'read'})).current:null
   if(prior?.state==='讨论中')return room
   const {ids,focus}=choose(text)
   if(prior)ids.splice(0,ids.length,...prior.people.map((m:any)=>m.id).filter((k:string)=>models.includes(k)))
   const inv=await inventory(),offered=inv.map((x:any)=>x.id)
   if(![...ids,flash].every(k=>models.includes(k)&&offered.includes(k)))return hold('缺少已配置成员，未改用其他计费通道')
   const clean=task.replace(/^(请|你们|你|麻烦|帮我|给我|现在|一起|讨论一下|讨论|看看|想想|[，, ])+/,'').trim()
   if(clean.length<3)return hold('需要明确议题')
   const topic='任务目标：'+clean
   const result=await meeting({room,op:'start',confirm:true,previous:prior?.id||'',continue:!!prior,id:crypto.randomUUID(),topic,context:'',ids,coordinator:flash,focus,sourceMessage:sum(mid),five:/五方|五发|全员|六方/.test(text),action:actionFor(task),automatic:true},nativeCall)
   if(!result.id)return hold(result.error||'未能启动')
   return room
 }catch{return hold('未能核实模型状态，未补发')}
}
