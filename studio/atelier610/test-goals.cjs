const fs=require('node:fs'),assert=require('node:assert/strict'),os=require('node:os'),path=require('node:path')
const {taskGoal}=require('./task-goals.ts')
const home=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'goal-preview-')))
try{
 const dir=path.join(home,'AI-Collab','目标工作簿')
 fs.mkdirSync(dir,{recursive:true})
 const thread={id:'roomtest',isIncognito:false}
 const event={threadId:thread.id,source:'native-composer',replay:false,text:'整理资料，然后核对索引',messageId:'1'}
 for(const change of [{replay:true},{source:'plugin'},{threadId:'other'},{text:'能否检查索引？'},{text:'整理私人资料'},{text:'更新密码'}])assert(!taskGoal(thread,{...event,...change},home))
 for(const change of [{isIncognito:true},{parentThreadId:'another'},{metadata:{noStore:true}}])assert(!taskGoal({...thread,...change},event,home))
 assert.equal(fs.readdirSync(dir).length,0)
 const file=path.join(dir,'alma-roomtest.json')
 fs.writeFileSync(file,'{}')
 assert.equal(taskGoal(thread,event,home,100).units.length,2)
 assert(!taskGoal(thread,event,home,101))
 assert.equal(taskGoal(thread,{...event,messageId:'2',text:'改为修复搜索'},home,102).units.length,1)
 assert.equal(fs.readFileSync(file,'utf8'),'{}')
 console.log('Task preview checks passed')
}finally{fs.rmSync(home,{recursive:true,force:true})}
