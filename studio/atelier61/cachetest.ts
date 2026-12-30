import fs from 'node:fs'
import assert from 'node:assert/strict'
import path from 'node:path'
const home=fs.mkdtempSync(path.join(process.cwd(),'cachetrial-'))
const file=path.join(home,'app.js')
const {LocalServer}=await import(process.argv[2]+'/bridge/localServer.ts')
const srv:any=new LocalServer({webDir:home})
const read=fs.promises.readFile
let stats=0;const stat=fs.promises.stat;fs.promises.stat=async(...args:any[])=>{stats++;return stat(...args)};let calls=0,refuse=false
fs.promises.readFile=async(...args:any[])=>{calls++;if(refuse)throw Error('fixture');return read(...args)}
async function run(etag=''){
 const resp:any={writeHead(status:number,h:any){this.status=status;this.tag=h.ETag},end(b:any){this.text=b?.toString()}}
 await srv.atelierAsset({headers:{'if-none-match':etag}},resp,file)
 return resp
}
try{
 fs.writeFileSync(file,'A')
 const a=await Promise.all(Array.from({length:24},()=>run()))
 assert(a.every(r=>r.text==='A'));assert.equal(calls,1);assert.equal(stats,1);assert.equal(srv.pendingAssetStats.size,0)
 assert.equal((await run(a[0].tag)).status,304)
 fs.writeFileSync(file,'second')
 assert.equal((await run(a[0].tag)).text,'second')
 fs.writeFileSync(file,'changed');refuse=true
 await assert.rejects(run());refuse=false;assert.equal((await run()).text,'changed')
 console.log('24 concurrent requests / 1 read, 304, invalidation and retry OK')
}finally{fs.promises.stat=stat;fs.promises.readFile=read;fs.unlinkSync(file);fs.rmdirSync(home)}
