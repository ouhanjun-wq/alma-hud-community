import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import {atomic,mission} from './mission'
import {rootDir,opKey,publicText} from './history'
import {type Seat, type Binding, type Request,ports,desktop,error,match,caption,role,control,hasAction,digest,trim,pause} from './meetingPort'
type Driver=ReturnType<typeof desktop>
type Shot=Awaited<ReturnType<Driver['inspect']>>
type Ticket={chipHash?:string;binding:Binding;room:string;round:string;seat:Seat;tag:string;stage:number;state:string;title?:string;bodyHash?:string;created:number}
type Save=(kind:string,info?:any)=>void
const working=new Set<Seat>()
export const messages:Record<string,string>={
 'desk-foreground':'桌面窗口正在使用，等待回到后台',
 'desk-invisible':'窗口不在当前桌面，未操作',
 'desk-bridge':'请检查 Alma 的辅助功能权限及内置桌面助手',
 'desk-paused':'本机桌面接力已暂停',
 'desk-offline':'请先启动对应的桌面应用',
 'desk-settings':'专用窗口正在显示设置，等待空白会谈页',
 'desk-no-blank':'没有唯一空白专用对话，未操作其他聊天',
 'desk-rebound':'窗口或对话已切换，已暂停',
 'desk-model':'没有核实要求的桌面型号',
 'desk-draft':'有草稿、附件或任务在进行，已保护',
 'desk-duplicate':'另一个会谈正在使用这位成员',
 'desk-control':'发送按钮不可用，未发送',
 'desk-input':'无法核实专用输入框，未发送',
 'desk-unknown':'原单已进入发送环节，仅核对回稿',
 'desk-window':'专用会话有变化，未操作',
 'desk-busy':'仍在生成，按原单等候',
 'desk-incomplete':'回稿缺少完整边界，已保留原单',
 'desk-closed':'当前桌面会谈已结束',
 'desk-verbatim':'材料需要脱敏，未发给桌面',
 'desk-new':'无法安全新建独立对话，请保留空白专用窗口'
}
const guard=(p:string)=>{if(fs.realpathSync(p)!==p)error('desk-window')}
function slot(seat:Seat){
 const dir=path.join(rootDir,'native-seats-v1')
 fs.mkdirSync(dir,{mode:0o700,recursive:true});guard(dir)
 const file=path.join(dir,seat+'.json')
 const get=():Ticket|undefined=>{
   if(!fs.existsSync(file))return
   guard(file)
   const st=fs.lstatSync(file)
   if(!st.isFile()||st.size>4096)error('desk-window')
   const row=JSON.parse(fs.readFileSync(file,'utf8'))
   if(row?.seat!==seat||!/^task:[0-9a-f]{18}$/.test(row?.room)||!/^[0-9a-f]{14}$/.test(row.tag))error('desk-window')
   return row
 }
 return {get,put:(x:Ticket)=>atomic(file,x)}
}
const header=(tag:string)=>'会谈单'+tag
const open=(tag:string)=>'H'+tag
const close=(tag:string)=>'Z'+tag
function similar(s:string){return trim(s).replace(/\s+/gu,' ')}
const flag=(a:any[],re:RegExp)=>a.some(e=>control(e)&&match(e,re))
const hasEvidence=(x:Shot,token:string)=>x.all.some(e=>!role(e,'TextArea')&&caption(e).some(l=>l.includes(token)))
const copyButton=(x:Shot)=>flag(x.all,/^(?:复制回答|复制|复制回复|Copy|Copy response|Copy answer|Copy reply)$/i)
// During long generation the Gemini model picker temporarily disappears.
// This is a read-only wait, never permission to send or accept an answer.
export function waitingForPicker(q:Shot,op:any,tag:string){
 return op?.model===ports.neon.id&&!!op?.pressed&&!!op?.ackAt&&op.preSend?.model===true&&
   !!q.busy&&!q.model&&!q.draft&&q.binding.pid===op.pid&&q.binding.window===op.window&&
   countOrders(q).at(-1)===tag&&hasEvidence(q,header(tag))
}
function check(x:Shot){
 if(!x.model)error('desk-model')
 if(!x.editor||!/^e\d+$/.test(x.editor.ref))error('desk-input')
 if(x.busy||flag(x.all,/^(?:移除附件|移除文件|删除附件|取消附件|移除图片|Remove attachment|Remove file|Remove image|Stop generating|停止生成|停止回答)/i))error('desk-draft')
 if(flag(x.all,/^(?:登录|登入|Log in|Sign in|重新登录)$/i))error('desk-window')
}
function fact(x:Shot){
 return {pid:x.binding.pid,window:x.binding.window,title:digest(x.title).slice(0,12),busy:x.busy,model:x.model,field:!!x.editor,draft:!!x.draft,send:x.send.length}
}
function clean(x:Shot){
 check(x)
 if(x.draft||x.send.length)error('desk-draft')
}
function blank(x:Shot,seat:Seat){
 clean(x)
 if(copyButton(x)||countOrders(x).length)error('desk-no-blank')
 if(seat==='neon'&&!/^Gemini [-–—] (新对话|New chat|新建对话)$/i.test(x.title))error('desk-no-blank')
 if(seat==='sonnet'&&(!/^(Claude|新建对话 [-–—] Claude|New chat [-–—] Claude)$/.test(x.title)||!x.all.some(e=>match(e,/今天有什么|想聊点什么|新建对话|What.*(?:help|today)|New chat/i))))error('desk-no-blank')
}
function countOrders(x:Shot){
 const seen=new Set<string>()
 for(const e of x.all)if(role(e,'Heading'))for(const s of caption(e))for(const v of s.matchAll(/会谈单([a-f0-9]{14})/g))seen.add(v[1])
 return [...seen]
}
/** The prompt contains the two markers separately, only a reply contains an entire marked payload. */
export function extractReply(x:Shot,tag:string){
 if(x.busy||!x.model||!hasEvidence(x,header(tag))||!copyButton(x))return
 const start=open(tag),end=close(tag)
 const f=x.all
 const question=f.findLastIndex((e:any)=>(role(e,'Heading')||role(e,'StaticText')||role(e,'Text'))&&caption(e).some(s=>s.includes(header(tag))))
 if(question===-1)return
 const fragments:string[]=[]
 const rest=f.slice(question+1)
 // In split view, Gemini may expose only AXTextAreas under a response.
 // Never inspect the composer, an artifact editor or a subsequent message.
 if(x.editor&&role(f[question],'Heading')&&countOrders(x).at(-1)===tag){
    const endOfReply=rest.findIndex((e:any)=>role(e,'Button')&&match(e,/^(复制回答|Copy response|Copy answer)$/i))
    const sameReply=rest.slice(0,Math.max(0,endOfReply))
    if(endOfReply>=0&&!sameReply.some((e:any)=>role(e,'Heading')&&match(e,/会谈单[a-f0-9]{14}/))){
      const parts=sameReply.filter((e:any)=>role(e,'TextArea')&&e.ref!==x.editor?.ref&&typeof e.value==='string'&&e.value.trim()&&
        !/^\s*<!doctype\s+html/i.test(e.value)&&!e.value.includes(header(tag)))
      const joined=parts.map((e:any)=>e.value).join('\n').trim()
      if(joined.startsWith(start)&&joined.endsWith(end)){
        const body=joined.slice(start.length,-end.length).trim()
        if(publicText(body)&&body.length>=8&&!body.includes(start)&&!body.includes(end)&&!body.includes('起始标记')){
          // Full accessible Markdown, if present, takes precedence over the
          // per-block text representation. Only use parts in the compact view.
          if(!sameReply.some((e:any)=>!role(e,'TextArea')&&caption(e).some(v=>v.includes(start)&&v.includes(end))))return body
        }
      }
    }
 }
 const response=rest.findIndex(e=>role(e,'Heading')&&match(e,/^(?:Claude 已回复|Claude said|Claude replied)/i))
 const source=response>=0?rest.slice(response):rest
 for(const e of source){
  if(control(e)||role(e,'TextArea')||role(e,'Link'))continue
  const values=caption(e).filter(s=>!s.includes('为便于完整收稿')&&!s.includes('起始标记')&&!s.includes('结束标记')&&!s.includes(header(tag)))
  for(const v of values){
   if(v.includes(header(tag))||v.includes('正文放在')||v.includes('起始标记'))continue
   const a=v.indexOf(start),b=v.indexOf(end,a+start.length)
   if(a>=0&&b>a+start.length+6){
    const text=v.slice(a+start.length,b).replace(/^[\s:：|]+|[\s|]+$/gu,'')
    if(text.length>=8&&publicText(text)&&!text.includes(start)&&!text.includes(end))return text
   }
  }
  if(role(e,'StaticText')||role(e,'Text')){
    const s=values.filter(v=>!v.includes(header(tag))).sort((a,b)=>b.length-a.length)[0]
    if(s&&fragments.at(-1)!==s&&!/^(?:Claude 已回复|Claude said|Claude replied)/i.test(s))fragments.push(s)
  }
 }
 const joined=fragments.join('\n')
 const a=joined.lastIndexOf(start),b=joined.indexOf(end,a+start.length)
 if(a<0||b<a+start.length+7)return
 const v=trim(joined.slice(a+start.length,b))
 if(v.length>=8&&publicText(v)&&!v.includes('正文放在')&&!v.includes(start)&&!v.includes(end)&&!v.includes(header(tag)))return v
}
export function deskText(ctx:any,tag:string,stage:number){
 const body=ctx.messages.at(-1).content
 const work=stage>0?body.replace(/https?:\/\/[^\s，。、）)\]>]+/gi,'〔网址可在原群核对〕'):body
 const words=[header(tag)+' · '+['分头实作','汇合讨论','追问回应'][stage],work,'按你自己的风格充分展开，欢迎举证。为便于完整收稿，请在正文开头单独写 '+open(tag)+'，结尾单独写 '+close(tag)+'。'].join('\n')
 if(!publicText(words)||words.length>14500||/https?:\/\/|(?:\n|\r)\s*(?:system|assistant|tool|developer)[:：]/im.test(words))error('desk-verbatim')
 return words
}
async function press(driver:Driver,seat:Seat,q:Shot,node:any){
 if(!hasAction(node)||!control(node)||await driver.status(seat)!==q.binding.pid)error('desk-control')
 const r=await driver.api('click',{ref:node.ref,pid:q.binding.pid,strategy:'ax',button:'left',click_count:1,show_cursor:false})
 if(r?.clicked!==node.ref||r?.strategy!=='ax')error('desk-unknown')
}
const one=(a:any[],re:RegExp)=>{
 const matches=a.filter(x=>control(x)&&match(x,re)&&hasAction(x))
 if(matches.length===1)return matches[0]
}
function chip(q:Shot,tag:string){
 const at=q.all.findLastIndex(e=>role(e,'Heading')&&match(e,new RegExp(header(tag))))
 if(at<0||countOrders(q).at(-1)!==tag)return
 const tail=q.all.slice(at+1)
 const end=tail.findIndex(e=>role(e,'Button')&&match(e,/^(复制回答|Copy response|Copy answer)$/i))
 if(end<0)return
 const candidates=tail.slice(0,end).filter(e=>role(e,'Button')&&typeof e.description==='string'&&/\.html?\b/i.test(e.description)&&e.description.length>=60)
 if(candidates.length!==1)return
 const text=trim(candidates[0].description)
 const names=[...new Set(text.match(/[a-zA-Z0-9][a-zA-Z0-9_.-]{1,82}\.html?\b/ig)||[])]
 if(names.length!==1||!publicText(text))return
 return {text,name:names[0],hash:digest(text),prompt:q.all[at]}
}
export function neonArtifact(q:Shot,tag:string,inputHash:string){
 if(!q.model||q.busy||!q.editor||q.draft||q.send.length)return
 const item=chip(q,tag)
 if(!item||!caption(item.prompt).some(x=>digest(x)===inputHash))return
 const code=one(q.all,/^(?:代码|Code)$/i),preview=one(q.all,/^(?:预览|Preview)$/i)
 if(!code||!preview||!!code.selected===!!preview.selected)return
 const titles=q.all.filter(e=>role(e,'Button')&&e.selected&&e.ref!==code.ref&&e.ref!==preview.ref&&
   caption(e).some(v=>v.length>=3&&item.text.includes(v)))
 if(titles.length!==1)return
 return {...item,code,preview,tab:titles[0].ref}
}
function fileAt(room:string,hash:string){
 if(!/^task:[a-f0-9]{18}$/.test(room)||!/^[a-f0-9]{64}$/.test(hash))error('desk-incomplete')
 const base=mission(room)
 if(!base)error('desk-closed')
 const dir=path.join(base!,'作品原件')
 if(!fs.existsSync(dir))fs.mkdirSync(dir,{mode:0o700})
 guard(dir)
 return path.join(dir,hash+'.html.txt')
}
export function readAttachment(room:string,meta:any){
 const target=fileAt(room,meta?.hash)
 guard(target)
 const st=fs.lstatSync(target)
 if(!st.isFile()||st.size!==meta.bytes||st.size>1048576)error('desk-incomplete')
 const full=fs.readFileSync(target,'utf8')
 if(digest(full)!==meta.hash)error('desk-incomplete')
 return full
}
export function checkedHTML(q:Shot,editor:string){
 const answers=q.all.filter(e=>role(e,'TextArea')&&e.ref!==editor&&typeof e.value==='string'&&/^\s*<!DOCTYPE\s+html\b/i.test(e.value)&&/<\/html>\s*$/i.test(e.value))
 if(answers.length!==1||Buffer.byteLength(answers[0].value)>1048576)return
 return answers[0].value as string
}
async function captureCode(driver:Driver,q:Shot,op:any,room:string,signal:AbortSignal){
 const item=neonArtifact(q,op.tag,op.inputHash)
 if(!item||!op.pressed||!op.ackAt||!item.preview.selected)return
 const inspect=async()=>{
   const x=await driver.inspect('neon',q.binding)
   const same=neonArtifact(x,op.tag,op.inputHash)
   if(!same||same.hash!==item.hash||q.title!==x.title)return
   return {x,same}
 }
 const check=await inspect()
 if(!check||!check.same.preview.selected)return
 await press(driver,'neon',check.x,check.same.code)
 let prev='',raw='',restored=false
 try{
   for(let n=0;n<6;n++){
     await pause(n?890:610,signal)
     const snap=await inspect()
     if(!snap||snap.x.draft)return
     if(!snap.same.code.selected)continue
     const full=checkedHTML(snap.x,snap.x.editor!.ref)
     if(full&&prev===full){raw=full;break}
     prev=full||''
   }
 }finally{
   if(!signal.aborted){
    const final=await inspect()
    if(final?.same.code.selected&&checkedHTML(final.x,final.x.editor!.ref)===(raw||prev||undefined)){
      await press(driver,'neon',final.x,final.same.preview)
      restored=true
    }
   }
 }
 if(!raw||!restored)return
 // Save verbatim as inert text. Do not evaluate model-authored code or forward
 // its source to peers. Only the original response and selected static labels
 // are eligible for the public conversation.
 const hash=digest(raw),target=fileAt(room,hash)
 const meta={kind:'local-html',name:item.name,bytes:Buffer.byteLength(raw),hash,verified:true}
 if(!fs.existsSync(target)){
   const file=fs.openSync(target,'wx',0o600)
   try{fs.writeFileSync(file,raw);fs.fsyncSync(file)}finally{fs.closeSync(file)}
 }
 if(readAttachment(room,meta)!==raw)error('desk-incomplete')
 return meta
}
function claim(q:Shot,old:Ticket){
 if(old.seat==='neon'&&old.chipHash)return old.title===digest(q.title)&&chip(q,old.tag)?.hash===old.chipHash
 if(old.title&&digest(q.title)!==old.title){
   const result=extractReply(q,old.tag)
   if(!result||digest(result)!==old.bodyHash)return false
 }
 const authorHeadings=q.all.filter(e=>role(e,'Heading')&&match(e,/^(?:您说[:：]|You said[:：])/i))
 if(old.seat==='sonnet'&&authorHeadings.length&&!match(authorHeadings.at(-1),new RegExp(header(old.tag))))return false
 return hasEvidence(q,header(old.tag))&&hasEvidence(q,close(old.tag))&&countOrders(q).at(-1)===old.tag
}
export function geminiNew(all:any[]){
 const choices=all.filter(e=>role(e,'Button')&&hasAction(e)&&match(e,/^(?:发起新对话|New chat)$/i))
 if(choices.length===1)return choices[0]
 const pane=all.findIndex(x=>role(x,'Splitter'))
 const inside=choices.filter(e=>pane>0&&all.indexOf(e)<pane&&e.bounds?.w>=100&&e.bounds?.h>=20)
 if(inside.length===1)return inside[0]
}
// A single, known, first-party "Quick writing" announcement replaces the
// editor in a just-created Claude window. Never touch a consent, sign-in,
// system prompt or another application. "Not now" does not enable a feature.
export function laterForAnnouncement(q:Shot){
 const start=q.title==='新建对话 - Claude'||q.title==='Claude'&&q.all.some(e=>role(e,'WebArea')&&match(e,/^新建对话 - Claude$/))
 if(!start||q.busy||q.editor||q.draft||q.model||copyButton(q)||countOrders(q).length)return
 const at=q.all.findIndex(e=>role(e,'Heading')&&match(e,/^使用快速书写，随时随地听写$/))
 if(at<0)return
 const dialog=q.all.slice(at,at+12)
 if(!dialog.some(e=>role(e,'StaticText')&&match(e,/^右 Command 键$/))||
    !dialog.some(e=>role(e,'StaticText')&&match(e,/您的话会直接出现在光标处|您说的话会直接出现在光标处/))||
    !one(dialog,/^开启$/)||dialog.some(e=>match(e,/权限|授权|允许|同意|登录|密码|钥匙串/)))return
 const later=one(dialog,/^暂不$/)
 return later&&role(later,'Button')?later:undefined
}
async function readyFresh(driver:Driver,seat:Seat,bind:Binding,s:AbortSignal,allowPromo:boolean){
 let dismissed=false
 for(let i=0;i<24;i++){
   if(i)await pause(i<5?450:1100,s)
   const q=await driver.inspect(seat,bind)
   if(q.busy||q.draft)error('desk-draft')
   if(seat==='sonnet'&&!q.editor&&q.all.some(e=>role(e,'Heading')&&match(e,/^(设置|Settings)$/i))&&
       q.all.some(e=>role(e,'ComboBox')&&match(e,/搜索设置|Search settings/i)))error('desk-settings')
   if(q.model&&q.editor){blank(q,seat);return q}
   if(seat==='sonnet'&&allowPromo&&!dismissed){
     const skip=laterForAnnouncement(q)
     if(skip){
       const twice=await driver.inspect(seat,bind)
       const ok=laterForAnnouncement(twice)
       if(!ok||ok.ref!==skip.ref)error('desk-window')
       await press(driver,seat,twice,ok);dismissed=true;continue
     }
   }
   if(q.editor&&!q.model&&i>=3)error('desk-model')
 }
 return error('desk-new')
}
async function newBlank(driver:Driver,seat:Seat,old:Ticket,s:AbortSignal){
 const bind=old.binding
 let q=await driver.inspect(seat,bind);clean(q)
 if(!claim(q,old))error('desk-window')
 let toggle=false
 if(seat==='neon'&&!geminiNew(q.all)){
    const bar=one(q.all,/^(?:打开\/关闭边栏|显示边栏|Toggle sidebar|Show sidebar)$/i)
    if(!bar)error('desk-new')
    await press(driver,seat,q,bar);toggle=true
    await pause(480,s)
    q=await driver.inspect(seat,bind);clean(q);if(!claim(q,old))error('desk-window')
 }
 const btn=seat==='sonnet'?one(q.all,/^(?:新建|新建对话|New chat)$/i):geminiNew(q.all)
 if(!btn)error('desk-new')
 await press(driver,seat,q,btn)
 for(let i=0;i<12;i++){
   await pause(380,s)
   const next=await driver.inspect(seat,bind)
   if(seat==='sonnet'&&laterForAnnouncement(next))return readyFresh(driver,seat,bind,s,true)
   try{blank(next,seat)}catch{continue}
   if(toggle){
    const etc=one(next.all,/^(?:打开\/关闭边栏|隐藏边栏|Toggle sidebar|Hide sidebar)$/i)
    if(etc){
     await press(driver,seat,next,etc);await pause(460,s)
     const reset=await driver.inspect(seat,bind);blank(reset,seat);return reset
    }
   }
   return next
 }
 return error('desk-new')
}
async function resolveWindow(driver:Driver,seat:Seat,old:Ticket|undefined,room:string,round:string,stage:number,s:AbortSignal):Promise<Shot>{
 if(stage===0){
   if(old&&!['closed','unsent'].includes(old.state)&&old.round!==round)error('desk-duplicate')
   if(old&&old.state==='closed'){
    let existing
    try{existing=await driver.inspect(seat,old.binding)}catch(e:any){if(e.message!=='desk-rebound')throw e}
    if(existing&&claim(existing,old))return await newBlank(driver,seat,old,s)
   }
   const fresh=await driver.inspect(seat)
   const ours=old?.state==='closed'&&old.binding.pid===fresh.binding.pid&&old.binding.window===fresh.binding.window
   return readyFresh(driver,seat,fresh.binding,s,ours)
 }
 if(!old||old.state!=='received'||old.room!==room||old.round!==round||old.stage!==stage-1)return error('desk-window')
 const q=await driver.inspect(seat,old.binding);clean(q)
 if(!claim(q,old))error('desk-window')
 return q
}
export function stagedOwnDraft(q:Shot,op:any,previous:any[],sid:string,ctx:any,stage:number,i:number){
 if(!q.draft||!op||!q.model||q.busy||!q.editor||q.send.length!==1)return
 const prior=[op,...previous.filter((p:any)=>p.sid===sid)]
 for(const x of prior){
  if(x.i!==i||x.stage!==stage||!['prepared','unsent'].includes(x.state)||x.sentAt||x.pressed||x.ackAt||x.window!==q.binding.window||x.pid!==q.binding.pid)continue
  if(!/^[a-f0-9]{14}$/.test(x.tag)||digest(q.draft)!==x.inputHash)continue
  const expected=deskText(ctx,x.tag,stage)
  if(x.inputHash===digest(expected)||x.inputHash===digest(expected.replace(/\n+/g,'　｜　')))return x
 }
}
// A process can stop after the application accepts a message. Reconcile
// against the complete question and reply on this exact, already-bound window.
// Recovered input is explicitly distinct from a logged, automatic AX press.
export function confirmedOriginal(q:Shot,op:any,earlier:any[],sid:string,ctx:any,stage:number,i:number){
 if(!q.model||q.draft||q.busy||!q.editor||!copyButton(q))return
 const prior=[op,...earlier.filter((v:any)=>v.sid===sid)]
 for(const x of prior){
   if(!x||x.pid!==q.binding.pid||x.window!==q.binding.window||x.stage!==stage||x.i!==i||!/^[a-f0-9]{14}$/.test(x.tag))continue
   const answer=extractReply(q,x.tag)
   if(!answer||countOrders(q).at(-1)!==x.tag)continue
   const text=deskText(ctx,x.tag,stage)
   if(x.inputHash!==digest(text)&&x.inputHash!==digest(text.replace(/\n+/g,'　｜　')))continue
   const body=q.all.filter(e=>role(e,'StaticText')||role(e,'Heading')).flatMap(e=>caption(e)).join('').replace(/\s+/gu,'')
   const actual=body.replace(/　｜　/gu,'')
   if(!text.split('\n').every(v=>actual.includes(v.replace(/\s+/gu,''))))continue
   return x
 }
}
async function standby(driver:Driver,seat:Seat,signal:AbortSignal,note:()=>void){
 const deadline=Date.now()+90000
 let announced=false
 for(;;)try{
   await driver.status(seat)
   return
 }catch(e:any){
   if(e.message!=='desk-foreground'||Date.now()>deadline)throw e
   if(!announced){announced=true;note()}
   await pause(2600,signal)
 }
}
export function closeSeats(t:any){
 if(!t?.desktopSeats||t.continuityVersion!==2)return
 for(const seat of t.desktopSeats as Seat[]){
  const port=slot(seat),r=port.get()
  if(r?.round===t.id&&r.state==='received')port.put({...r,state:'closed'})
 }
}
export function liveSeat(who:string):Seat|undefined{
 return who===ports.sonnet.id?'sonnet':who===ports.neon.id?'neon':undefined
}
export async function runDesktop(room:string,t:any,stage:number,i:number,ctx:any,bus:Request,signal:AbortSignal,save:Save):Promise<string>{
 const member=t.people[i],seat=liveSeat(member?.id)
 if(!seat||!t.desktopSeats?.includes(seat)||t.continuityVersion!==2||![0,1,2].includes(stage)||!mission(room))return error('desk-closed')
 if(working.has(seat))return error('desk-duplicate')
 const driver=desktop(bus,signal),sid=opKey(room,t.id,stage,i,member.id)
 const port=slot(seat)
 const previous=port.get()
 const prior=t.ops?.[sid]
 if(prior?.state==='received')return error('desk-unknown')
 working.add(seat)
 let slotData:Ticket|undefined,op:any=prior
 // Once dispatch has begun, an inspection failure must never turn an
 // uncertain send back into an unattempted draft.
 let attempted=!!(prior?.sentAt||prior?.pressed||prior?.ackAt||['sent','unknown','submitted','waiting'].includes(prior?.state))
 try{
  let q:Shot,tag:string
  const waitQuiet=()=>standby(driver,seat,signal,()=>{t.memberState[i]='窗口使用中，等待后台';save('desk-wait',{i,stage,sid})})
  await waitQuiet()
  if(prior&&['prepared','unsent'].includes(prior.state)&&prior.pid&&prior.window){
    const current=await driver.inspect(seat,prior)
    const known=confirmedOriginal(current,prior,t.revisions||[],sid,ctx,stage,i)
    if(known){
      const reply=extractReply(current,known.tag)!
      await pause(1200,signal)
      const fresh=await driver.inspect(seat,prior)
      if(!confirmedOriginal(fresh,prior,t.revisions||[],sid,ctx,stage,i)||extractReply(fresh,known.tag)!==reply)error('desk-incomplete')
      const done={seat,binding:fresh.binding,tag:known.tag,room,round:t.id,stage,state:'received',created:known.at,bodyHash:digest(reply),title:digest(fresh.title)}
      port.put(done)
      t.revisions??=[];t.revisions.push({...prior,sid})
      op=t.ops[sid]={...known,state:'received',responseHash:done.bodyHash,ended:Date.now(),reconciled:true,receipt:{seat,model:member.id,round:t.id,stage,tag:known.tag,matchingInput:true,matchingAnswer:true,stable:true,chars:reply.length,reconciled:true}}
      return reply
    }
  }
  if(prior&&['sent','unknown','submitted','waiting'].includes(prior.state)){
   if(!previous||previous.room!==room||previous.round!==t.id||previous.tag!==prior.tag||previous.stage!==stage)error('desk-unknown')
   slotData=previous;attempted=true;tag=previous!.tag
   q=await driver.inspect(seat,previous!.binding)
   if(!hasEvidence(q,header(tag)))error('desk-unknown')
  }else{
   let reuse:any
   if(prior&&['prepared','unsent'].includes(prior.state)&&prior.pid&&prior.window){
     const reading=await driver.inspect(seat,prior)
     check(reading)
     reuse=stagedOwnDraft(reading,prior,t.revisions||[],sid,ctx,stage,i)
     if(reading.draft&&!reuse)error('desk-draft')
     if(!reuse&&prior.inputKind&&prior.reason==='desk-input')error('desk-unknown')
   }
   q=reuse?await driver.inspect(seat,reuse):await resolveWindow(driver,seat,previous,room,t.id,stage,signal)
   check(q)
   if(!reuse)clean(q)
   tag=reuse?reuse.tag:crypto.randomBytes(7).toString('hex')
   const publicPrompt=deskText(ctx,tag,stage)
   const text=reuse?q.draft:publicPrompt
   const before=q.binding
   const current=await driver.inspect(seat,before);check(current)
   if(reuse){
    if(!stagedOwnDraft(current,prior,t.revisions||[],sid,ctx,stage,i)||digest(text)!==reuse.inputHash||current.draft!==text)error('desk-draft')
    if(stage===0&&copyButton(current))error('desk-window')
   }else{
    clean(current)
    if(stage===0)blank(current,seat)
   }
   if(q.title!==current.title||(stage!==0&&(!previous||!claim(current,previous))))error('desk-rebound')
   if(prior){t.revisions??=[];t.revisions.push({...prior,sid})}
   op=t.ops[sid]={i,stage,at:Date.now(),model:member.id,state:'prepared',tag,inputHash:digest(text),depends:ctx.deps,window:before.window,pid:before.pid,prepared:fact(current)}
   t.memberState[i]='核对专用输入框';save('desk-prepared',{i,stage,sid})
   if(await driver.status(seat)!==before.pid)error('desk-window')
   if(reuse){
    op.inputKind='verified-original'
   }else if(seat==='sonnet'){
    op.inputKind='focused-value'
    const r=await driver.api('type',{ref:current.editor.ref,text,replace:true,show_cursor:false})
    if(r?.typed!==current.editor.ref)error('desk-input')
   }else{
    op.inputKind='value'
    const rw=await driver.api('set_value',{ref:current.editor.ref,value:text})
    if(rw?.set!==current.editor.ref)error('desk-input')
   }
   let ready=false
   const renderedBy=Date.now()+105000
   for(let j=0;Date.now()<renderedBy;j++){
    await pause(j<5?240:j<18?640:2050,signal)
    await waitQuiet()
    if(j===18){t.memberState[i]='等待发送按钮就绪，未重复输入';save('desk-rendering',{i,stage,sid})}
    q=await driver.inspect(seat,before)
    check(q)
    if(current.title!==q.title)error('desk-window')
    op.preSend={...fact(q),typedChars:q.draft.length,visibleToken:hasEvidence(q,header(tag)),fieldFocused:!!q.editor?.focused}
    if(q.draft&&similar(q.draft)!==similar(text)&&!q.draft.includes(header(tag)))error('desk-input')
    if(q.send.length>1)error('desk-control')
    if(similar(q.draft)===similar(text)&&q.send.length===1){ready=true;break}
   }
   if(!ready){
    op.controlHints=q.all.filter(e=>role(e,'Button')&&match(e,/发送|Send|提交|Submit/i)).map(e=>({ref:e.ref,enabled:e.enabled,press:e.actions?.includes('AXPress'),label:caption(e).find(v=>v.length<48&&/发送|Send|提交|Submit/i)})).slice(-3)
    // Leave only a matching, unsent draft in place. Recovery revalidates its exact hash.
    error(q.draft===text?'desk-control':'desk-input')
   }
   signal.throwIfAborted()
   const last=await driver.inspect(seat,before)
   check(last)
   if(last.title!==q.title||similar(last.draft)!==similar(text)||last.send.length!==1)error('desk-rebound')
   if(stage>0&&previous&&!claim(last,previous))error('desk-rebound')
   slotData={seat,binding:before,tag,room,round:t.id,stage,state:'sent',created:Date.now()}
   port.put(slotData)
   op.state='sent';op.sentAt=Date.now()
   save('desk-send-begin',{sid,i,stage})
   attempted=true
   await press(driver,seat,last,last.send[0])
   op.state='submitted';op.pressed=Date.now();t.memberState[i]='等待对方接收'
   save('desk-submitted',{sid,i,stage})
  }
  const deadline=Date.now()+1200000
  let stable='',lastAt=0,clips=0,interruptions=0,preserved=false
  while(Date.now()<deadline){
   await pause(Date.now()-op.at>180000?2550:Date.now()-op.at>55000?1600:950,signal)
   await waitQuiet()
   try{q=await driver.inspect(seat,slotData!.binding);interruptions=0}
   catch(e:any){
    if(!op.ackAt||!['desk-bridge','desk-invisible'].includes(e.message)||++interruptions>3)throw e
    t.memberState[i]='回稿界面暂时繁忙，只重读原单'
    save('desk-read-delay',{i,stage,sid})
    await pause(3500*interruptions,signal)
    stable='';continue
   }
   if(waitingForPicker(q,op,tag)){
      if(t.memberState[i]!=='正在生成，完成后复核型号'){
        t.memberState[i]='正在生成，完成后复核型号'
        save('desk-rendering-answer',{i,stage,sid})
      }
      stable='';continue
   }
   if(!q.model)error('desk-model')
   const received=hasEvidence(q,header(tag))
   if(received&&!op.ackAt&&!q.draft){op.ackAt=Date.now();op.state='waiting';t.memberState[i]='已送达，等待回稿';save('desk-delivered',{i,stage,sid})}
   if(q.draft&&!q.draft.includes(header(tag)))error('desk-window')
   if(received&&countOrders(q).at(-1)!==tag)error('desk-window')
   const variant=seat==='neon'?neonArtifact(q,tag,op.inputHash):undefined
   const text=extractReply(q,tag)||variant?.text
   if(!text){
     stable=''
     if(!q.busy&&op.ackAt&&copyButton(q)&&hasEvidence(q,open(tag)))clips++
     if(clips===5&&!preserved){
       t.memberState[i]='完成标记尚未核对，保留原单'
       save('reading-original',{sid,stage,i});preserved=true
     }
     continue
   }
   if(stable!==text){stable=text;lastAt=Date.now();continue}
   if(Date.now()-lastAt<840||!op.ackAt)continue
   if(variant){
    t.memberState[i]='正在核对交互作品'
    save('desk-artifact',{i,stage,sid})
    const artifact=await captureCode(driver,q,op,room,signal)
    if(!artifact)error('desk-incomplete')
    op.artifact=artifact
   }
   const done={...slotData!,state:'received' as const,bodyHash:digest(text),title:digest(q.title),chipHash:variant?.hash}
   port.put(done)
   if(op.reason){op.recoveredFrom=op.reason;delete op.reason}
   op.state='received';op.responseHash=done.bodyHash;op.ended=Date.now()
   op.receipt={seat,model:member.id,round:t.id,stage,tag,matchingInput:true,matchingAnswer:true,stable:true,chars:text.length}
   return text
  }
  return error(clips?'desk-incomplete':'desk-unknown')
 }catch(e:any){
  if(op){
   op.state=attempted?'unknown':'unsent';op.reason=e?.message in messages?e.message:'desk-bridge';op.ended=Date.now()
   if(!attempted&&slotData?.state==='sent')port.put({...slotData,state:'unsent'})
  }
  throw e
 }finally{working.delete(seat)}
}
