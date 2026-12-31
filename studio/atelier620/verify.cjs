const fs=require("fs"),assert=require("assert/strict"),esbuild=require("esbuild"),path=require('path'),crypto=require('crypto')
const temp=fs.mkdtempSync(require('os').tmpdir()+'/recall-')
const config=path.join(temp,'.config/alma')
fs.mkdirSync(config,{recursive:true})
let remote=0, original='展览排期\n'+'按场次核对展项、地点与人员。'.repeat(100)+'原文结尾。'
const fake=async(url,o)=>{
 if(url.endsWith('tool-model'))return Response.json({model:'deepseek:deepseek-flash',isAutoDetected:false})
 if(url.endsWith('providers'))return Response.json([{enabled:true,id:'deepseek',type:'deepseek',baseURL:'https://api.deepseek.com'}])
 remote++
 const m=JSON.parse(o.body).messages[0].content
 assert(m.includes('原文结尾。')&&m.includes(JSON.stringify(original))&&!m.includes('无关聊天'))
 return Response.json({model:'deepseek-flash',choices:[{message:{content:'请按展览阶段核对展项清单，逐场确认时间和场地安排。'}}]})
}
function make(hits){
 const code=fs.readFileSync('combined.ts','utf8')+'\nhistoryLookup=async()=>('+JSON.stringify({hits,neural:true})+');'
 return new Function('fs','path','HOME','crypto','fetch','redactText',esbuild.transformSync(code,{loader:'ts'}).code+';return routeDraft')(fs,path,temp,crypto,fake,x=>x)
}
;(async()=>{
 const b={title:'展览时间安排',field:'任务正文',seed:'无关聊天'}
 const hit={kind:'群聊',body:original,role:'peer',strong:false,score:.7}
 const run=make([hit])
 await run(b);assert.equal(remote,0)
 fs.writeFileSync(config+'/history-prefill.json',JSON.stringify({model:'deepseek:deepseek-flash',automatic:true,fullMatchedMessages:true}))
 const local=await make([{...hit,quote:'先核对最近展览计划，依时间列出全部展项。',strong:true}])(b)
 assert(local.value.includes('历史参考'));assert.equal(remote,0)
 await run({...b,localOnly:true});await run({...b,private:true});assert.equal(remote,0)
 const model=await run(b);assert.equal(remote,1);assert(model.source.includes('相关原文'))
 console.log('local first, default offline, private exclusion, unabridged matched body passed')
})()
