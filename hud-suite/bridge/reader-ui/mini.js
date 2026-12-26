'use strict'
const changes=new Set()
let pinned='',concealed=false,refreshTarget='',draftMark='',pendingNew=false
function beginMini(id,hide,themeChoice){
  pinned=id;setTone(themeChoice);cover(hide)
}
function setTone(t){theme(t===0?matchMedia('(prefers-color-scheme:dark)').matches:t===2)}
function changedThread(row){
  pinned=row.id;pendingNew=false;refreshTarget='';changes.delete(row.id)
  all('.row').filter(x=>x.dataset.id===pinned).forEach(x=>x.classList.remove('changed'))
  $('#bottom').classList.remove('ping')
  call('pin',row.id)
}
function cover(on){
  concealed=on
  document.body.classList.toggle('locked',on)
  $('#restore').hidden=!on
  if(on){$('#threads').replaceChildren();$('#body').replaceChildren();$('#heading').replaceChildren();$('#models').replaceChildren();$('#meter').replaceChildren();data=null;docs=[];rows=[];team=[];origin=null;hits=[];current=null}
  else call('load','list')
}
function showLatest(force=false){
  const sc=$('#scroll'),box=$('#body')
  const items=all('.msg')
  if(!items.length){sc.scrollTop=sc.scrollHeight;return}
  const last=items.at(-1)
  const lastQuestion=items.filter(el=>el.message.role==='user').at(-1)
  const dist=e=>e.getBoundingClientRect().top-sc.getBoundingClientRect().top+sc.scrollTop
  const lastTop=dist(last)
  let y=lastTop-6
  if(lastQuestion&&last!==lastQuestion&&lastTop>dist(lastQuestion)&&lastTop-dist(lastQuestion)<sc.clientHeight*.57)
    y=dist(lastQuestion)-6
  else if(lastQuestion===last) y=sc.scrollHeight
  else if(last.offsetHeight+28<sc.clientHeight)y=Math.min(y,sc.scrollHeight-sc.clientHeight)
  sc.scrollTop=Math.max(0,y)
  pendingNew=false;$('#bottom').classList.remove('ping')
}
function quickUpdate(newRows){
  if(concealed||!Array.isArray(newRows.rows))return
  if(!current){receive('list',newRows,false);return}
  if(!data)return
  const old=$('#threads').scrollTop
  const r=newRows.rows.find(x=>x.id===current.id)
  const delta=!!r&&(r.ts!==current.ts||r.title!==current.title||r.total!==current.total)
  const prior=new Map(rows.map(x=>[x.id,x.ts]))
  for(let row of newRows.rows)if(!row.archived&&row.id!==current.id&&(!prior.has(row.id)||row.ts>prior.get(row.id)))changes.add(row.id)
  rows=newRows.rows
  if(r)current=r
  list();$('#threads').scrollTop=old
  if(delta||Date.now()-Number(draftMark)>70000){
    refreshTarget=current.id;draftMark=String(Date.now());call('update',current.id)
  }
}
function softReply(id,packet){
  if(concealed||id!==current?.id||id!==refreshTarget||packet.error||!data)return
  const fingerprint=d=>[d.messages.length,d.messages.at(-1)?.ts,d.messages.at(-1)?.body.length,d.calls,d.related?.length].join(':')
  if(fingerprint(packet)===fingerprint(data))return
  if(!$('#searchbar').hidden||String(getSelection()).trim()){
   draftMark='';pendingNew=true;$('#bottom').hidden=false;$('#bottom').classList.add('ping');return
  }
  const sc=$('#scroll'),y=sc.scrollTop
  const stick=mode!=='files'&&(sc.scrollHeight-y-sc.clientHeight<=12)
  preferred=mode;positions[mode]=y
  const prev=data.messages.filter(m=>!m.dispatch&&!m.progress).at(-1)
  receive(id,packet,false)
  const last=data.messages.filter(m=>!m.dispatch&&!m.progress).at(-1)
  if(stick&&prev?.ts===last?.ts){sc.scrollTop=sc.scrollHeight;updateBottom()}
  if(prev?.ts!==last?.ts){
    if(stick)showLatest()
    else {pendingNew=true;$('#bottom').classList.add('ping');$('#bottom').hidden=false}
  }
}
$('#full').onclick=()=>{
 if(!current)return
 const el=all('.msg').find(e=>e.getBoundingClientRect().bottom>$('#scroll').getBoundingClientRect().top+20&&e.message.role!=='user')
 call('full',current.id+'/'+(el?.message.ts||0))
}
$('#hideChat').onclick=()=>call('privacy')
$('#restore').onclick=()=>call('privacy')
$('#theme').onclick=()=>call('tone')
$('#refresh').onclick=()=>{
  if(!current)return call('load','list')
  getSelection()?.removeAllRanges();draftMark='';call('index')
}
const initialList=list
list=function(){
 initialList()
 for(let e of all('.row'))if(changes.has(e.dataset.id)){e.classList.add('changed');e.title+=' · 有更新'}
 for(let item of all('.row .sub'))item.textContent=item.textContent.replace(/^(Gemini |Claude )/,'')
}
const oldBottom=updateBottom
updateBottom=function(){
 oldBottom()
 if(pendingNew)$('#bottom').hidden=false
}
$('#filter').oninput=$('#vendor').onchange=$('#scope').onchange=list
function setReadSize(px){document.documentElement.style.setProperty('--reading',px+'px')}
$('#collapse').addEventListener('click',()=>call('sidebar',String(document.body.classList.contains('noside'))))

$('#bottom').onclick=()=>{
 if(pendingNew){getSelection()?.removeAllRanges();if(!$('#searchbar').hidden)$('#cancel').click();draftMark='';call('index')}
 showLatest(true);updateBottom()
}
$('#scroll').addEventListener('scroll',()=>{
 const s=$('#scroll')
 if(s.scrollHeight-s.scrollTop-s.clientHeight<4&&pendingNew&&!String(getSelection()).trim()&&$('#searchbar').hidden){
  pendingNew=false;$('#bottom').classList.remove('ping');oldBottom()
 }
})
