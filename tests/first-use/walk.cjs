const fs=require('fs'),assert=require('assert').strict,win=process.platform==='win32'
const {chromium}=win?require(process.cwd()+'/alma-server/lib/node_modules/playwright-core'):require('playwright')
;(async()=>{
const browser=await chromium.launch(win?{channel:'msedge'}:{}),stage=process.argv[2],name='湖畔 · 上线检查'
const p=await browser.newPage({viewport:{width:1280,height:820},locale:'zh-CN'});p.setDefaultTimeout(6500)
let errors=[]
p.on('pageerror',e=>errors.push(e.message.slice(0,100)))
const shot=async k=>p.screenshot({path:process.env.SHOTS+'/'+stage+'-'+k+'.jpg',quality:74})
try {
await p.goto(process.env.HUD_TEST_URL,{waitUntil:'domcontentloaded'})
const f=p.frameLocator('#hudchatFrame')
await f.locator('body').waitFor()
await p.waitForTimeout(1200);await shot('home')
if(!await f.locator('#threads').isVisible())await f.locator('.frSpine button:visible,#collapse:visible').first().click()
await f.locator('#teams').click()
await p.waitForTimeout(600);await shot('groups')
console.log('controls',await f.locator('button:visible').evaluateAll(xs=>xs.slice(0,24).map(b=>b.title||b.innerText)))
if(stage==='first'){
 await f.getByText('新建群聊',{exact:true}).click()
 await f.getByPlaceholder('群聊名称').fill(name)
 await f.getByRole('button',{name:'创建',exact:true}).click()
}
await f.locator('#threads .room').filter({hasText:name}).first().click()
await p.waitForTimeout(600);await shot('opened')
await f.locator('.foldKey').click()
await f.locator('.folioRail button[aria-label="更多工具"]').click()
await f.locator('.folioExtra button[aria-label="一起讨论"]').click()
await f.locator('#round[open]').waitFor()
await p.waitForTimeout(700);await shot('meeting')
console.log('meeting', (await f.locator('#round').innerText()).slice(0,370))
console.log('buttons',await f.locator('#round button:visible').allTextContents())
const topic=f.locator('#groupTopic')
await topic.waitFor()
if(stage==='first'){
 await topic.fill('为访客检查离线工作台的首次下载，准备验收清单，保留原版')
 await f.getByRole('button',{name:'开始检查'}).click()
 await f.getByText(/交付检查 · 规则 · 首稿已回/).waitFor()
 await shot('checks')
 if(process.env.AI_TEST==='yes'){
 await f.getByLabel('派单方式').selectOption('ollama')
 await topic.fill('Review this plan for first time users: ship the app without an install guide. Give one risk and a concrete check in one short English sentence.')
 await f.locator('#round input[type=checkbox]').last().check()
 await f.getByRole('button',{name:'确认派单'}).click()
 await f.locator('#round .agent').filter({hasText:'互评已回'}).nth(1).waitFor({timeout:155000})
 await shot('reviews')
 }
}
await f.getByText(/交付检查 · 规则 · 首稿已回/).waitFor({state:'attached'})
console.log('RECEIPTS',await f.locator('#round .agent').allTextContents())
if(process.env.AI_TEST==='yes')assert.equal(await f.locator('#round .agent').filter({hasText:'互评已回'}).count(),2)
await p.setViewportSize({width:390,height:770})
await shot('narrow')
console.log('errors',errors)
} catch(e){await shot('problem');console.log((await p.frameLocator('#hudchatFrame').locator('#round').innerText({timeout:1500}).catch(()=>'' )).slice(0,490));console.log(String(e).replace(/token=[^&\s]+/g,'redacted').slice(0,450));process.exitCode=1}
finally{await browser.close()}
})()
