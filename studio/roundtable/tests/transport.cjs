const fs=require('node:fs'),assert=require('node:assert/strict'),http=require('node:http'),os=require('node:os'),path=require('node:path')
const dir=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'hud-http-')))
const root=path.resolve(process.argv[2]||'hud-suite/bridge')
const home=process.env.HOME
const {buildSync}=require('esbuild')
buildSync({stdin:{contents:"export * from './table'; export * from './meetingOps'",resolveDir:root,loader:'ts'},outfile:dir+'/m.cjs',platform:'node',bundle:true})
process.env.HOME=dir
const {canComplete,boundedRepair,flash,completion}=require(dir+'/m.cjs')
const body={hudConference:1,stream:false}
let count=0,port,ended=0
const run=(mode,signal=AbortSignal.timeout(4000))=>completion(port,{...body,mode},signal)
const server=http.createServer((req,res)=>{
 count++
 assert.equal(req.url,'/api/chat/completions')
 assert.equal(req.socket.remoteAddress,'127.0.0.1')
 let input=''
 req.on('data',v=>input+=v)
 req.on('end',()=>{
  switch(JSON.parse(input).mode){
  case 'redirect':res.writeHead(301,{Location:'http://127.0.0.1:'+port+'/unexpected'});return res.end()
  case 'huge':return res.end(Buffer.alloc(2200000))
  case 'down':return req.socket.destroy()
  case 'cancel':res.once('close',()=>ended++);return
  case 'wait':setTimeout(()=>res.end(JSON.stringify({ok:true,proof:'本机迟到的回应'})),process.env.DELAY?Number(process.env.DELAY):80);return
  default:res.end('a')
  }
 })
})
;(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 port=server.address().port
 try{
  assert.throws(()=>completion(port,{},new AbortController().signal))
  assert.throws(()=>completion(0,body,new AbortController().signal))
  for (const k of ['redirect','huge','down','not-json']) await assert.rejects(run(k))
  const c=new AbortController()
  setTimeout(()=>c.abort(),100)
  await assert.rejects(run('cancel',c.signal))
  await new Promise(r=>setTimeout(r,100))
  assert.equal(ended,1)
  for(const model of ['other',flash])for(const reason of ['stop','unknown','abort','length','filter'])for(const recovery of [true,false])assert.equal(canComplete(model,reason,recovery),model===flash&&reason==='length'&&!recovery)
  console.log('Loopback transport cancellation, redirects, invalid response, 2MiB, no retry, 20 combinations OK',new Date())
  const x=Date.now()
  const res=await run('wait',AbortSignal.timeout(330000))
  assert.deepEqual(res,{ok:true,proof:'本机迟到的回应'})
  assert.equal(count,6)
  console.log('Response time (ms)',Date.now()-x,'requests',count,'OK',new Date())
 }finally{server.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1})
