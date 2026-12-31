const fs=require('fs'),dir=process.argv[2],src=process.argv[3]
const s=fs.readFileSync(src+'/main.mjs','utf8'),anchor='if(url.pathname==="/api/hud-lessons"){'
if(s.split(anchor).length!==2)throw Error('Wrong host')
const code=require('esbuild').transformSync(fs.readFileSync(__dirname+'/combined.ts','utf8'),{loader:'ts',target:'node22'}).code
const route=fs.readFileSync(__dirname+'/endpoint.ts','utf8').replace('const b:any','const b').replace('await routeDraft','await historyPrefill620')
fs.writeFileSync(dir+'/main.mjs',s.replace(anchor,()=>route+anchor).replace('HUDCHAT_ADAPTER, taskId], 18e3','HUDCHAT_ADAPTER, taskId], 120e3')+'\nconst historyPrefill620=(()=>{\n'+code+'\nreturn routeDraft})()\n')
