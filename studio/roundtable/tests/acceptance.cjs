// Run from the extracted source root after installing esbuild as a dev dependency.
// node acceptance.cjs ./hud-suite/bridge
'use strict'
const path=require('node:path'),fs=require('node:fs'),os=require('node:os'),assert=require('node:assert/strict')
const base=path.resolve(process.argv[2]||'hud-suite/bridge')
const folder=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'alma-check-')))
const home=process.env.HOME
const {buildSync}=require('esbuild')
try{
  process.env.HOME=folder
  buildSync({stdin:{contents:['history','meetingReview','mission','delivery','offlinePage','actionExecutor','workflow','automation','availability'].map(n=>"export * from './"+n+"'").join(';'),resolveDir:base,loader:'ts'},bundle:true,platform:'node',outfile:path.join(folder,'local.cjs')})
  const a=require(path.join(folder,'local.cjs'))
  assert(a.rootDir.startsWith(folder+'/'))
  const room='task:cccccccccccccccccc'
  const log=a.ledger(room);assert.equal(log.load().length,0)
  fs.mkdirSync(path.join(folder,'AI-Collab/群聊',room.slice(5)),{recursive:true})
  const t={id:'11111111-2222-3333-4444-555555555555',topic:'公开测试',state:'待你决定',people:[{id:'x',name:'甲'},{id:'y',name:'乙'}],coordinator:{name:'整理员',id:'z'},posts:[],plan:{goal:'比较阅读侧栏',roles:['提案','评审'],check:'能查原文'},memberState:{},ops:{}}
  t.posts.push({at:10000,i:0,stage:0,text:'采用卡片。保留未决。'.repeat(210)},{at:10001,i:1,stage:0,text:'宽屏给出对照表。'})
  log.save([t],'first')
  const ids=t.posts.map(p=>p.source)
  const long=t.posts[0].text;let restored='',next=0
  do{const hit=log.lookup({source:ids[0],offset:next,limit:139})[0];restored+=hit.text;next=hit.next}while(next!==null)
  assert.equal(restored,long)
  assert.equal(a.ledger('task:bbbbbbbbbbbbbbbbbb').lookup({source:ids[0]}).length,0)
  t.posts.push({at:10002,i:-1,stage:3,depends:ids,text:'组合两个视图。未决事项需要用户确认。'},{at:10003,i:0,stage:1,text:'private-fixture',privateNote:true})
  log.save([t],'summary')
  const ballot={id:t.id,version:a.ballotVersion(t),confirm:true,index:0}
  a.vote(t,ballot)
  assert.equal(a.accepted(t),'summary')
  assert.throws(()=>a.vote(t,ballot))
  assert(!a.handoff([t],'复核').text.includes('private-fixture'))
  let item=a.deliver(room,t)
  t.delivery=item
  const data=JSON.parse(a.artifact(room,t,'record').source)
  assert.equal(data.decision.selection,null)
  assert(!data.posts.some(p=>p.text==='private-fixture'))
  assert(a.verifyOffline(a.artifact(room,t,'page').source))
  const dir=a.deliverDir(room,t)
  const f=path.join(dir,item.items.report.file)
  fs.appendFileSync(f,'\nmanual-edit')
  assert.throws(()=>a.artifact(room,t,'report'))
  const recovered=a.deliver(room,t)
  assert.notEqual(recovered.items.report.file,item.items.report.file)
  assert.equal(recovered.items.page.file,item.items.page.file)
  assert(fs.readFileSync(f,'utf8').endsWith('manual-edit'))
  assert(a.invalidate(t,ids[0],'测试撤回'))
  assert(t.stale&&t.posts[2].outdated&&!t.posts[1].outdated)
  assert(!a.handoff([t],'核对').text.includes('采用卡片'))
  const old={ops:{one:{i:0,state:'sent',stage:0}},memberState:{},posts:[]}
  assert.deepEqual(a.reconcile(old),['one'])
  assert.equal(old.ops.one.state,'unknown')
  assert(a.checkWork('材料'.repeat(70)+' [000000000000000000]',ids).errors.length)
  assert.equal(a.checkWork('材料'.repeat(70)+' ['+ids[1]+']',ids).errors.length,0)
  assert.equal(a.classify('开会，讨论一下阅读侧栏'),'meeting')
  assert.equal(a.classify('帮我生成一页设计稿'),'local')
  assert.equal(a.classify('不要开会，只整理提纲'),'skip')
  assert.equal(a.classify('引用：开会，讨论登录页'),'skip')
  assert.equal(a.usableLimits({primary:{usedPercent:0}}),false)
  assert.equal(log.verify().events,2)
  console.log('PASS · room isolation, original lookup, decision, edited files, withdrawal, unknown receipt, triggers')
}finally{process.env.HOME=home;fs.rmSync(folder,{recursive:true,force:true})}
