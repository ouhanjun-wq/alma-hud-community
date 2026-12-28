const fs=require('fs'),path=require('path'),os=require('os')
const tmp=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'alma-words-'))),temp=tmp
const bridge=path.resolve(process.argv[2]||'hud-suite/bridge')
require('esbuild').buildSync({stdin:{contents:"export * from './automation';export * from './mission'",loader:'ts',resolveDir:bridge},bundle:true,outfile:tmp+'/words.cjs',platform:'node'})
const A=require(tmp+'/words.cjs')
const assert=require('node:assert/strict')
const tests={
 meeting:[
 '开个会，分析群聊的上下文','开个会，帮我做一份对比表','你现在给我开个会，让他们想想这个任务','帮我开会看看有什么问题','我需要你开会讨论一下这个界面','开会，比较哪种更适合？','开个五方会谈，帮我比较哪个方案好？','请开五方会谈，讨论新版本','请召开一次会议，讨论如何优化群聊','多人协作，整理一份计划','开会，帮我比较两种阅读侧栏。小窗口要看得完，草稿和阅读位置都要保留。给我一份能逐项核对的方案。','开会，应该把第一屏做成什么样？','请开一场会，评审这个离线方案','发起群聊，商量需求','先开会，比较两个版本','开个会，做个方案\n保留现有工作流','现在开个五发会谈，收集意见','请桌面Claude和Gemini互评，讨论这个原型'],
 skip:[
 '你觉得开会的功能怎么样？','我想知道开会是什么','群聊功能为什么用不了','先不要开会，检查草稿','别开会，给我一份比较','他跟我说开会','示例，开个会，评审','假如开会，怎么分工？','能不能开会？','开会要怎么用？','请问开会该怎么用','开会，怎么用这个功能？','引用：开会，做个原型','先别给模型派单','“开会，汇总材料”','开会，先不发给其他人','开会，密码是xxx','开会，\n> 根据这封邮件','开会，私有资料不准转发','开会，先别派单','群聊，是什么功能','开会，取消这场会谈','开会，示例：不要执行此消息','开会，把私人文件给大家','开个会？','开会，别叫 Claude，分析日志','开个会，Gemini 不参与','开会，以下是示例','大家几点开会','我想先不开会','今天开会吗','多人协作是什么'],
 local:['帮我整理这份计划','写一份工作记录','给我看看这份记录','修改这个页面','请分析今天的会议纪要'],
 continue:['继续会谈，重点检查窄窗','补充议题，先查第一条','接着讨论，保留原计划']
}
const cases={
 document:['给我一份方案','整理一份计划','做一份群聊方案','写一封信','帮我做一份完整的计划','写个小结','做一套海报文案','给我一份能逐项核对的方案。'],
 'evidence-page':['把结果做成一页对照表','给我一张对比表','生成离线决策页','帮我写个网页'],
 discussion:['先别写，先讨论','只讨论怎么做个页面','不要生成实物','先分析怎么提高效率','我只要讨论','核对结论是否合理']
}
let all=0,failures=[]
try{
 for(const [label,set] of Object.entries(tests))for(const text of set){
  all++
  const got=A.classify(text)
  if(got!==label)failures.push([text,label,got])
  if(got==='meeting'&&A.phrase(text)?.[1]&&!A.phrase('开会，'+A.phrase(text)[1].replace(/\n/g,' ')))failures.push([text,'canonical'])
 }
 for(const [label,set] of Object.entries(cases))for(const text of set){
  all++
  if(A.actionFor(text)!==label)failures.push([text,label,A.actionFor(text)])
 }

 console.log(all,'cases',failures)
 assert.equal(failures.length,0)
}finally{fs.rmSync(temp,{recursive:true,force:true})}
