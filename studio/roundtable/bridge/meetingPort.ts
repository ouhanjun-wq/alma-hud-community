/** Only the master's explicitly requested conference can use these two ports.
 * The platform client owns AX access. Never synthesize a key, click a pixel,
 * wake a hidden app, read the pasteboard or turn on accessibility. */
import fs from 'node:fs'
import path from 'node:path'
import {HOME} from './sanitize'
import {createHash} from 'node:crypto'
export type Seat='sonnet'|'neon'
export const seats:Seat[]=['sonnet','neon']
export const ports = {
 sonnet:{id:'relay:sonnet',name:'桌面 Claude · Sonnet 5.6 中等',bundle:'com.anthropic.claudefordesktop'},
 neon:{id:'relay:neon',name:'桌面 Gemini · Neon',bundle:'com.google.GeminiMacOS'}
}
export type Request=(route:string,body?:any,signal?:AbortSignal)=>Promise<any>
export const digest=(s:string)=>createHash('sha256').update(s).digest('hex')
export const pause=(ms:number,s:AbortSignal)=>new Promise<void>((resolve,reject)=>{
 const cancel=()=>{clearTimeout(timer);reject(Error('stopped'))}
 const timer=setTimeout(()=>{s.removeEventListener('abort',cancel);resolve()},ms)
 if(s.aborted)cancel(); else s.addEventListener('abort',cancel,{once:true})
})
export const error=(key:string):never=>{throw Error(key)}
export const trim=(s:any)=>String(s||'').replace(/\r\n?/g,'\n').replace(/\u00a0/g,' ').replace(/[\u200B\uFEFF]/g,'').trim()
export const caption=(e:any)=>[e?.title,e?.description,e?.value].filter(v=>typeof v==='string').map(trim).filter(Boolean)
export const match=(e:any,re:RegExp)=>caption(e).some(x=>re.test(x))
export const role=(e:any,s:string)=>e?.role==='AX'+s||e?.role===s
export const control=(e:any)=>role(e,'Button')||role(e,'PopUpButton')||role(e,'Link')||role(e,'MenuButton')
export const hasAction=(e:any)=>e?.enabled!==false&&/^e[\w:.\-]+$/.test(e?.ref||'')&&e.actions?.includes('AXPress')
export const isMain=(seat:Seat,title:string)=>seat==='sonnet'?/^(?:Claude|.*[—–-] Claude)$/.test(title):/^(?:Gemini|Gemini [-–—] .+)$/.test(title)
export type Binding={pid:number,window:number}
// Long Gemini Markdown answers expose a text area per paragraph and code
// block. Never treat an answer, including one saying “问问 Gemini”, as input.
// Identify the composer by its own metadata, toolbar and row boundary.
export function meetingEditorField(seat:Seat,all:any[]){
 const fields=all.filter(e=>role(e,'TextArea')&&e.enabled!==false)
 if(seat==='sonnet')return fields.length===1?fields[0]:null
 const named=(e:any)=>[e.title,e.description,e.placeholder].some(v=>typeof v==='string'&&/^(?:问问 Gemini|问问Gemini|Ask Gemini|Enter a prompt|输入提示词|给 Gemini 发消息)$/i.test(trim(v)))
 const candidates=fields.filter(e=>{
   const i=all.indexOf(e)
   // A sidebar has its own AXRows before the splitter. Only message rows
   // within the same pane can contain rendered answers.
   const divider=all.findLastIndex((x,j)=>j<i&&role(x,'Splitter'))
   const row=all.findLastIndex((x,j)=>j<i&&role(x,'Row'))
   if(i<1||!role(all[i-1],'ScrollArea'))return false
   // In the compact view the divider is omitted. Once there is text, the
   // scroll area describes the editor by mirroring its value, not its hint.
   const scroller=all[i-1]
   const pair=named(e)&&(match(scroller,/^(问问 Gemini|Ask Gemini)$/i)||
     !!trim(e.value)&&typeof scroller.value==='string'&&scroller.value===e.value)
   if(row>divider&&!pair)return false
   const controls=all.slice(i+1,i+9)
   const has=(re:RegExp)=>controls.some(a=>role(a,'Button')&&match(a,re))
   return has(/^(?:附加|添加附件|Attach|Add files|Attach files|添加文件)$/i)&&has(/Neon(?: 高| High)?[,，\s]*(?:选择模型|Choose model|Select model|Model picker)/i)
 })
 if(candidates.length===1&&(named(candidates[0])||!!trim(candidates[0].value)))return candidates[0]
 if(fields.length===1&&named(fields[0])&&!all.some(e=>role(e,'Row')))return fields[0]
 return null
}
export function desktop(bus:Request,s:AbortSignal){
 async function api(part:string,payload?:any){
  s.throwIfAborted()
  if(fs.existsSync(path.join(HOME,'.ai-collab/PAUSED'))||process.env.ALMA_CU_FORCE_SYNTH==='1')error('desk-paused')
  try{return await bus('computer-use/'+part,payload,AbortSignal.any([s,AbortSignal.timeout(part==='snap'?19400:12000)]))}
  catch(e){if(s.aborted)throw e;return error('desk-bridge')}
 }
 async function status(seat:Seat){
   const b=ports[seat].bundle
   const row=(await api('apps')).apps?.filter((a:any)=>a.bundle===b&&a.running!==false)
   if(!row||row.length!==1||!Number.isSafeInteger(row[0].pid)||row[0].pid<=0)error('desk-offline')
   if(row[0].active!==false)error('desk-foreground')
   return row[0].pid as number
 }
 async function windows(seat:Seat){
   const pid=await status(seat)
   const raw=await api('windows',{pid})
   if(raw?.app?.pid!==pid||raw?.app?.bundle!==ports[seat].bundle)error('desk-rebound')
   return {pid,wins:(raw.windows||[]).filter((x:any)=>x.id>0&&Number.isSafeInteger(x.id)&&!x.minimized&&x.bounds?.w>=340&&x.bounds?.h>=240&&isMain(seat,x.title||'')) as any[]}
 }
 async function inspect(seat:Seat,binding?:Binding){
  const {pid,wins}=await windows(seat)
  const eligible=binding?wins.filter(w=>w.id===binding.window&&pid===binding.pid):wins.filter(w=>seat==='sonnet'?/^(Claude|新建对话 [-–—] Claude|New chat [-–—] Claude)$/.test(w.title):/^Gemini [-–—] (新对话|New chat|新建对话)$/i.test(w.title))
  if(eligible.length!==1)error(binding?'desk-rebound':wins.length?'desk-no-blank':'desk-invisible')
  const win=eligible[0]
  const read=(compact:boolean)=>api('snap',{pid,window_id:win.id,interactive_only:compact,depth:compact?10:seat==='neon'?15:36,wakeup_seconds:compact?0:0.9})
  // The preview pane may hold an entire web application. A compact AX scan
  // reaches the native chat and tab controls without walking the web page.
  let snap=await read(seat==='neon')
  if(seat==='neon'&&snap.app?.pid===pid&&snap.window?.id===win.id){
    const hasTabs=snap.elements.some((e:any)=>role(e,'Button')&&match(e,/^(?:预览|Preview|代码|Code)$/i))
    if(!hasTabs&&await status(seat)===pid)snap=await read(false)
  }
  if(snap.app?.bundle!==ports[seat].bundle||snap.app.pid!==pid||snap.window?.id!==win.id||!['populated','woke_up'].includes(snap.ax_status)||!snap.elements?.length)error('desk-invisible')
  const all=snap.elements as any[]
  const editor=meetingEditorField(seat,all)
  const model=seat==='sonnet'?all.some(e=>control(e)&&match(e,/^(?:(?:模型|Model)[：:]\s*)?(?:Claude )?Sonnet 5\.6(?:[·,\s]+)(?:中等|Medium)/i)):all.some(e=>control(e)&&match(e,/^(?:Gemini )?Neon(?: 高| High)?[,，\s]*(?:选择模型|Choose model|Select model|Model picker)?$/i))
  const busy=all.some(e=>control(e)&&match(e,/^(?:停止(?:回答|生成|响应|回复|任务|运行)?|取消生成|Stop(?: generating| response| reply| task)?)$/i))
  const send=all.filter(e=>role(e,'Button')&&hasAction(e)&&match(e,/^(发送|发送消息|提交|发送提示|发送提示词|Send|Send message|Send prompt|Submit)(?:\s*[\(（].*)?$/i))
  const draft=trim(editor?.value)
  return {all,editor,model,draft,busy,send,binding:{pid,window:win.id},title:win.title}
 }
 async function health(seat:Seat){
  try{
   const q=await inspect(seat)
   const fields=q.all.filter(e=>role(e,'TextArea'))
   return {seat,present:true,model:q.model,empty:!!q.editor&&!q.draft,busy:q.busy,bind:q.binding,
     snapshotCount:q.all.length,inputs:fields.map(e=>[e.role,!!e.ref,e.enabled,!!e.value]),blankLabel:q.all.some(e=>match(e,/今天有什么|想聊点什么|问问 Gemini|新建对话|How can I help/i)),
     modelPicker:q.all.filter(e=>control(e)&&match(e,/Sonnet|Neon|选择模型|选择模式|模型：/i)).map(e=>[e.role,caption(e).filter(s=>/Sonnet|Neon|模型/.test(s)).map(v=>v.slice(0,42)),e.actions]),
     sendReady:q.send.length===1}
  }catch(e:any){return {seat,error:e.message}}
 }
 return {health,inspect,windows,status,api}
}
