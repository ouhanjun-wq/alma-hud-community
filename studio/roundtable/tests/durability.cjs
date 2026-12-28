// Exercise the production journal. No network, model calls or normal user profile.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),proc=require('node:child_process')
const room='task:aaaaaaaaaaaaaaaaaa'
if(process.argv[2]==='--inside'){
 const api=require(path.resolve(process.argv[3],'history.cjs'))
 assert(api.rootDir.startsWith(process.argv[3]+'/'))
 const log=api.ledger(room),old=log.load()
 const t=old.at(-1),mode=process.argv[4]
 const kill=()=>process.kill(process.pid,'SIGKILL')
 const link=fs.linkSync,rename=fs.renameSync
 fs.linkSync=(f,d,...args)=>{
  if(d.endsWith('.event')&&mode==='before')kill()
  const ok=link(f,d,...args)
  if(d.endsWith('.event')&&mode==='after')kill()
  return ok
 }
 fs.renameSync=(f,d,...args)=>{
  if(d.endsWith('.json')&&mode==='projection')kill()
  return rename(f,d,...args)
 }
 t.posts.push({op:'packet',text:'payload.v1',stage:0,i:0,at:200})
 t.ops.packet.state='received'
 log.save(old,'packet')
 if(mode==='end')kill()
 process.exit(44)
}
const {buildSync}=require('esbuild')
const original=process.env.HOME
const root=path.resolve(process.argv[2]||'hud-suite/bridge')
const records=[]
for(const mode of ['before','after','projection','end']){
 const dir=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'journal-check-')))
 try{
  process.env.HOME=dir
  const out=path.join(dir,'history.cjs')
  buildSync({entryPoints:[path.join(root,'history.ts')],outfile:out,bundle:true,platform:'node'})
  const api=require(out)
  assert(api.rootDir.startsWith(dir+'/'))
  const log=api.ledger(room)
  assert.deepEqual(log.load(),[])
  const item={id:'round',at:12,memberState:{},state:'讨论中',people:[{name:'write probe',id:'test'}],ops:{packet:{i:0,stage:0,state:'sent'}},posts:[]}
  log.save([item],'reserved')
  const result=proc.spawnSync(process.execPath,[__filename,'--inside',dir,mode],{timeout:5000,env:{HOME:dir}})
  assert.equal(result.signal,'SIGKILL',String(result.stderr))
  const next=api.ledger(room)
  const rows=next.load(),row=rows.at(-1)
  const missing=api.reconcile(row)
  if(mode==='before'){
    assert.deepEqual(missing,['packet'])
    assert.equal(row.ops.packet.state,'unknown')
    assert.equal(row.posts.length,0)
  }else{
    assert.equal(missing.length,0)
    assert.equal(row.ops.packet.state,'received')
    assert.equal(row.posts.length,1)
    assert.equal(row.posts[0].text,'payload.v1')
    assert.equal(next.lookup({source:row.posts[0].source}).length,1)
  }
  next.save(rows,'recheck')
  const check=api.ledger(room)
  assert.equal(check.verify().events,mode==='before'?2:3)
  assert.equal(check.load().at(-1).posts.length,row.posts.length)
  const projection=JSON.parse(fs.readFileSync(path.join(api.rootDir,room.slice(5)+'.json')))
  assert.equal(projection[0].posts.length,row.posts.length)
  records.push({mode,signal:result.signal,posts:row.posts.length,state:row.ops.packet.state,undelivered:missing.length})
 }finally{process.env.HOME=original; fs.rmSync(dir,{recursive:true,force:true})}
}
console.log(JSON.stringify(records))
