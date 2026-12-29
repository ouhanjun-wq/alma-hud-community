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
await p.locator('#liveBoardKey').click()
await p.waitForSelector('#pane-workboard .boardLead')
await shot('direct-board')
console.log('4.1 top entry verified')
await p.locator('#navBack').click()
await p.waitForTimeout(750)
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
await f.getByRole('button',{name:'开会与回稿'}).click()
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
 p.once('dialog',d=>d.accept())
 await f.getByText('用本机模型自动整理目标板',{exact:false}).first().click()
 await p.waitForTimeout(1500)
 await topic.fill('Review this plan for first time users: ship the app without an install guide. Give one risk and a concrete check in one short English sentence.')
 let sends=0,drops=0
 await p.route('**/api/group-checks',r=>{
   const op=r.request().postDataJSON().op
   if(op==='dispatch')sends++
   if(op==='view'&&!drops){drops++;return r.abort()}
   return r.continue()
 })
 await f.locator('#round #shareRound').last().check()
 await f.getByRole('button',{name:'确认派单'}).click()
 await f.locator('.odMember[data-active="1"]').first().waitFor({timeout:4000}).catch(()=>{})
 const summary=await p.evaluate(async()=>{const u=new URL(location.href);u.pathname='/api/workboard';return (await (await fetch(u)).json()).rows.length})
 console.log('Live workboard rows',summary)
 assert(summary>0)
 await shot('active')
 await f.locator('#round .agent').filter({hasText:'互评已回'}).nth(1).waitFor({timeout:255000})
 assert.equal(sends,1);assert.equal(drops,1);console.log('recovered after one interrupted read, dispatched once')
 await shot('reviews')
 await f.locator('.odArchive summary').first().click()
 assert.equal(await f.locator('.odPast div').count(),4)
 await f.locator('.odArchive summary').first().click()
 }
}
await f.getByText(/交付检查 · 规则 · 首稿已回/).waitFor({state:'attached'})
console.log('RECEIPTS',await f.locator('#round .agent').allTextContents())
if(process.env.AI_TEST==='yes')assert.equal(await f.locator('#round .agent').filter({hasText:'互评已回'}).count(),2)
await p.setViewportSize({width:390,height:770})
await shot('narrow')
await p.setViewportSize({width:1240,height:800})
await f.getByText('军团与 Herdr 蜂群',{exact:true}).click()
await p.waitForTimeout(1100);await shot('teams')
console.log('squads',await f.locator('#round details select option').allTextContents())
await f.getByRole('button',{name:'本群目标板'}).click()
await p.waitForTimeout(1000);await shot('goals')
console.log('goals',(await p.locator('#pane-goals').innerText()).slice(0,280))
assert((await p.locator('#pane-goals').innerText()).includes('访客'))
if(process.env.AI_TEST==='yes'){
 await p.getByText(/AI · |模型未就绪/).first().waitFor({timeout:85000})
 console.log('planner', (await p.locator('#pane-goals').innerText()).match(/(AI · [^\n]+|模型未就绪[^\n]*)/)?.[0])
}
await p.getByRole('button',{name:'新增子目标'}).first().click()
await p.locator('#pane-goals textarea').first().fill('核对 Windows 发布包')
if(process.env.AI_TEST==='yes'&&stage==='first'){
 p.on('response',async r=>{if(r.url().includes('/api/natural-plan')&&r.request().postDataJSON()?.op==='fill')console.log('fill result',r.status(),Object.keys(await r.json()))})
 p.once('dialog',d=>d.accept())
 await p.locator('#pane-goals').getByRole('button',{name:'AI 填写'}).first().click()
 await p.waitForFunction(()=>document.querySelector('#pane-goals textarea').value!=='核对 Windows 发布包'||document.querySelector('#pane-goals textarea + button').textContent.includes('保留原文'),null,{timeout:81000})
 console.log('AI fill ready')
}
await shot('edit');console.log('errors',errors)
} catch(e){await shot('problem');console.log((await p.frameLocator('#hudchatFrame').locator('#round').innerText({timeout:1500}).catch(()=>'' )).slice(0,490));console.log(String(e).replace(/token=[^&\s]+/g,'redacted').slice(0,450));process.exitCode=1}
finally{await browser.close()}
})()
