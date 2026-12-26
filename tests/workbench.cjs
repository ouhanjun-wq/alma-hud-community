const fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const {chromium}=require(process.env.PLAYWRIGHT||'playwright')
const {hudURL,almaURL}=JSON.parse(fs.readFileSync(process.argv[2]));const origin=new URL(hudURL).origin
;(async()=>{
const b=await chromium.launch({headless:true,...process.env.CHROME_HEADLESS_SHELL?{executablePath:process.env.CHROME_HEADLESS_SHELL}:{}})
try{
const p=await b.newPage({viewport:{width:1240,height:850}})
p.setDefaultTimeout(9000)
const errors=[],audit=[]
p.on('pageerror',e=>{errors.push(e.name);console.log('JS failure',e.name,e.message.split('?')[0].slice(0,80))})
await p.context().route('**/*',r=>{const q=r.request(),u=new URL(q.url());if(u.origin!==origin)return r.abort();if(q.method()==='POST'&&u.pathname!=='/api/hudchat')return r.abort();return r.continue()})
p.on('response',res=>{let u=new URL(res.url());if(res.status()>=400)console.log('HTTP',res.status(),u.pathname);if(u.pathname==='/api/hudchat')audit.push(res.status())})
await p.goto(hudURL,{waitUntil:'domcontentloaded'})
const f=p.frameLocator('#hudchatFrame');const visible=async el=>el.first().waitFor({state:'visible'})
const click=async(name)=>f.getByRole('button',{name,exact:true}).first().click()
await visible(f.locator('#body').getByText('演示群聊',{exact:false}));console.log('First run: demo visible')
if(!await f.getByRole('button',{name:'新建群聊'}).isVisible())await f.locator('#collapse').click()
await click('新建群聊')
await f.locator('.note-editor input').fill('Group A')
await click('创建')
await visible(f.locator('#heading b').getByText('Group A'))
await click('写消息')
await f.locator('.note-editor textarea').fill('First local post')
await click('保存消息')
await visible(f.locator('#body').getByText('First local post'))
console.log('Created and read back a local message')
await p.reload({waitUntil:'domcontentloaded'})
await visible(f.locator('#body').getByText('First local post'));console.log('Reload persisted')
for(const v of ['flow','tree','stats','legion','goals','hudchat']){
 await p.locator('#mainSeg [data-view="'+v+'"]').click()
 await visible(p.locator('#pane-'+v))
 await p.waitForTimeout(350)
 assert.equal(await p.locator('body').getAttribute('data-view'),v)
 console.log('Panel OK:',v)
}
assert.equal(errors.length,0);assert(audit.length&&audit.every(v=>v===200));console.log('HUD HTTP calls',audit.length,'OK')
}finally{await b.close()}
})().catch(e=>{console.error(e.name,e.message.split('?')[0].slice(0,390));process.exitCode=1})
