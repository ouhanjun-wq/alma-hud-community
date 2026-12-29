import { library } from './library.mjs'
import { createInterface } from 'node:readline'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'
const lib=library(fileURLToPath(new URL('.',import.meta.url)),homedir())
for await(const line of createInterface({input:process.stdin})){
 let req
 try {
  req=JSON.parse(line)
  if(req.id==null)continue
  const {method,params}=req
  let result
  if(method==='initialize')result={protocolVersion:['2025-06-18','2025-03-26','2024-11-05'].includes(params?.protocolVersion)?params.protocolVersion:'2025-06-18',serverInfo:{name:'alma-hud-fieldkit',version:'5.0.0'},capabilities:{tools:{}}}
  else if(method==='ping')result={}
  else if(method==='tools/list')result={tools:[{name:'hud_library',description:lib.description,inputSchema:lib.parameters,annotations:{readOnlyHint:true,openWorldHint:false}}]}
  else if(method==='tools/call'&&params?.name==='hud_library'&&['skills','read','memory'].includes(params.arguments?.mode)&&typeof params.arguments.query==='string'){
   const data=await lib.execute(params.arguments)
   result={content:[{type:'text',text:JSON.stringify(data)}]}
  } else throw Error()
  console.log(JSON.stringify({jsonrpc:'2.0',id:req.id,result}))
 }catch{console.log(JSON.stringify({jsonrpc:'2.0',id:req?.id??null,error:{code:-32602,message:'Unsupported request'}}))}
}
