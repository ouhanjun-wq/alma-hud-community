/** Check only the existing ChatGPT subscription, not an API key. Read the
 * documented app-server limits and close the helper's own stdin immediately.
 * Do not place account details in HUD files, logs, or provider prompts. */
import path from 'node:path'
import fs from 'node:fs'
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {HOME} from './sanitize'
let active:Promise<boolean>|undefined
let verifiedUntil=0
export function usableLimits(r:any,now=Date.now()){
 if(!r?.primary||!r.planType||/free|unknown|guest/i.test(r.planType))return false
 return [r.primary,r.secondary].filter(Boolean).every(w=>Number.isFinite(w.usedPercent)&&w.usedPercent>=0&&w.usedPercent<95&&Number.isSafeInteger(w.resetsAt)&&w.resetsAt*1000>now)
}
export async function subscription(){
 if(verifiedUntil>Date.now())return true
 if(active)return active
 const bundled=path.join(HOME,'.local/bin/codex')
 if(!fs.existsSync(bundled)||!fs.statSync(bundled).isFile())return false
 active=new Promise<boolean>((resolve)=>{
  const env:any={HOME,PATH:process.env.PATH||'/usr/bin:/bin',LANG:'en_US.UTF-8'}
  for(const k of ['TMPDIR','HTTPS_PROXY','HTTP_PROXY','NO_PROXY','USER','LOGNAME','SHELL'])if(process.env[k])env[k]=process.env[k]
  const p=spawn(bundled,['app-server','--listen','stdio://'],{env,cwd:HOME,stdio:['pipe','pipe','ignore']})
  const lines=createInterface({input:p.stdout})
  let settled=false
  const timer=setTimeout(()=>done(false),14000)
  function done(ok:boolean){
   if(settled)return
   settled=true;clearTimeout(timer);lines.close();p.stdin.end()
   if(ok)verifiedUntil=Date.now()+90000
   resolve(ok)
  }
  const send=(id:number,method:string,params:any)=>{if(!settled)p.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n')}
  p.once('error',()=>done(false));p.once('exit',()=>done(false));p.stdin.on('error',()=>done(false))
  lines.on('line',(line)=>{
   if(settled)return
   let x
   try{x=JSON.parse(line)}catch{return}
   if(x.id===1&&x.result)send(2,'account/read',{refreshToken:false})
   else if(x.id===2&&x.result?.account?.type==='chatgpt')send(3,'account/rateLimits/read',{})
   else if(x.id===3)done(usableLimits(x.result?.rateLimits))
   else if(x.id!=null)done(false)
  })
  send(1,'initialize',{clientInfo:{name:'hud-meeting-status',version:'1.0'}})
 }).finally(()=>active=undefined)
 return active
}
