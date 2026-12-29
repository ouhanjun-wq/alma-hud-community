import fs from 'node:fs'
import path from 'node:path'
export function library(dir,home) {
 let entries
 const match=(t,q)=>q.split(/\s+/u).filter(k=>t.toLowerCase().includes(k)).length
 return {description:'按需查社区技能目录、读一项或检索主动共享的记忆。隐身和盲审禁用。',parameters:{type:'object',properties:{mode:{type:'string',enum:['skills','read','memory']},query:{type:'string',minLength:2,maxLength:96}},required:['mode','query']},
 execute:async ({mode,query})=>{
 const q=String(query??'').trim().toLowerCase()
 if(q.length<2||q.length>96)return []
 if(mode==='memory'){
 const file=path.join(home,'.alma-hud','shared.json')
 if(!home||!fs.existsSync(file))return []
 try{
 const st=fs.lstatSync(file)
 if(!st.isFile()||st.size>524288||fs.lstatSync(path.dirname(file)).isSymbolicLink())return []
 return JSON.parse(fs.readFileSync(file,'utf8')).filter(r=>r?.visibility==='shared'&&!r.private&&!r.isolated&&!r.incognito&&typeof r.text==='string'&&!/密码|私密|密钥|隐身|token\s*[:=]|secret|password|api.?key|sk-|bearer\s|ghp_|-----BEGIN|\/Users\/|@/i.test(r.text)&&match(r.text,q)).slice(0,4).map(r=>r.text.slice(0,160))
 }catch{return []}
 }
 entries??=JSON.parse(fs.readFileSync(path.join(dir,'catalog.json'),'utf8'))
 if(mode==='read')return entries.find(x=>x.id.toLowerCase()===q)??null
 return entries.map(({id,title,kind,guide})=>({id,title,kind,score:match(id+' '+title,q)*10+match(guide,q)})).filter(x=>x.score).sort((a,b)=>b.score-a.score).slice(0,4)
 }}
}
