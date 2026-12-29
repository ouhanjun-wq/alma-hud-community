import {spawn, type ChildProcess} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
export const plugins=process.env.ALMA_PLUGINS_DIR || '';
export const dir=path.resolve(plugins,'../edge');
export const home=path.join(process.env.HOME || '', '.meter');
const app=path.join(dir,'Alma HUD.app/Contents');
export const resources=path.join(app,'Resources');
export const data=home;
export const executable=path.join(app,'MacOS/Alma HUD');
export class Edge {
  private child?:ChildProcess;
  private disposed=false;
  private attempts=0;
  constructor(private logger:{warn:(message:string)=>void}) {}
  start(){
    if(this.disposed)return false;
    if(this.child && this.child.exitCode===null)return true;
    if(!path.isAbsolute(plugins)||!path.isAbsolute(home)||!fs.existsSync(executable) ||
       process.env.ALMA_DATA_DIR!==path.join(process.env.HOME||'','Library/Application Support/alma') ||
       process.env.ALMA_HUD_TEST==='1')return false;
    fs.mkdirSync(data,{recursive:true,mode:0o700});
    if(fs.realpathSync(data)!==data)throw Error('Unexpected HUD profile');
    try {fs.copyFileSync(path.join(dir,'presentation.json'),path.join(data,'presentation.json'),fs.constants.COPYFILE_EXCL)}
    catch(e:any){if(e.code!=='EEXIST')throw e}
    try {fs.writeFileSync(path.join(data,'settings.json'),JSON.stringify({providers:{},settings:{
      quotaDisplay:'remaining',showMenuBarIcon:false,clientHooks:false,launchAtLogin:false,autoApprove:false,takeOver:false,
    }}),{flag:'wx',mode:0o600})}catch(e:any){if(e.code!=='EEXIST')throw e}
    const proc=spawn(executable,[],{cwd:home,stdio:['pipe','ignore','ignore'],env:{
      HOME:home,AGENTHUD_DATA_DIR:data,ALMA_HUD_MANAGED:'1',
      PATH:'/usr/bin:/bin:/usr/sbin:/sbin',LANG:'en_US.UTF-8',TMPDIR:home,
    }});
    proc.stdin.on('error',()=>{});
    const birth=Date.now()
    const clear=()=>{
      if(this.child!==proc)return
      this.child=undefined
      if(!this.disposed&&Date.now()-birth<5000&&this.attempts<2){
        const delay=[1500,4000][this.attempts++]
        setTimeout(()=>{if(!this.disposed&&!this.child)this.start()},delay).unref()
      }
    };
    proc.once('exit',clear);
    proc.once('error',()=>{clear();this.logger.warn('HUD 桌面组件未启动')});
    this.child=proc;
    return true;
  }
  open(view:'statistics'|'settings'){
    if(!this.start()||!this.child?.stdin?.writable)return {ok:false};
    this.child.stdin.write(view+'\n');return {ok:true}
  }
  dispose(){this.disposed=true;this.child?.stdin?.end()}
}

export function edgePanel(edge:Edge,client:{callTool:(name:string,args?:any)=>Promise<any>}) {
  let saving=false
  const ranges:Record<string,number[]>={simpleSize:[12,60],simpleGap:[0.1,0.6],ringWidth:[1,4],position:[0,1]}
  const choices:Record<string,string[]>={edge:['left','right','top','bottom'],simpleStyle:['rings','segments','bars','numbers','logos']}
  const keys=[...Object.keys(ranges),...Object.keys(choices),'showNumbers','separateAgents']
  return async (request:any)=>{
    if(request?.action==='settings'||request?.action==='statistics')return edge.open(request.action)
    if(saving)return {ok:false,reason:'正在保存，请稍候'}
    saving=true
    try {
      if(!edge.start())return {ok:false,reason:"桌面组件不可用"}
      const read=async()=>{
        const u=await client.callTool('get_hud',{})
        const screen=u.screens.find((s:any)=>s.primary)||u.screens[0]
        if(!screen)throw Error('display')
        return {screen,revision:u.revision,dirty:u.unsaved||u.appUnsaved,
          values:Object.fromEntries(keys.map(k=>[k,screen.hud[k]]))}
      }
      let state=await read()
      if(request?.action==='save'){
        if(state.dirty||state.revision!==request.revision||state.screen.key!==request.screen)
          return {ok:false,reason:'配置或屏幕已变化，请重新打开。原有草稿已保留。'}
        const hud:Record<string,any>={}
        for(const [key,v] of Object.entries(request.changes||{})){
          if(!keys.includes(key))throw Error('key')
          if(ranges[key]? typeof v!=='number'||!Number.isFinite(v)||v<ranges[key][0]||v>ranges[key][1]:
             choices[key]?typeof v!=='string'||!choices[key].includes(v):typeof v!=='boolean')throw Error('value')
          if(state.values[key]!==v)hud[key]=v
        }
        if(Object.keys(hud).length){
          const screen=state.screen.key
          await client.callTool('draft_hud',{screen,revision:state.revision,hud})
          await client.callTool('finish_hud_edit',{screen})
          state=await read()
          if(state.dirty||state.screen.key!==screen||Object.keys(hud).some(k=>state.values[k]!==hud[k]))
            return {ok:false,reason:'保存结果尚未核实，请在完整设置中检查。'}
        }
      }
      return {ok:true,revision:state.revision,screen:state.screen.key,values:state.values}
    } catch {return {ok:false,reason:'未能确认设置，请检查桌面组件或打开完整设置。'}}
    finally {saving=false}
  }
}
