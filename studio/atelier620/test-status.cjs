const fs=require('fs'),assert=require('assert/strict')
const web=fs.readFileSync(__dirname+'/web/app.js','utf8')
const done=new Function(web.slice(web.indexOf('  function isDoneStatus('),web.indexOf('  function isRunningStatus('))+';return isDoneStatus')()
for(const label of ['空闲','待命','已停止','待核对','取消','出错','未完成','记录'])assert.equal(done({status:'done',statusLabel:label}),false)
assert(done({status:'done',statusLabel:'已回稿'}))
for(const file of process.argv.slice(2)){
 const code=fs.readFileSync(file,'utf8')
 function fn(start,end,args){
 const a=code.indexOf(start),b=code.indexOf(end,a)
 assert(a>0&&b>a)
 return new Function(...args,code.slice(a,b).replaceAll(": FlowNode['status']",'')+'; return {status,statusLabel}')
 }
 const live=fn('const isRunning = s.state','const u = s.usage',['s'])
 for(const [state,leadLabel,expected] of [['idle','','idle'],['running','','running'],['waitingForApproval','','waiting'],['idle','已停止','waiting'],['idle','已结束','done'],['idle','空闲','idle'],['completed','','done'],['unknown','','waiting']]){
 const v=live({state,leadLabel});assert.equal(v.status,expected);assert.equal(done(v),expected==='done')
 }
 const snap=fn('const isWaiting = snap?.state','const u = b.usage',['snap','b','isRunning'])
 assert(!done(snap(undefined,{},false)));assert(!done(snap({state:'idle'},{},false)));assert(done(snap({state:'done'},{},false)))
 const msg=fn('const isRecord = m.role','const firstLine',['m','bodyStr','isBlocked','isDispatch','isWaiting'])
 for(const role of ['user','assistant'])assert.equal(done(msg({role},'正文',false,false,false)),role==='assistant')
 console.log(file,'passed')
}
