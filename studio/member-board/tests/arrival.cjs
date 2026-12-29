// Reproduce a deterministic four-packet timing question on an isolated local
// copy of the actual conversation UI. No model outputs or network traffic.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks')
const {chromium}=require('playwright')
const raw=fs.readFileSync(process.argv[2]||'hud-suite/web/hudchat-shim.js','utf8')
const snippet=raw.slice(raw.lastIndexOf(';(()=>{',raw.indexOf('#round-open{')))
const delay=process.env.QUICK?0.13:1
const view={id:'mechanics',people:['A','B','C','D'].map(name=>({name})),coordinator:{name:'读取状态'},posts:[],state:'讨论中',memberState:{},topic:'计时实验 · 读取独立事件',stage:0,continuityVersion:2}
const rows=[['A02',740],['B02',520],['C01',810],['D03',930]]
view.plan={goal:view.topic,units:rows.map(([key],i)=>({code:'Q'+(i+1),scope:'输入 '+key,question:'超过 500 ms 的是哪一条记录？',deliver:'延时数据'}))}
const result={scale:delay,packets:[],seen:[],errors:[]}
const until=ms=>new Promise(r=>setTimeout(r,Math.max(0,ms)))
;(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--disable-background-networking','--disable-sync','--disable-extensions']})
try{
const page=await browser.newPage({viewport:{width:390,height:800},offline:true,locale:'zh-CN'})
page.on('pageerror',e=>result.errors.push(e.message))
await page.exposeFunction('local',async data=>{assert.equal(data.op,'read');return {current:view,items:[view]}})
await page.setContent('<!doctype html><html lang=zh-CN><meta charset=utf-8><style>body{background:#ede9df;font-family:system-ui}button, input,select{font:inherit}</style><body></body></html>')
await page.evaluate(()=>{
 window.current={id:'task:local-demo',group:true,title:'计时实验'}
 window.__HUDCHAT_SHIM__={token:'local'}
 window.fetch=async(url,init)=>{if(url!=='/api/roundtable')throw Error('offline');return {ok:true,json:()=>window.local(JSON.parse(init.body))}}
})
await page.addScriptTag({content:snippet})
await page.evaluate(()=>openRound(current))
await page.locator('#round .odMember').first().waitFor()
const now=performance.now(), elapsed=()=>Number(((performance.now()-now)/1000).toFixed(3))
const time=async secs=>until(secs*1000*delay-(performance.now()-now))
const take=async()=>page.evaluate(()=>[...document.querySelectorAll('#round .early summary .excerpt')].filter(e=>e.getBoundingClientRect().top<innerHeight&&e.getBoundingClientRect().bottom>0).map(e=>e.textContent.slice(-18)))
const receive=async(secs,i)=>{
 await time(secs)
 const [key,ms]=rows[i]
 if(view.posts.some(p=>p.i===i)){result.duplicate='ignored';return}
 result.packets.push({at:elapsed(),key})
 view.memberState[i]='已回稿'
 view.posts.push({at:Date.now(),stage:0,i,source:'1234567890abcd000'+i,text:'实测超过 500 ms 的记录是 '+key+'，用时 '+ms+' ms。\n'+('保留原始读数。'.repeat(200))})
 const pin=page.locator('#round .early .excerpt').filter({hasText:key})
 await pin.waitFor({timeout:9000})
 await page.evaluate(()=>new Promise(a=>requestAnimationFrame(()=>requestAnimationFrame(a))))
 result.seen.push({key,at:elapsed()})
}
await receive(12,0)
const first=page.locator('#round .early details').first()
await first.locator('summary').click()
await first.locator('.text').evaluate(el=>{el.scrollTop=40;el.focus()})
await receive(36,1)
result.scroll=await first.locator('.text').evaluate(e=>[document.activeElement===e,e.scrollTop])
assert.deepEqual(result.scroll,[true,40])
await first.locator('summary').click()
await receive(38,1)
await time(45)
result.deadline={wall:elapsed(),seen:await take(),headline:await page.locator('#round .early .stamp').first().textContent()}
if(process.env.SHOTS)await page.screenshot({path:path.join(process.env.SHOTS,'at45.png')})
await receive(95,2)
await receive(150,3)
result.final=await page.locator('#round .early .stamp').first().textContent()
assert.deepEqual(result.errors,[])
assert.equal(result.deadline.seen.length,2)
assert.equal(result.final,'首稿 4 / 4')
assert.equal(result.deadline.headline,'首稿 2 / 4')
assert.equal(result.seen.length,4)
assert.equal(await page.locator('#round .answer').count(),0)
}finally{await browser.close();console.log(JSON.stringify(result))}
})().catch(e=>{console.error(e);process.exitCode=1})
