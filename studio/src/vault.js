// User-controlled local records. Stored data is text, not executable markup.
const storageV='alma-studio:user:2',optV='alma-studio:save:2'
let enabledV=false,warningV=false,lockV=false
function recordV(t){
 return {title:t.title,sections:t.sections.map(a=>a.map(String)),draft:t.draft,created:t.stamp,quote:t.quote,messages:t.sent.map(m=>({text:m.text,quote:m.quote})),star:!!t.star,mark:!!t.mark}
}
function exportV(){
 preserve();return JSON.stringify({schema:2,rooms:rooms.filter(t=>t.id>14).map(recordV)},null,2)
}
function saveV(){
 if(!enabledV||lockV)return
 try{localStorage.setItem(storageV,exportV());warningV=false}
 catch{if(!warningV)showToast('本地存储不可用，请导出文字备份');warningV=true}
}
function strV(v){return typeof v==='string'?v.slice(0,200000):''}
function addV(r){
 const rows=Array.isArray(r.sections)?r.sections.filter(x=>Array.isArray(x)).slice(0,500).map(x=>x.slice(0,60).map(strV)):[]
 let t=thread(++serial,strV(r.title).slice(0,100)||'未命名笔记','',rows)
 Object.assign(t,{stamp:Number.isFinite(r.created)&&r.created>0&&r.created<8640000000000000?r.created:null,person:1,tag:'阅读',draft:strV(r.draft),quote:strV(r.quote),star:r.star===true,mark:r.mark===true?1:0})
 t.date=t.stamp?new Date(t.stamp).toLocaleDateString('zh-CN',{month:'numeric',day:'numeric'}):'日期未知'
 t.sent=(Array.isArray(r.messages)?r.messages:[]).filter(m=>m&&typeof m==='object').slice(-1000).map(m=>({text:strV(m.text),quote:strV(m.quote),files:[]}))
 t.sel=[t.draft.length,t.draft.length];rooms.unshift(t);return t
}
function importV(text){
 let obj=JSON.parse(text)
 if(obj?.schema!==2||!Array.isArray(obj.rooms)||obj.rooms.length>500||!obj.rooms.every(r=>r&&typeof r.title==='string'))throw Error('格式不正确')
 let t;for(const r of obj.rooms.slice().reverse())t=addV(r);return t
}
function restoreVault(){
 try{enabledV=localStorage.getItem(optV)==='yes';if(enabledV&&localStorage.getItem(storageV))current=importV(localStorage.getItem(storageV))||current}
 catch{lockV=true;enabledV=false;showToast('备份未能读取，已暂停写入')}
}
function vaultDialog(){
 modal('文件与备份','<p class=fine>导入 Markdown 或纯文本，按标题拆成章节，或从本应用的 JSON 备份恢复。全部留在这台设备。</p><div class="row">'+b('导入文件','importV','primary')+b('导出我的笔记','exportV')+'</div><div class=row>个人会话 '+rooms.filter(r=>r.id>14).length+' 条'+b(enabledV?'关闭本机保存':'开启本机保存','toggleV','push')+'</div><p class=fine>仅保存自己新建或导入的会话文字、草稿和标记。样例、附件、群聊笔记、暂存区和分支试稿不写入备份。导入会新增副本。开启保存时使用当前浏览器的本地存储；换设备或换版本前请导出 JSON。</p><p class=fine>这是独立本地工作簿。模型、费用及派单页面是样例，点击发送只新增本机记录。</p>'+b('新建个人会话','writeV','primary'),'vault')
}
function vaultAction(cmd){
 if(cmd==='vault'){vaultDialog();return true}
 if(cmd==='writeV'){dismiss();doAct('create');return true}
 if(cmd==='importV'){dismiss();$('localFilesV').click();return true}
 if(cmd==='toggleV'){try{if(lockV)throw Error();enabledV=!enabledV;localStorage.setItem(optV,enabledV?'yes':'no');if(enabledV)saveV();vaultDialog()}catch{enabledV=false;showToast('当前环境不能保存，请使用导出')}return true}
 if(cmd==='exportV'){const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([exportV()],{type:'application/json'}));link.download='Alma-Studio-'+new Date().toISOString().slice(0,10)+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000);dismiss();return true}
 return false
}
function initVault(){
 document.body.insertAdjacentHTML('beforeend','<input type=file hidden id=localFilesV accept=".md,.markdown,.txt,.json" multiple>')
 $('localFilesV').onchange=async e=>{
  let list=Array.from(e.target.files);e.target.value='';let last,failed=0
  for(let file of list.slice(0,30)){
   try{
    if(file.size>4000000)throw Error()
    const txt=await file.text()
    if(file.name.toLowerCase().endsWith('.json')){last=importV(txt)||last;continue}
    const title=file.name.replace(/\.(md|txt|markdown)$/i,'')
    let sections=[],bucket=null
    for(let l of txt.split(/\r?\n/)){
     let m=l.match(/^#{1,4}\s+(.+)/)
     if(m){bucket=[m[1].slice(0,120),''];sections.push(bucket)}
     else if(l.trim()){if(!bucket){bucket=[title,''];sections.push(bucket)}bucket[1]+=l+'\n'}
    }
    last=addV({title,sections,created:file.lastModified||null})
   }catch{failed++}
  }
  if(last){onlyPending=false;$('find').value='';route(last);saveV()}
  showToast(failed?failed+' 个文件未导入，请检查 JSON 格式和大小':last?'已导入本机，原文件未修改':'没有可导入的笔记')
 }
 let t
 function saveSoon(){clearTimeout(t);if(enabledV)t=setTimeout(saveV,320)}
 document.addEventListener('input',saveSoon);document.addEventListener('click',saveSoon)
 addEventListener('pagehide',saveV)
}
