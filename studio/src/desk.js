const images=%%ICONS%%,refs=%%REFS%%,workDoc=%%HUD%%
const $=id=>document.getElementById(id),html=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const lines={tray:'M3 7h18v14H3zM2 3h20v4H2zM9 12h6',compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 8l-2 6-6 2 2-6z',split:'M6 3v14m0-8Q6 6 11 6h6m-3-3 3 3-3 3M6 17a2 2 0 1 0 .1 0',side:'M3 4h18v16H3z M9 4v16',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6',sliders:'M3 6h9m4 0h5M3 12h4m4 0h10M3 18h11m4 0h3M12 4h4v4h-4zM7 10h4v4H7zM14 16h4v4h-4z',back:'M20 12H4m7-7-7 7 7 7',arrow:'M6 18 18 6M7 6h11v11',plus:'M12 4v16M4 12h16',up:'M12 20V4M5 11l7-7 7 7',outline:'M4 5h1m4 0h11M4 12h1m4 0h11M4 19h1m4 0h11',focus:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',book:'M12 6Q6 3 2 5v14q5-2 10 1 5-3 10-1V5q-4-2-10 1v14',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',dots:'M5 12h.1M12 12h.1M19 12h.1',file:'M5 3h9l5 5v13H5zM14 3v6h5M8 13h8M8 17h5',pin:'M8 3h8v3l-1 1v5l3 2v1H6v-1l3-2V7L8 6zM12 15v6',x:'M6 6l12 12M18 6 6 18',chat:'M4 4h16v13H9l-5 4z',quote:'M4 6h6v7l-4 5H4l3-5H4zM14 6h6v7l-4 5h-2l3-5h-3z',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 7v5l4 2',check:'M4 12l5 5 11-11',down:'M5 9l7 7 7-7'}
const icon=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(n==='dots'?3:1.65)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+lines[n]+'"/></svg>',img=n=>'<img alt="" src="'+images[n]+'">',b=(s,a,c='',title='')=>'<button type="button" data-act="'+a+'" class="'+c+'" title="'+html(title)+'">'+s+'</button>'
document.querySelectorAll('[data-i]').forEach(e=>{e.innerHTML=icon(e.dataset.i);if(e.title)e.setAttribute('aria-label',e.title)})
$('logo').src=images[0]
const models=['Atlas','Iris','Nori','Sage'],steps=[
[1,'发起评审','把平台提示、方框连线和成员动作分给三路评审。',0],[2,'Iris · 首稿','建议把回稿提示限制在对应的平台环，避免牵动正文。',2180],[4,'DeepSeek · 首稿','希望放慢反馈，让人有时间确认事件来源。',3990],[3,'Nori · 首稿','用出发、接收、受阻三种不同的视觉动作解释状态。',6230],[1,'汇集首稿','三份意见齐备。需要复核时长和阅读锚点。',6790],[4,'DeepSeek · 复核','主张保留长波，先比较短波下的辨认效果。',8350],[2,'Iris · 复核','采用不同波形，建议把同类视觉提示合并。',9660],[3,'Nori · 复核','撤回 600 毫秒，改为 380 毫秒；只有相关成员作出回应。',11420],[1,'汇总 · 等你确认','回稿已齐。还需决定是否默认展开新摘要。',12780]]
const sampleTxt='工作台交互对照　·　示例附件\n\n方案 A　只更新未读计数\n适合写作、代码检查和阅读长回复。\n\n方案 B　展开一行摘要\n适合等待回稿且没有正在编辑的内容。\n\n共同约束\n不跳页，不替用户确认，不修改任务状态。'
let serial=3;function thread(id,title,q,sections){return {id,title,q,sections,draft:'',sel:[0,0],top:0,files:[],sent:[],quote:'',model:0,star:false,mark:0}}
const rooms=[thread(1,'工作台体验评审','三份意见里，哪些值得保留？我想先看看工作台和聊天之间怎么衔接。',[
['先看这条分歧','三位都同意保留当前阅读位置。分歧在于收到新稿后，是否立即展开摘要。','我建议你写东西时只更新未读数。等你主动点开成员，再显示这份回稿回应了哪条意见。'],
['回稿是怎么汇集的','Iris 想减少打断，Nori 希望区分回稿和受阻，DeepSeek 提醒我们别让短提示一闪而过。','看下方的成员记录，可以逐步检查哪一份先到、哪一份改了意见。'],
['从原句回到工作台','保留原来三路并行的方框和时间树。点击下方入口进入原有派发预演，返回后继续读这一段。'],
['怎么验收','先打一行字，不发送。打开附件，切到另一条会话，再切回来。最后检查原段落、草稿选区和附件是否都在。']]),
thread(2,'工作台 · 连线与回放','为什么不把所有框都画出来？',[
['发起','开场只有发起人，避免把计划中的任务误读为已经在执行。'],['派发','线先从主持框出发，到达接收方后，成员框才显示。各自出现的顺序可以不同，所在列保持稳定。'],['汇合','首稿齐备才显示汇集节点。回看时可以暂停，继续后沿原顺序播放。']]),
thread(3,'阅读与附件测试','附件打开以后，怎么回到刚才的字？',[
['临时查看','附件在当前页打开。按 Esc 收起，恢复打开之前的选区。'],['只在本页保存','你添加的文件留在浏览器页面内存里，不会发给模型。刷新或关闭页面会清除。']])]
rooms[0].star=true;rooms[0].mark=1
let ready14=false,pendingStep=null;let current=rooms[0],hud=false,backStack=[],onlyPending=false,timer,focusSource,lastQuote='',chosenStep=8,byTokens=false,previewStyle=null,ime=false,motion=!matchMedia('(prefers-reduced-motion: reduce)').matches,opened=false,undoFn=null
const read=$('reading'),input=$('draft'),dlg=$('sheet'),small=()=>innerWidth<=760
const waitTitle=()=>current.mark?'待确认':'标为待确认'
function preserve(){if(!hud&&!atlasOn){current.top=read.scrollTop;current.draft=input.value;current.sel=[input.selectionStart,input.selectionEnd]}}
function refocus(force=false){if(hud||dlg.open||atlasOn)return;input.setSelectionRange(...current.sel);if(force)input.focus({preventScroll:true})}
function animate(e,d=6){if(moves16()&&!turn16)e.animate([{opacity:.34,transform:'translateY('+d+'px)'},{opacity:1,transform:'none'}],{duration:220,easing:'cubic-bezier(.23,.68,.31,1)'})}
function showToast(s,fn){clearTimeout(timer);undoFn=fn;$('notice').innerHTML=html(s)+(fn?b('撤销','undo'):'');$('notice').hidden=false;timer=setTimeout(()=>{$('notice').hidden=true;undoFn=null},4600)}
function sideList(){navExtras();let query=$('find').value.trim().toLowerCase(),arr=rooms.filter(t=>(!onlyPending||t.mark)&&[t.title,t.q,...t.sections.flat(),...t.sent.map(m=>m.text)].join(' ').toLowerCase().includes(query))
$('channels').innerHTML='<div class=group>个人会话</div>'+b('<span class=dot></span> 待我确认 <span class="push tag">'+rooms.filter(t=>t.mark).length+'</span>','pending','wide '+(onlyPending?'chosen':''))+
[true,false].map(star=>{let list=arr.filter(t=>t.star===star);return list.length?'<div class=group>'+(star?'置顶':'最近')+'</div>'+list.map(t=>b(icon(star?'pin':'chat')+'<b>'+html(t.title)+'</b>'+(t.unread?'<span class=unread>'+t.unread+'</span>':'')+(t.draft||t.files.length?'<span class=tag>草稿</span>':t.mark?'<span class="tag dot"></span>':''),'room:'+t.id,t===current&&!hud?'chosen':'',t.title)).join(''):''}).join('')+(!arr.length?'<p class=fine>没有匹配会话</p>':'')}
function filechip(f,key){return b((f.url&&f.type.startsWith('image/')?'<img src="'+f.url+'" alt="">':icon('file'))+'<span>'+html(f.name)+'<small>'+html(f.label)+'</small></span>','preview:'+key,'filechip')}
const example={name:'回稿提醒对照.md',label:'示例附件 · 点按预览',text:sampleTxt,type:'text/markdown'}
function showPage(){let t=current
$('heading').innerHTML=html(hud?'HUD 工作台':t.title)+'<small>'+(hud?'Studio 2 · 样例任务':t.id>14?'本地笔记':'模拟会话')+'</small>'
$('back').disabled=!hud&&!backStack.length
if(hud)return
$('outline').innerHTML=t.sections.map((section,i)=>b('<span>'+html(section[0])+'</span><i></i>','goto:'+i,'',section[0])).join('')
$('page').innerHTML='<div class=day>今天　·　样例对话</div>'+(t.q?'<div class=mine>'+html(t.q)+'</div>':'')+
(t.sections.length?'<div class="bar author">'+img(0)+'<b>Alma</b><span class=time>示例回复</span>'+b(icon(t.mark?'check':'pin')+waitTitle(),'mark','push','只改变本地标记')+'</div><div class=prose>'+t.sections.map(([title,...ps],i)=>'<section id="sec'+i+'"><h3>'+html(title)+'</h3>'+ps.map(s=>'<p>'+html(s)+'</p>').join('')+(t.id===1&&i===0?filechip(example,'sample'):'')+(t.id===1&&i===1?b(img(3)+' 对照 Nori 的两稿','diff','line-btn'):'')+(t.id===1&&i===2?b(icon('grid')+' 打开派发过程','hud','line-btn'):'')+'<div class="bar tools">'+b(icon('quote')+' 引用','quote:'+i)+b(icon('book')+' 从这里读','read:'+i)+'</div></section>').join('')+'</div>':'<div class=day>这是一条新的本地会话。输入内容仅用于测试。</div>')+
t.sent.map((m,i)=>'<div class=mine>'+(m.quote?'<small>引用　'+html(m.quote)+'</small><br>':'')+html(m.text)+m.files.map((f,j)=>filechip(f,'s'+i+'-'+j)).join('')+'<br><small>本地预览 · 未发送</small></div>').join('')
enhancePage(t);input.value=t.draft;drawComposer();read.scrollTop=t.top;refocus();sideList();syncOutline()}
function drawComposer(){
$('attachments').innerHTML=current.files.map((f,i)=>'<div class=bar>'+filechip(f,i)+b(icon('x'),'remove:'+i,'','移除附件')+'</div>').join('')
$('quotation').innerHTML=current.quote?'<span>'+html(current.quote)+'</span>'+b(icon('x'),'unquote','','取消引用'):''
$('model').innerHTML=html(models[current.model])+icon('down')
$('activity').innerHTML=current.id===1?b([1,2,3,4].map(img).join('')+'　4 位成员','steps','people')+b('1 项分歧','diff')+b('<svg viewBox="0 0 68 18"><path d="M0 15L7 12 12 14 20 5 25 12 31 9 37 13 45 3 54 9 59 7 66 3" stroke="var(--green)" fill="none" stroke-width="1.5"/></svg>12.8k · 示例','meter','push meter'):b(icon('grid')+' HUD 工作台','hud')+'<small class=push>独立草稿 · 仅当前页</small>'
composeExtras();inputSize()}
function inputSize(){input.style.height='auto';input.style.height=Math.min(155,Math.max(small()?35:46,input.scrollHeight))+'px';$('send').disabled=ime||(!input.value.trim()&&!current.files.length);$('hint').textContent=input.value?input.value.length+' 字 · 本地':'仅本页'}
function stopWork(){if(ready14)$('hudframe').contentWindow.postMessage({action:'alma14-sample',pause:true},'*');$('work14').hidden=true}
function route(t,history=true){if(history)fromAtlas=false;preserve();exitA();$('pulsebar').hidden=true;if(hud)stopWork();if(history&&current!==t)backStack.push(current.id);current=t;hud=false;document.body.classList.remove('mobileOpen','onHud');showPage();animate($('page'));sideList()}
function sendStep(){if(!ready14||pendingStep===null)return;$('hudframe').contentWindow.postMessage({action:'alma14-sample',step:pendingStep},'*');pendingStep=null}
$('hudframe').onload=()=>{ready14=true;syncHUD15();sendStep();post16()}
function desk(step=null){preserve();exitA();$('pulsebar').hidden=true;pendingStep=step;document.body.classList.remove('mobileOpen','focused');hud=true;document.body.classList.add('onHud');$('work14').hidden=false;if(!opened){$('hudframe').srcdoc=workDoc;opened=true}else if(ready14){requestAnimationFrame(sendStep)}showPage();animate($('work14'));sideList()}
function leave(){if(atlasOn){exitA();showPage();return}if(fromAtlas&&!hud){fromAtlas=false;openA();return}if(hud){$('work14').hidden=true;route(current,false);refocus(!!current.draft);return}let t=rooms.find(t=>t.id===backStack.pop());if(t)route(t,false)}
function syncOutline(){if(hud)return;let i=0;const top=read.getBoundingClientRect().top;document.querySelectorAll('#page section').forEach((s,j)=>{if(s.getBoundingClientRect().top<=top+read.clientHeight*.35)i=j});document.querySelectorAll('#outline button').forEach((b,j)=>b.classList.toggle('here',j===i))}
read.addEventListener('scroll',syncOutline,{passive:true})
function jump(i){let el=$('sec'+i);if(!el)return;el.scrollIntoView({block:'start',behavior:motion?'smooth':'instant'});el.classList.remove('lit');void el.offsetWidth;el.classList.add('lit');current.anchor=i}
function modal(title,body,kind='info'){let changing=dlg.open&&dlg.dataset.kind!==kind;stopSample();if(!dlg.open){preserve();focusSource=document.activeElement}dlg.dataset.kind=kind;dlg.innerHTML='<div class="bar cap"><h3>'+title+'</h3>'+b(icon('x'),'close','push','关闭')+'</div><div class=inner>'+body+'</div>';if(!dlg.open)dlg.showModal();else if(changing)enterLeaf16(dlg.querySelector('.inner'));dlg.scrollTop=0}
function dismiss(){if(!dlg.open)return;stopSample();dlg.close();if(!hud&&!atlasOn){refocus(!!current.draft||focusSource===input);if(!current.draft&&focusSource?.isConnected)focusSource.focus({preventScroll:true})}}
function details(){const [m,title,txt,tokens]=steps[chosenStep];modal('成员与回稿','<div class="bar"><small>本地回看 · 不发送指令</small>'+b(byTokens?'切换步骤':'切换用量','axis','push')+'</div><div class=choice><div class=bar>'+img(m)+'<b>'+html(title)+'</b></div><p>'+txt+'</p><small>'+(byTokens?tokens.toLocaleString()+' / 12,780 tok · 模拟累计':'第 '+(chosenStep+1)+' 步，共 9 步')+'</small><input aria-label="回看位置" type=range min=0 max='+(byTokens?12780:8)+' value='+(byTokens?tokens:chosenStep)+' style="width:100%;accent-color:var(--hot)" id=seek><div class=bar>'+b('上一步','prev')+b('下一步','next')+b('到最新','latest','push')+'</div></div><div class="bar wrap">'+b(icon('grid')+' 定位这一步','stepDesk')+b('回到原段','close','push primary')+'</div>','steps')
$('seek').onchange=e=>{let v=+e.target.value;chosenStep=byTokens?steps.reduce((a,x,i)=>Math.abs(v-x[3])<Math.abs(v-steps[a][3])?i:a,0):v;details();$('seek').focus()}}
function diff(){modal('两次意见改了什么','<div class=bar>'+img(3)+'<b>Nori</b><small>示例对比</small></div><div class=choice><small>首稿</small><p>环内<mark>600ms</mark>单次波：外扩波=新产出，内收波=入簿，缺口双顿波=受阻。</p>'+b('查看这一步','step:3')+'</div><div class=choice><small>交叉评议</small><p>保留三向波与波后仅动相关席；撤回600ms改<mark>380ms</mark>防拖尾。</p>'+b('查看这一步','step:7')+'</div><p class=fine>两稿均为合成评审示例。预览不会变更已确认的内容。</p>'+b('引用修改点','useDiff','primary'))}
function preferences(){modal('阅读与外观','<p class=fine>即时预览，仅本地有效。</p><div class=row>纸面<div class="push bar">'+['暖纸','雾蓝','夜读'].map((s,i)=>b(s,'theme:'+i,(document.body.dataset.theme||'warm')===['warm','mist','night'][i]?'active':'')).join('')+'</div></div><div class=row>正文字号<div class="push bar">'+b('−','size:-1')+'<b>'+font+' px</b>'+b('＋','size:1')+'</div></div><div class=row>版心'+b(measure===744?'切换窄版':'恢复常规','measure','push')+'</div><div class=row>聊天动效'+b(motion?'关闭动效':'开启动效','motion','push')+'</div><div class=choice style="font-family:Charter,serif;font-size:'+font+'px">回到上次停下的那一段。<br>Keep your place.</div>'+b('恢复进入前的外观','revert')+b('完成','close','primary'),'prefs')}
let font=17,measure=744
function styleApply(){let t=document.body;try{sessionStorage.setItem('alma14-motion',motion?'on':'off')}catch{};t.style.setProperty('--size',font+'px');t.style.setProperty('--measure',measure+'px');t.classList.toggle('still',!motion);$('main14').style.setProperty('--measure',measure+'px')}
function refList(){modal('47 件作品 · 操作与借鉴','<input id=refq placeholder="查作品名、附件、动效…" aria-label="筛选作品"><div id=refitems></div>','refs');let show=()=>{$('refitems').innerHTML=refs.map(([name,id,tag,act,idea,part],i)=>[name,tag,act,idea].join(' ').toLowerCase().includes($('refq').value.toLowerCase())?'<div class=refline><small>'+(i+1)+' / 47　'+tag+(part?' · 部分反馈未确认':'')+'</small><a href="https://claude.ai/artifact/'+id+'" rel="noreferrer" target=_blank>'+html(name)+' ↗</a><p>'+act+'</p><p class=fine>可借鉴　'+idea+'</p></div>':'').join('')||'无匹配作品'};$('refq').oninput=show;show()}
async function preview(key){const opening=current;let f=key==='sample'?example:key.startsWith('s')?current.sent[+key.slice(1).split('-')[0]].files[+key.split('-')[1]]:current.files[+key];if(!f)return
let body='<p class=fine>'+html(f.name)+'　'+html(f.label)+'</p>'
if(f.type.startsWith('image/'))body+='<img alt="图片预览" class=bigimg src="'+f.url+'">'
else if(f.type==='application/pdf')body+='<p>已附加 PDF。本预览只显示名称和大小，不执行文档内容。</p>'
else body+='<pre>'+html(f.text??await f.file.slice(0,16384).text())+'</pre>'+(f.file?.size>16384?'<small>只列出前 16 KB</small>':'')
if(opening!==current||hud)return;modal('附件预览',body+(f===example?b('放入当前草稿','addSample'):'')+b('返回原处','close','primary'))}
function add(f){if(current.files.includes(f))return showToast('已在这条草稿中');current.files.push(f);drawComposer();sideList();input.focus({preventScroll:true})}
function filesAdd(files){if(hud||atlasOn||dlg.open)return;for(let file of files){if(!['image/png','image/jpeg','image/webp','application/pdf','text/plain','text/markdown','text/csv'].includes(file.type)&&!(/\.(md|txt|csv)$/i.test(file.name))){showToast('预览只支持图片、PDF 和文本');continue}
if(current.files.some(f=>f.file===file))continue
add({file,name:file.name,type:file.type||'text/plain',label:Math.ceil(file.size/1024)+' KB · 仅本页',url:URL.createObjectURL(file)})}}
function commit(){if(ime||hud||dlg.open||$('send').disabled)return;preserve();let t=current,stored={text:t.draft,quote:t.quote,files:t.files,selection:[...t.sel],reading:t.top,oldTitle:t.title};if(t.id>3&&!t.sent.length)t.title=(t.draft.trim()||t.files[0]?.name||t.title).slice(0,22);t.sent.push(stored);t.draft=t.quote='';t.files=[];t.sel=[0,0];showPage();read.scrollTop=read.scrollHeight;input.focus();$('send').classList.add('pulse');setTimeout(()=>$('send').classList.remove('pulse'),500);showToast('仅本地预览，未发送',()=>{t.sent=t.sent.filter(x=>x!==stored);t.title=stored.oldTitle;t.top=stored.reading;t.sel=stored.selection;t.draft=stored.text+(t.draft?'\n'+t.draft:'');t.files=[...new Set([...stored.files,...t.files])];t.quote=t.quote||stored.quote;if(t===current&&!hud){showPage();refocus(true)}sideList()})}
function sidebar(){if(small())document.body.classList.toggle('mobileOpen');else{document.body.classList.remove('focused');document.body.classList.toggle('folded')}}
function focusToggle(){preserve();document.body.classList.toggle('focused');$('focusbtn').title=document.body.classList.contains('focused')?'退出专注 · Esc':'专注阅读';if(!hud)inputSize()}
function doAct(cmd){
 const rootAction=cmd.split(':')[0]
 if(!hold16&&!dlg.open&&['room','hud','back','atlas','create','groups','flow16','stats16','legion16','goals16','tree16','atlas16'].includes(rootAction)){
    if(rootAction==='room'&&!hud&&!atlasOn&&current.id===Number(cmd.split(':')[1])){document.body.classList.remove('mobileOpen');return}
    return turnPage16(rootAction==='back'?-1:1,()=>{hold16=true;try{doAct(cmd)}finally{hold16=false}})
 }
 if(actions16(cmd)||extras15(cmd))return;let [a,v]=cmd.split(':'),k=Number(v)
switch(a){
case 'undo':$('notice').hidden=true;undoFn?.();undoFn=null;break
case 'sidebar':sidebar();break
case 'pending':onlyPending=!onlyPending;sideList();break
case 'mark':preserve();current.mark=1-current.mark;showPage();showToast(current.mark?'已标为待确认':'已移除待确认');break
case 'create':{let t=thread(++serial,'新会话 '+(serial-3),'',[]);t.stamp=Date.now();t.date=new Date(t.stamp).toLocaleDateString('zh-CN',{month:'numeric',day:'numeric'});t.tag='协作';t.person=1;rooms.unshift(t);onlyPending=false;$('find').value='';route(t);input.focus();break}
case 'room':route(rooms.find(t=>t.id===k));break
case 'back':leave();break
case 'hud':desk();break
case 'deskFrom':dismiss();desk();break
case 'stepDesk':dismiss();desk(chosenStep);break
case 'refs':lab15();break
case 'close':dismiss();break
case 'focus':focusToggle();break
case 'prefs':prefs15(true);break
case 'theme':document.body.dataset.theme=['warm','mist','night'][k];styleApply();preferences();break
case 'size':font=Math.min(22,Math.max(15,font+k));styleApply();preferences();break
case 'measure':measure=measure===744?610:744;styleApply();preferences();break
case 'motion':motion=!motion;styleApply();preferences();break
case 'revert':[document.body.dataset.theme,font,measure,motion]=previewStyle;styleApply();preferences();break
case 'index':timeline15();break;case 'indexOld':if(hud){leave();break}modal('对话目录',current.sections.map((s,i)=>b('<small>0'+(i+1)+'</small> '+html(s[0]),'goto:'+i,'wide')).join('')||'此会话暂无段落');break
case 'goto':dismiss();jump(k);break
case 'read':if(!document.body.classList.contains('focused'))focusToggle();jump(k);break
case 'quote':current.quote=lastQuote||current.sections[k][1];drawComposer();input.focus({preventScroll:true});break
case 'unquote':current.quote='';drawComposer();break
case 'useDiff':dismiss();current.quote='Nori · 互评　撤回 600ms，改为 380ms 防拖尾。';drawComposer();input.focus();break
case 'diff':versions15();break
case 'steps':byTokens=false;details();break
case 'meter':byTokens=true;details();break
case 'axis':byTokens=!byTokens;details();break
case 'step':byTokens=false;chosenStep=k;details();break
case 'prev':chosenStep=Math.max(0,chosenStep-1);details();break
case 'next':chosenStep=Math.min(8,chosenStep+1);details();break
case 'latest':chosenStep=8;details();break
case 'preview':preview(v);break
case 'remove':{let t=current,f=t.files.splice(k,1)[0];drawComposer();sideList();showToast('已从草稿移除',()=>{if(!t.files.includes(f))t.files.splice(k,0,f);if(t===current&&!hud)drawComposer();sideList()});break}
case 'attach':modal('添加附件','<p class=fine>仅在此页读取，不上传。拖入输入框也可以。</p>'+b(icon('file')+' 示例 · 回稿提醒对照.md','addSample','wide')+b(icon('plus')+' 选择图片、PDF 或文本','picker','wide'));break
case 'picker':dismiss();$('file').click();break
case 'addSample':dismiss();add(example);break
case 'model':modal('预览模型',models.map((m,i)=>b(img(i+1)+m+(i===current.model?'　✓':''),'setmodel:'+i,'wide')).join('')+'<p class=fine>仅切换预览标识，未连接任何模型。</p>');break
case 'setmodel':current.model=k;dismiss();drawComposer();break
case 'tools':modal('会话工具',b(icon('pin')+(current.star?'取消置顶':'置顶会话'),'pin','wide')+b(icon('outline')+' 对话目录','showIndex','wide')+b(icon('book')+' 查看 47 件参考','refs','wide')+b(icon('grid')+' 打开工作台','deskFrom','wide'));break
case 'showIndex':doAct('index');break
case 'pin':current.star=!current.star;dismiss();sideList();break
case 'send':commit();break}}
document.addEventListener('pointerdown',e=>{if(!dlg.open&&e.target!==input){preserve();let s=window.getSelection();lastQuote=s&&s.anchorNode&&read.contains(s.anchorNode)?s.toString().trim().slice(0,580):''}},true)
document.addEventListener('click',e=>{let el=e.target.closest('[data-act]');if(el)doAct(el.dataset.act)})
$('find').oninput=sideList;input.oninput=()=>{current.draft=input.value;current.sel=[input.selectionStart,input.selectionEnd];inputSize();sideList()};input.oncompositionstart=()=>{ime=true;inputSize()};input.oncompositionend=()=>{ime=false;inputSize()};$('file').onchange=e=>{filesAdd(e.target.files);e.target.value=''}
window.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();if(!hud&&!dlg.open)$('box').style.outline='2px solid var(--hot)'}})
window.addEventListener('dragleave',()=>{$('box').style.outline=''});window.addEventListener('drop',e=>{e.preventDefault();$('box').style.outline='';filesAdd(e.dataTransfer.files)})
dlg.oncancel=e=>{e.preventDefault();dismiss()}
document.addEventListener('keydown',e=>{if(e.isComposing||ime||dlg.open)return;if(e.key==='Escape'){if(document.body.classList.contains('mobileOpen'))sidebar();else if(document.body.classList.contains('focused'))focusToggle();else if(hud)leave()}if(e.metaKey&&e.key==='k'){e.preventDefault();document.body.classList.remove('folded','focused');if(small())document.body.classList.add('mobileOpen');$('find').focus()}if(e.metaKey&&e.key==='Enter'&&e.target===input){e.preventDefault();commit()}})
window.addEventListener('resize',()=>{if(!hud){inputSize();syncOutline()}});try{if(sessionStorage.getItem('alma14-motion')==='off')motion=false}catch{}
const guideItems=[
['版本对照','比较首稿、互评和裁定，拖动分界线或逐词看改动。','diff'],
['后台接力','运行一轮样例。回稿会留在所属会话，编辑时只改计数。','demo'],
['附件来源','从文件向前找首稿和复核意见，点回工作台对应的一步。','source'],
['长聊时间轴','按日期和章节浏览，拖动标尺预览，再定位或返回。','timeline'],
['成员反馈','分别试运行、调用工具、受阻、回稿与核验。','actors'],
['写作保护','在草稿里选字，再触发演示，观察收件提示。','quietTest'],
['对话分支','从同一句话走两条方案，独立编辑再取回一条。','fork:0'],
['阅读材质','五种底色，独立深浅和玻璃强度，随时撤回。','prefs'],
['跨会话暂存','在关联、卡片、日历和索引间换一种看法。','stash']]
const stepNames=['思考','调用工具','等待确认','回稿','已核验'],brand15=['#ae7742','#337978','#8a65af','#b96a47','#407768']
let pal='linen',night=false,glass=78,baseLook,libraryView=0,tag15='',query15='',selected15=null,librarySort=0,readIndex=0,sampleTimeout=[],running15=false,turn15=0,quiet15=true,follow15=true,delay15=380,activeRun=0,activeKind=0,drag15=null,currentReturn=null
const drafts15=new Map(),positions15=new Map(),inbox15=[],recent15=[],notes15=new Map()
const vRows=[
['反馈时长','Iris','240 ms','320 ms','保留短波，采纳三种波形，锁定观点时降低干扰。',1,6,240,320],
['反馈时长','Nori','600 ms','380 ms','保留收发方向，缩短拖尾；只有相关成员在波后响应。',3,7,600,380],
['反馈时长','DeepSeek','1.2 秒','1.2 秒','保留长波作为对照。若短波能辨认，则优先短波。',2,5,1200,1200],
['提醒方式','工作流','每份回稿都展开','输入时只计数','从输入结束再主动展开，免得遗漏正在写的内容。',4,8,260,380],
['关系图','工作流','把观点移到中心','选中框留在原位','保留用户的视口，连线突出直接上下游。',4,8,300,380]]
let pair15=1,compare15=0,range15=54,role15=0
const items15=[
['回稿提醒对照.md','附件',1,0,27,sampleTxt,8],
['Iris · 短波首稿','动效',1,1,25,'只让来源平台响应，保留阅读位置。',1],
['Nori · 互评','动效',1,1,27,'撤回 600 ms，改用 380 ms，避免拖尾。',7],
['三路并行','派发',2,1,26,'同层分支固定列，线条抵达后才出现成员。',4],
['草稿与选区','阅读',3,0,26,'关闭预览后恢复光标、选区和段落。',0],
['汇总裁定','派发',1,2,27,'保留箭头和成员身份，分批回稿不改变原文。',8]
].map(([name,tag,room,sec,day,text,step],i)=>({name,tag,room,sec,day,text,step,id:i+1,file:i===0?example:null}))
let itemCounter=6
function stopSample(){sampleTimeout.forEach(clearTimeout);sampleTimeout=[]}
function navExtras(){
 $('stashN').textContent=items15.length
 $('stashBar').dataset.count=items15.length
 $('tasks15').innerHTML=b('<span class="pilot '+(running15?'on':'')+'"></span><span>'+(running15?'样例进行中':inbox15.some(m=>!m.read)?'收到新稿':'后台回稿')+'</span><span class="push tag">'+(inbox15.filter(m=>!m.read).length||'查看')+'</span>','inbox','wide')
}
function composeExtras(){
 $('model').setAttribute('draggable','false')
 document.querySelectorAll('#attachments>.bar').forEach((row,i)=>{if(!row.querySelector('[data-act^="stashFile"]'))row.insertAdjacentHTML('beforeend',b(icon('tray'),'stashFile:'+i,'','暂存这份附件'))})
 if(!$('tiny15'))$('send').before(Object.assign(document.createElement('span'),{id:'tiny15'}))
 $('tiny15').innerHTML=b(icon('tray'),'stash','','打开暂存')
 if(!$('run15'))$('activity').insertAdjacentHTML('beforeend',b('演示回稿','demo','run15','模拟后台任务，不调用模型').replace('<button','<button id="run15"'))
 updateRun()
}
function updateRun(){
 let btn=$('run15');if(!btn)return
 let count=inbox15.filter(m=>!m.read).length
 btn.textContent=count?count+' 份未读':running15?'回稿中…':'演示回稿'
 btn.dataset.act=count?'inbox':running15?'actors':'demo'
 btn.classList.toggle('notify',!!count)
}
function enhancePage(t){
 $('page').querySelectorAll('.prose section').forEach((el,i)=>{
  let row=el.querySelector('.tools')
  row.insertAdjacentHTML('beforeend',b(icon('split')+'分支','fork:'+i)+b(icon('tray')+'暂存','saveText:'+i))
  let drag=row.lastElementChild;drag.draggable=true;drag.dataset.capture=i
  if(!i&&t.id!==1){row.insertAdjacentHTML('afterend',b(icon('compass')+' 体验导览','guide','line-btn'))}
  if(!i&&t.id===1){
   let att=el.querySelector('.filechip');att.draggable=true;att.dataset.capture='file'
   let wrap=document.createElement('div');wrap.className='bar asset15';att.before(wrap);wrap.append(att)
   wrap.insertAdjacentHTML('beforeend',b('来源链 '+icon('arrow'),'source','source15'))
   let pane=document.createElement('div');pane.className='revision15';pane.innerHTML='<div class="bar">'+img(3)+'<b>Nori</b><small>互评修订</small><span class=push>'+b('查看差异 '+icon('arrow'),'diff','link15')+'</span></div><div class="amend"><span>回稿提示</span><del>600 ms</del><span>→</span><ins>380 ms</ins>'+b('▷ 预演','inlineWave','link15')+'</div><div class="waveBar"><i></i></div>';wrap.before(pane)
  }
 })
 if(t.id===1)$('page').querySelector('.day').innerHTML='12 月 27 日　·　示例记录与预览样例'
 if(t.id===1)$('page').querySelector('.author .time').textContent='工作台交互评审'
 if(t.id===1)$('page').querySelector('#sec0 h3').textContent='回稿到了，先让你写完'
 if(t.id===1)$('page').querySelector('#sec0 p').textContent='三份意见都想保住你的阅读位置，分歧在于什么时候展开新稿。'
 if(t.id===1)$('page').querySelector('#sec0 p+p').textContent='打字时只更新未读数。想知道谁改了意见，点下面这条修订就能对照两稿。'
 if(t.id===1&&savedChoice15)$('sec0').insertAdjacentHTML('beforeend','<blockquote>本页选用　'+html(savedChoice15)+'</blockquote>')
}
let savedChoice15=''
function wave15(el,ms){
 if(!el)return
 el.parentElement.style.setProperty('--duration',ms+'ms')
 if(moves16())el.animate([{transform:'scaleX(0)',opacity:.4},{transform:'scaleX(1)',opacity:1,offset:.8},{transform:'scaleX(1)',opacity:.15}],{duration:ms,easing:'ease-out'})
}
function versions15(){
 let [topic,who,a,z,why,l,r,t1,t2]=vRows[pair15]
 let labels=['Iris','Nori','DeepSeek','提醒方式','关系图']
 let changed=a!==z,term=pair15<3?'将单次反馈设为':'采用',tail=pair15<3?'，其余成员保持安静。':'。'
 let body='<div class="bar tabs15 scroll15">'+labels.map((t,i)=>b(t,'pair:'+i,pair15===i?'active':'')).join('')+'</div>'
 body+='<div class="bar name15"><b>'+who+' · '+topic+'</b><small class=push>'+(changed?'1 处关键变化':'结论保留')+'</small></div>'
 body+='<div class="bar options15">'+['只看变化','拖动比较','逐项并排'].map((s,i)=>b(s,'compare:'+i,compare15===i?'active':'')).join('')+'</div>'
 const text=(w,isNew)=>'<div class=copy15><small>'+(isNew?'互评':'首稿')+'</small><p>'+term+' <'+(isNew?'ins':'del')+'>'+w+'</'+(isNew?'ins':'del')+'>'+tail+'</p></div>'
 body+=compare15===0?'<div class=keyChange>'+term+' '+(changed?'<del>'+a+'</del>　<ins>'+z+'</ins>':'<ins>'+z+'</ins>')+tail+'</div>':compare15===2?'<div class=twins>'+text(a,false)+text(z,true)+'</div>':'<div class=wiper style="--clip:'+range15+'%">'+text(a,false)+text(z,true)+'<i></i></div><input type=range aria-label="两稿分界" min=0 max=100 value="'+range15+'" id=divider>'
 body+='<p>'+why+'</p><p class=fine>按议题整理的摘要 · 查看样例回稿可辨别作者与裁定。</p>'
 if(pair15<3){body+='<div class="wavePanel"><div class="bar"><b>节奏对照</b>'+b('连续试播','playPair','push')+'</div>'+[t1,t2].map((ms,k)=>'<div class="bar race">'+b((k?'互评':'首稿')+' · '+ms+'ms','race:'+k)+'<div class=waveBar><i id="pulse'+k+'"></i></div><small id="result'+k+'"></small></div>').join('')+'</div>'}
 body+='<div class="bar wrap">'+b('看首稿','step:'+l)+b('看互评','step:'+r)+b('暂存改动','pinChange')+b('带回草稿','takeDiff','primary push')+'</div>'
 modal('版本与分歧',body,'compare')
 if($('divider'))$('divider').oninput=e=>{range15=+e.target.value;dlg.querySelector('.wiper').style.setProperty('--clip',range15+'%')}
}
function race(k){
 let ms=vRows[pair15][7+k],el=$('pulse'+k);if(!el)return
 wave15(el,ms);$('result'+k).textContent='播放中';sampleTimeout.push(setTimeout(()=>{let r=$('result'+k);if(r)r.textContent='完成'},ms))
}
function source15(){
 modal('附件来源','<div class="bar file15">'+icon('file')+'<b>回稿提醒对照.md</b><small class=push>示例</small></div><p class=fine>演示文件的整理过程 · 依据公开回稿整理，未读取你的真实附件历史。</p><div class=path15>'+[0,3,7,8].map((s,i)=>'<div class=entry15>'+img(steps[s][0])+'<div><b>'+['发起 · 确定问题','首稿 · 提出三种波形','互评 · 修改反馈时间','交付 · 汇总选择'][i]+'</b><p>'+html(steps[s][2])+'</p><div class=bar>'+b('定位第 '+(s+1)+' 步','toGraph:'+s)+(i===2?b('看差异','diff'):'')+'</div></div></div>').join('')+'</div><div class=bar>'+b('预览附件','preview:sample')+b('放入暂存','stashSample','primary push')+'</div>','source')
}
function timeline15(){
 let t=current,idx=Math.min(t.sections.length-1,t.anchor||0)
 if(t.id===1)idx=Math.min(t.sections.length-1,readIndex)
 const all=t.sections
 if(!all.length)return modal('会话时间轴','<p>还没有可定位的回答。</p>')
 modal('会话时间轴','<div class="bar options15">'+b('章节','chap15','active')+b('附件','att15')+b('历史会话','hist15')+b('长聊示例','long15')+'</div><div id=timelineBody></div><div class="bar wrap">'+b('返回上次位置','oldPos')+b('定位段落','locate15','primary push')+'</div>','timeline')
 function scan(i){readIndex=i;$('timeLabel').textContent='第 '+(i+1)+' / '+all.length+' 段';$('timeTease').textContent=all[i][1];$('range15').value=i;dlg.querySelectorAll('.timeItem').forEach((x,k)=>x.classList.toggle('active',k===i))}
 $('timelineBody').innerHTML='<div class=choice><small id=timeLabel></small><p id=timeTease></p><input type=range id=range15 aria-label="浏览段落" min=0 max="'+(all.length-1)+'"></div><div class=scrollTime>'+all.map((a,i)=>(i%6===0?'<p class=fine>第 '+(i/6+1)+' 章　·　段落 '+(i+1)+'–'+Math.min(i+6,all.length)+'</p>':'')+'<button class="wide timeItem" data-index="'+i+'"><small>'+String(i+1).padStart(2,'0')+'</small>'+html(a[0])+'</button>').join('')+'</div>'
 $('range15').oninput=e=>scan(+e.target.value);dlg.querySelectorAll('.timeItem').forEach((x,i)=>x.onclick=()=>scan(i));scan(idx)
}
function locate15(i){dismiss();currentReturn={id:current.id,top:read.scrollTop};jump(i)}
function history15(){modal('历史会话',rooms.map(t=>b(icon('chat')+html(t.title)+' · '+t.sections.length+' 段','historyRoom:'+t.id,'wide')).join(''))}
function stashAdd(name,text,sec=0,file=null,tag='摘录',home=current.id,step=null){
 let same=items15.find(x=>x.text===text&&x.room===home&&x.file===file)
 if(same){selected15=same.id;return showToast('这条内容已在暂存区')}
 const it={id:++itemCounter,name,tag,room:home,sec,day:27,text,file,step}
 items15.unshift(it);selected15=it.id;navExtras();showToast('已暂存 · '+name.slice(0,19),()=>{items15.splice(items15.indexOf(it),1);navExtras()})
}
function insert15(text,f=null){
 if(hud||atlasOn)leave()
 let t=current,sel=t.sel.slice(),prev=t.draft,files=t.files.slice()
 if(f&&!t.files.includes(f))t.files.push(f)
 if(text){let lead=sel[0]&&prev[sel[0]-1]!=='\n'?'\n':'';let x=lead+text;t.draft=prev.slice(0,sel[0])+x+prev.slice(sel[1]);t.sel=[sel[0]+x.length,sel[0]+x.length]}
 input.value=t.draft;drawComposer();sideList();refocus(true);let post=t.draft
 showToast('已放入当前草稿',()=>{if(t.draft!==post)return showToast('草稿已有新内容，保留你的编辑');t.draft=prev;t.sel=sel;t.files=files;if(current===t&&!hud){input.value=t.draft;drawComposer();refocus(true)}sideList()})
}
function library15(){
 modal('跨会话暂存','<div class="bar options15">'+['关联','卡片','日历','索引'].map((s,i)=>b(s,'lib:'+i,i===libraryView?'active':'')).join('')+'</div><div class="bar search">'+icon('search')+'<input id=search15 placeholder="找关键词、作者或附件" aria-label="搜索暂存" value="'+html(query15)+'"></div><div id=tags15 class="bar wrap"></div><div id=archive15></div><div id=detail15></div><p class=fine>暂存 · 初始为 6 份示例，可导出文字记录。关联线只表示同一会话，拖动卡片可以整理位置。</p>','library')
 $('search15').oninput=e=>{query15=e.target.value;renderLibrary()};renderLibrary()
}
function selectedItem(){return items15.find(it=>it.id===selected15)}
function renderLibrary(){
 const host=$('archive15');if(!host)return
 const tags=[...new Set(items15.map(x=>x.tag))]
 if(tag15&&!tags.includes(tag15))tag15=''
 $('tags15').innerHTML=b('全部 '+items15.length,'tag:all',tag15?'':'active')+tags.map(t=>b(t+' '+items15.filter(x=>x.tag===t).length,'tag:'+t,tag15===t?'active':'')).join('')
 let list=items15.filter(x=>(!tag15||x.tag===tag15)&&[x.text,x.name,x.tag,rooms.find(t=>t.id===x.room)?.title].join(' ').toLowerCase().includes(query15.toLowerCase()))
 if(!list.find(x=>x.id===selected15))selected15=list[0]?.id
 const card=it=>'<button data-qid="'+it.id+'" data-act="selectItem:'+it.id+'" class="archiveCard '+(it.id===selected15?'picked':'')+'"><small>'+icon(it.file?'file':'quote')+html(it.tag)+'</small><b>'+html(it.name)+'</b></button>'
 if(!list.length){host.innerHTML='<p>没有匹配项。可以切回全部或清空关键词。</p>';$('detail15').innerHTML='';return}
 if(libraryView===0){
  host.innerHTML='<div id=sky15><svg aria-hidden=true></svg>'+list.map(card).join('')+'</div>'
  const area=$('sky15'),els=Array.from(area.querySelectorAll('button')),W=area.offsetWidth,cols=W<400?2:3,rows=Math.ceil(list.length/cols),h=Math.max(224,rows*86+18),w=Math.min(164,W/cols-12)
  area.style.height=h+'px'
  const link=()=>{let first=new Map(),path='';els.forEach((el,i)=>{let a=list[i],c=first.get(a.room),x=el.offsetLeft+w/2,y=el.offsetTop+26;if(c)path+='<path d="M'+c.x+' '+c.y+' Q'+((x+c.x)/2)+' '+(Math.min(y,c.y)-44)+' '+x+' '+y+'"/>';else first.set(a.room,{x,y})});area.querySelector('svg').innerHTML=path}
  els.forEach((el,i)=>{let it=list[i],xy=positions15.get(it.id),x=xy?xy.x*W:(i%cols+.5)*W/cols-w/2,y=xy?xy.y*h:13+Math.floor(i/cols)*88+(i%cols===1?30:0)
   let place=(x,y)=>{el.style.left=Math.max(1,Math.min(x,W-w-2))+'px';el.style.top=Math.max(0,Math.min(y,h-58))+'px'}
   el.style.width=w+'px';place(x,y)
   el.onpointerdown=e=>{if(e.button!==0)return;el.setPointerCapture(e.pointerId);const ox=e.clientX-el.offsetLeft,oy=e.clientY-el.offsetTop;el.onpointermove=v=>{if(!v.buttons)return;place(v.clientX-ox,v.clientY-oy);positions15.set(it.id,{x:el.offsetLeft/W,y:el.offsetTop/h});link()};el.onpointerup=el.onpointercancel=()=>el.onpointermove=null}
  });link()
 }else if(libraryView===1)host.innerHTML='<div class=grid15>'+list.map(card).join('')+'</div>'
 else {const prop=libraryView===2?'day':'tag';host.innerHTML=[...new Set(list.map(x=>x[prop]))].sort((a,b)=>prop==='day'?b-a:String(a).localeCompare(String(b))).map(k=>'<div class=date15><small>'+(prop==='day'?'12 月 '+k+' 日 · 示例':k)+'</small><div class=grid15>'+list.filter(x=>x[prop]===k).map(card).join('')+'</div></div>').join('')}
 showItem15();animate(host)
}
function showItem15(){const it=selectedItem();if(!it)return
 $('detail15').innerHTML='<div class=bar><b>'+html(it.name)+'</b><small class=push>'+html(rooms.find(t=>t.id===it.room)?.title||'本地')+'</small></div><p>'+html(it.text.slice(0,280))+'</p><div class="bar wrap">'+b('回来源','itemSource')+b('移除','deleteItem')+(libraryView===0?b('整理位置','arrange'):'')+b('带入草稿','pullItem','primary push')+'</div>'
 dlg.querySelectorAll('[data-qid]').forEach(el=>el.classList.toggle('picked',+el.dataset.qid===it.id))}
function branch15(i){
 let key=current.id+'-'+i,orig=current.sections[i],info=drafts15.get(key)||{a:orig[1],b:orig[2]||'先说明结论，再给出对应依据。',active:0}
 drafts15.set(key,info)
 modal('从这一段分支','<p class=fine>共同起点 · '+html(orig[0])+'　｜　两份本地试稿互不覆盖</p><div class=branchPath><span>'+html(orig[0])+'</span><svg viewBox="0 0 400 45" preserveAspectRatio="none"><path d="M200 0C200 27 98 12 98 45M200 0C200 27 302 12 302 45"/></svg></div><div class=twins>'+['A','B'].map((label,n)=>'<div class=branchCell><b>方案 '+label+'</b><textarea id="version'+n+'" aria-label="方案 '+label+'">'+html(n?info.b:info.a)+'</textarea><div class="bar wrap">'+b('暂存','storeBranch:'+n)+b('选这份','chooseBranch:'+n,'primary push')+'</div></div>').join('')+'</div><p id=diff15></p><p class=fine>选中后插入草稿，可撤销。原文和两个分支仍能查看。</p>','branch')
 dlg.dataset.branch=key
 function update(){info.a=$('version0').value;info.b=$('version1').value;let a=[...info.a],b2=[...info.b],prefix=0,suffix=0;while(prefix<a.length&&prefix<b2.length&&a[prefix]===b2[prefix])prefix++;while(suffix<Math.min(a.length,b2.length)-prefix&&a[a.length-1-suffix]===b2[b2.length-1-suffix])suffix++;$('diff15').innerHTML='<small>即时差异</small><br>'+html(a.slice(0,prefix).join(''))+'<del>'+html(a.slice(prefix,a.length-suffix).join(''))+'</del> <ins>'+html(b2.slice(prefix,b2.length-suffix).join(''))+'</ins>'+html(a.slice(a.length-suffix).join(''))}
 $('version0').oninput=$('version1').oninput=update;update()
}
const states15=[
[1,'思考','核对原句和保留项'],[2,'调用工具','读取附件目录 · 本地演示'],[4,'等待确认','需要确定摘要是仅提醒还是立即展开'],[3,'回稿','Nori 已修订反馈时长'],[1,'已核验','关键改动可在正文里对照']]
function emit15(i,target){
 activeRun=i;let s=states15[i],el=$('run15'),t=target
 if(i>=2){
  inbox15.unshift({actor:s[0],room:t.id,read:false,title:s[1],body:s[2],step:[0,1,4,7,8][i]})
  t.unread=(t.unread||0)+1;if(atlasOn&&cacheA.has(t.id)){let card=cacheA.get(t.id);const target=card.querySelector('.bar:last-child small');if(target)target.textContent=t.unread+' 份新稿';card.dataset.unread=t.unread;if(moves16())card.animate([{boxShadow:'0 0 0 1px #598c7577'},{boxShadow:'0 0 0 9px #598c7500'}],{duration:470})}
 }
 let quiet=ime||(quiet15&&(document.activeElement===input||input.value.trim()||document.getSelection()?.toString()||read.scrollTop>12))
 if(i===4)running15=false
 if(!$('miniPanel15')?.matches(':hover')&&$('miniPanel15'))updateMini15()
 if(!quiet&&!hud&&!atlasOn&&!dlg.open&&follow15){let bar=$('pulsebar');bar.hidden=false;bar.innerHTML=img(s[0])+'<span>'+html(s[1]+' · '+s[2])+'</span>'+b(icon('x'),'hidePulse','','收起');animate(bar);clearTimeout(bar.hide);bar.hide=setTimeout(()=>bar.hidden=true,2600)}
 if(moves16()&&!quiet&&el)el.animate([{boxShadow:'0 0 0 0 #b9713945'},{boxShadow:'0 0 0 8px #b9713900'}],{duration:380})
 sideList();updateRun();if(dlg.open&&dlg.dataset.kind==='inbox')inboxView(false)
}
function run15(fast=false){
 if(running15)return
 running15=true;const t=current,seq=++turn15
 let edit=document.activeElement===input||!!input.value
 if(edit&&!hud)refocus(true)
 states15.forEach((x,i)=>setTimeout(()=>{if(seq===turn15)emit15(i,t)},fast?i*35:i*1600))
 navExtras();updateRun()
}
function actorView(i=0){
 activeKind=i;let [m,s,d]=states15[i]
 modal('成员动作','<div class="bar wrap tabs15">'+stepNames.map((x,j)=>b(x,'actor:'+j,j===i?'active':'')).join('')+'</div><div class="stage15 k'+i+'">'+img(m)+'<strong>'+models[m-1]+'</strong><span>'+s+'</span><p>'+d+'</p></div><p class=fine>状态演示 · 只动相关头像与提示，不改变任务进度。关闭动效后依旧显示状态文字。</p><div class=bar>'+b('再看一次','actor:'+i)+b('播放整轮回稿','demo','primary push')+'</div>','actors')
}
function inboxView(open=true){
 let body='<p class=fine>仅本地回放 · 点击条目才标为已读，未调用外部模型。</p>'+(inbox15.map((m,i)=>'<div class="entry15">'+img(m.actor)+'<div>'+b((m.read?'':'● ')+models[m.actor-1]+' · '+m.title,'openNews:'+i)+'<p>'+html(m.body)+'</p><small>'+html(rooms.find(t=>t.id===m.room).title)+'</small></div></div>').join('')||'<div class=choice>还没有新稿。播放一次 6 秒样例，然后切换到其他会话。</div>')+'<div class="bar wrap">'+b('成员动作','actors')+b('密集回稿','stress16')+b('提醒设置','prefs')+b(running15?'运行中':'模拟一轮','demo','primary push')+'</div>'
 if(open)modal('后台回稿',body,'inbox');else dlg.querySelector('.inner').innerHTML=body
}
function mini15(){
 const target=()=>!hud&&!atlasOn?$('model'):$('mDock16')
 if($('miniPanel15')){let m=$('miniPanel15');genie16(m,target());m.remove();document.body.classList.remove('min16');return}
 let m=document.createElement('div');m.id='miniPanel15';m.className='glass15';document.body.append(m);document.body.classList.add('min16');updateMini15();genie16(m,target(),true)
}
function updateMini15(){
 let m=$('miniPanel15');if(!m)return;let item=states15[activeRun]
 m.innerHTML='<div id=dragMini class=bar>'+img(item[0])+'<b>迷你会话</b>'+b('−','mini','push','收起迷你会话')+'</div><p>'+item[1]+' · '+item[2]+'</p><div class=bar>'+b('查看来稿','inbox')+b('打开工作台','hud','push')+'</div>'
 $('dragMini').onpointerdown=e=>{if(e.target.closest('button'))return;let d=e.currentTarget;d.setPointerCapture(e.pointerId);let rect=m.getBoundingClientRect(),x=e.clientX-rect.x,y=e.clientY-rect.y;d.onpointermove=a=>{m.style.right='auto';m.style.bottom='auto';m.style.left=Math.min(innerWidth-m.offsetWidth-5,Math.max(5,a.clientX-x))+'px';m.style.top=Math.min(innerHeight-m.offsetHeight-5,Math.max(5,a.clientY-y))+'px'};d.onpointerup=a=>{d.onpointermove=null;let r=m.getBoundingClientRect();if(r.x<65)m.style.left='6px';if(innerWidth-r.right<65)m.style.left=innerWidth-r.width-6+'px';let target=$('model').getBoundingClientRect();if(!hud&&Math.abs(a.clientY-target.y)<36&&Math.abs(a.clientX-target.x)<100)mini15()}}
}
function syncHUD15(){if(ready14)$('hudframe').contentWindow.postMessage({action:'alma14-sample',pal,dark:night,still:!moves16(),paper:foldMode16==='paper',speed:rate16},'*')}
function look15(){
 document.body.dataset.pal=pal;document.body.dataset.theme=night?'night':'warm'
 document.body.style.setProperty('--glass',glass+'%');styleApply();syncHUD15()
 try{sessionStorage.setItem('studio-view',JSON.stringify([pal,night,font,measure,glass,motion,quiet15,follow15,delay15]))}catch{}
}
function prefs15(reset=false){
 if(reset)baseLook=[pal,night,font,measure,glass,motion,quiet15,follow15,delay15]
 modal('阅读与外观','<div class="bar colors15">'+['linen','mist','tide','silver','dusk'].map((p,i)=>b('<i style="background:'+['#f8f5ed','#f8f9fb','#f6fafb','#fbfcfd','#f4eee5'][i]+'">'+(p===pal?'✓':'')+'</i>'+['米纸','薄雾','潮汐','银灰','暮色'][i],'pal:'+p,pal===p?'active':'')).join('')+'</div><div class="row">'+b(night?'浅色':'深色','night')+b(measure===744?'窄版':'常规版','measure15')+b('−','font15:-1','push')+'<b>'+font+' px</b>'+b('＋','font15:1')+'</div><div class=choice style="font: '+font+'px/1.65 Charter,serif">阅读时留住位置。<br>Keep your place.</div><div class=row><span>玻璃不透明度</span><input id=opacity15 type=range min=58 max=100 value="'+glass+'" aria-label="玻璃不透明度"><small id=glassN>'+glass+'%</small></div>'+[['动效','motion15',motion],['写作时仅更新计数','quiet',quiet15],['空闲时显示摘要','follow',follow15]].map(([s,a,on])=>'<div class=row>'+s+b(on?'已开启':'已关闭',a,'push '+(on?'active':''),s)+'</div>').join('')+'<div class="bar wrap">'+b('切换动效','settings16')+b('撤销本轮试调','resetLook')+b('完成','close','push primary')+'</div>','prefs')
 $('opacity15').oninput=e=>{glass=+e.target.value;$('glassN').textContent=glass+'%';look15()}
}
const demoNames=['版本对照','后台接力','来源链','时间轴','成员动作','写作保护','分支对照','阅读材质','跨会话暂存']
const which15=[0,4,1,1,0,0,3,3,3,3,2,4,8,7,4,7,7,8,4,4,4,7,1,3,7,3,2,5,3,3,7,8,4,2,7,5,2,7,2,4,8,1,5,7,3,7,0]
function lab15(){
 modal('作品与实操','<p class=fine>47 件探索作品及两份补充。每条「试用」跳到对应的 Alma 操作。原型借用交互原则，不复刻作品。</p><input id=refq placeholder="搜索作品、动效或功能…" aria-label="搜索参考"><div class="bar wrap tags15" id=refTypes></div><div id=refitems></div>','refs')
 let filter=-1,all=[...refs,['Inspo archive','9e5hp17Dxu6Any8GVEXsWB','补充','从星图切网格和日历，再点索引里的标签。','同一批会话在三个布局之间连续移动，索引可独立抽出。'],['Starlings over the marsh at dusk','N7MJ111aMbFudWgi7XGvEk','补充','移动指针并点击，观察群体和倒影的连续变化。','只让相关成员响应，不加入场景装饰。']]
 function draw(){
  $('refTypes').innerHTML=['全部',...demoNames].map((x,i)=>'<button data-type="'+(i-1)+'" class="'+(filter===i-1?'active':'')+'">'+x+'</button>').join('')
  $('refitems').innerHTML=all.map(([name,id,tag,op,use,part],i)=>{let j=[...which15,8,4][i];return (filter<0||filter===j)&&[name,tag,op,use,demoNames[j]].join(' ').toLowerCase().includes($('refq').value.toLowerCase())?'<div class=refline><small>'+(i+1)+'　'+tag+(part?' · 部分反馈未确认':'')+'</small><a target=_blank rel=noreferrer href="https://claude.ai/artifact/'+id+'">'+html(name)+' ↗</a><p>'+html(op)+'</p><div class="bar wrap"><small>'+html(use)+'</small>'+b('试用 · '+examples16[i][0],'example16:'+i,'push link15')+'</div></div>':''}).join('')||'没有匹配结果'
 }
 $('refq').oninput=draw;$('refTypes').onclick=e=>{if(e.target.dataset.type){filter=+e.target.dataset.type;draw()}};draw()
}
function guide15(){return hub16();
 modal('九项体验','<p class=fine>本地样例 · 不连接账号，不派真实任务。切换聊天不会清空草稿，可导出为本地工作簿。</p><div class=guideGrid>'+guideItems.map(([title,desc],i)=>'<button data-act="demoGo:'+i+'"><small>0'+(i+1)+'</small><b>'+title+'</b><span>'+desc+'</span></button>').join('')+'</div><div class="bar wrap">'+b('47 + 2 个参考','refs')+b('文件与备份','lead')+b('HUD 3.6 · 星轨','orbit','primary push')+'</div>','guide')
}
function extras15(cmd){if(cmd==='groups'){document.body.classList.remove('mobileOpen');indexOpen();return true}if(cmd==='atlas'){openA();return true}if(atlasOn&&['create','timeline','index'].includes(cmd)){exitA();showPage()}
 const [a,v]=cmd.split(':'),i=Number(v)
 if(a==='demoGo'){dismiss();document.body.classList.remove('mobileOpen');if(hud||atlasOn)leave();if([0,2,3,6].includes(i)&&current.id!==1)route(rooms[0]);doAct(guideItems[i][2]);return true}
 if(['pal','motion15','quiet','follow','font15','measure15','night','resetLook'].includes(a)){
 if(a==='pal')pal=v;if(a==='night')night=!night;if(a==='motion15'){motion=!motion;if(motion&&foldMode16==='still')foldMode16='paper';syncMotion16()};if(a==='quiet')quiet15=!quiet15;if(a==='follow')follow15=!follow15;if(a==='font15')font=Math.max(15,Math.min(22,font+i));if(a==='measure15')measure=measure===744?612:744
 if(a==='resetLook')[pal,night,font,measure,glass,motion,quiet15,follow15,delay15]=baseLook
 look15();prefs15();return true}
 switch(a){
 case 'guide':guide15();break
 case 'mini':mini15();break
 case 'lead':vaultDialog();break
 case 'orbit':dismiss();desk();{let send=()=>{$('hudframe').contentWindow.postMessage({action:'alma14-sample',open:'orbit'},'*')};if(ready14)requestAnimationFrame(send);else $('hudframe').addEventListener('load',send,{once:true})}break
 case 'pair':pair15=i;versions15();break
 case 'compare':compare15=i;versions15();break
 case 'race':stopSample();race(i);break
 case 'playPair':stopSample();race(0);sampleTimeout.push(setTimeout(()=>race(1),vRows[pair15][7]+330));break
 case 'inlineWave':wave15(document.querySelector('.revision15 .waveBar i'),380);break
 case 'takeDiff':{let t=vRows[pair15];dismiss();insert15(t[1]+' · '+t[0]+'　'+t[2]+' → '+t[3]+'。'+t[4])}break
 case 'pinChange':{let t=vRows[pair15];dismiss();stashAdd(t[1]+' · '+t[0],t[2]+' → '+t[3]+'。'+t[4],1,null,'版本',1,t[6])}break
 case 'source':source15();break
 case 'toGraph':dismiss();desk(i);break
 case 'timeline':case 'chap15':timeline15();break
 case 'oldPos':dismiss();if(currentReturn?.id===current.id)read.scrollTop=currentReturn.top;else read.scrollTop=0;break
 case 'att15':modal('本会话附件',(current.id===1?filechip(example,'sample'):'')+current.files.map((f,k)=>filechip(f,k)).join('')+current.sent.map((m,h)=>m.files.map((f,k)=>filechip(f,'s'+h+'-'+k)).join('')).join('')+'<p class=fine>这里只列出当前会话可见的附件。</p>'+b('返回章节','timeline'));break
 case 'hist15':history15();break
 case 'long15':dismiss();route(rooms.find(t=>t.id===14));timeline15();break
 case 'historyRoom':dismiss();route(rooms.find(t=>t.id===i));break
 case 'locate15':locate15(readIndex);break
 case 'saveText':stashAdd(current.sections[i][0],lastQuote||current.sections[i].slice(1).join('\n'),i);break
 case 'stashFile':{let f=current.files[i];if(f)stashAdd(f.name,f.label,0,f,'附件');break}
 case 'stashSample':dismiss();stashAdd(example.name,example.text,0,example,'附件',1);break
 case 'stash':library15();break
 case 'lib':libraryView=i;library15();break
 case 'tag':tag15=v==='all'?'':v;renderLibrary();break
 case 'arrange':positions15.clear();renderLibrary();break
 case 'selectItem':selected15=i;showItem15();break
 case 'itemSource':{let x=selectedItem();dismiss();let t=rooms.find(t=>t.id===x.room);if(t!==current||hud||atlasOn)route(t);jump(x.sec)}break
 case 'pullItem':{let x=selectedItem();dismiss();insert15(x.file?'':x.text,x.file)}break
 case 'deleteItem':{let ix=items15.indexOf(selectedItem()),gone=items15.splice(ix,1)[0];navExtras();renderLibrary();$('detail15').insertAdjacentHTML('beforeend','<div class=bar><small>已移除</small>'+b('撤销移除','undoItem')+'</div>');undoFn=()=>{items15.splice(ix,0,gone);selected15=gone.id;navExtras();renderLibrary()}}break
 case 'undoItem':undoFn?.();undoFn=null;break
 case 'fork':branch15(i);break
 case 'chooseBranch':case 'storeBranch':{let t=drafts15.get(dlg.dataset.branch),text=i?t.b:t.a,sec=+dlg.dataset.branch.split('-')[1];if(!text.trim())return true;dismiss();if(a==='chooseBranch')insert15(text);else stashAdd('方案 '+(i?'B':'A')+' · '+current.sections[sec][0],text,sec,null,'分支')}break
 case 'actors':actorView();break
 case 'actor':actorView(i);break
 case 'demo':dismiss();run15();break
 case 'quietTest':dismiss();if(!current.draft)insert15('我在写下一步，先保留这里的文字。');input.focus();run15();break
 case 'inbox':inboxView();break
 case 'hidePulse':$('pulsebar').hidden=true;break
 case 'openNews':{let m=inbox15[i],t=rooms.find(t=>t.id===m.room);if(!m.read){m.read=true;t.unread=Math.max(0,(t.unread||0)-1)}sideList();updateRun();modal(m.title,'<p>'+html(m.body)+'</p><p class=fine>所属会话　'+html(t.title)+'</p><div class="bar wrap">'+b('全部来稿','inbox')+b('定位原会话','historyRoom:'+t.id)+b('看这一步','step:'+m.step,'primary')+'</div>')}break
 default:return false}
 return true
}
let lastCameraSize='',atlasOn=false,modeA=0,filterA='',termA='',hotA=0,selectedA=0,scaleA=1,axA=0,ayA=0,panA=null,interruptA=false,dimA=false,fromAtlas=false,az,previousA=-1
const savedA=new Map(),cameraA=new Map(),posA=new Map(),cacheA=new Map(),animA=new Map()
const sampleA=[
['派发先后与合流','工作台','三路同层，回稿齐备后再展开汇集节点。',1,24],
['星轨视图与缩放','工作台','保留选中节点，按依赖层次查看上下游。',2,26],
['深色阅读与对比度','阅读','按文字层级调整，不让阴影盖过正文。',3,23],
['中文选区与输入法','阅读','组字中不执行快捷发送。',1,27],
['复核与撤回记录','协作','让首稿和修改意见能互相定位。',4,25],
['小窗回到主会话','协作','拖到边缘吸附，点来源返回主窗。',2,22],
['模型用量核对','协作','一个平台只计一次，未知量保持未知。',4,26],
['附件来源与批注','阅读','摘录、附件和笔记分别管理。',3,24],
['动态反馈节奏','工作台','同一平台的两份回稿分别记录。',3,25],
['九项体验验收','协作','切换会话时逐项检查草稿与滚动位置。',1,27],
['长回复的章节导航','阅读','回看原文后继续往下读。',2,22]]
const rolesA=['工作台','阅读','协作'],shadesA=['#558477','#ac6841','#667da9']
let calMonth=2026*12+11,calLoose=false,calCells=new Map(),calOrder=[],calHover=0,calReady=false,calW=0,calH=0,calY=0,calX=0
const two152=n=>String(n).padStart(2,'0')
function month152(t){if(!t?.stamp)return -1;let d=new Date(t.stamp);return d.getFullYear()*12+d.getMonth()}
function selectedMonth152(t){return month152(t)===calMonth}
function day152(t){return t?.stamp?new Date(t.stamp).getDate():0}
function calLayout152(arr,w,h){
 const yr=Math.floor(calMonth/12),m=calMonth%12,n=new Date(yr,m+1,0).getDate(),offset=(new Date(yr,m,1).getDay()+6)%7,rows=Math.ceil((offset+n)/7)
 const narrow=w<580
 const cw=Math.min((w-(narrow?16:60))/7,(h-62)/rows*1.3,148),ch=Math.max(36,Math.min((h-(narrow?62:83))/rows,cw*1.48))
 const l=(w-cw*7)/2,top=Math.max(59,Math.min(84,(h-ch*rows)/2+20))
 calW=w;calH=h;calCells.clear();calOrder=arr.slice().sort((a,b)=>a.stamp-b.stamp)
 let labels=''
 const dayNames=['一','二','三','四','五','六','日']
 dayNames.forEach((d,i)=>labels+='<span class="cWeek" style="left:'+(l+cw*(i+.5))+'px;top:'+(top-27)+'px">'+d+'</span>')
 for(let i=1;i<=n;i++){
  const j=offset+i-1,x=l+cw*(j%7+.5),y=top+Math.floor(j/7)*ch
  const list=calOrder.filter(t=>day152(t)===i)
  calCells.set(i,{x,y,list})
  labels+='<button class="date152 '+(list.length?'has15':'')+'" data-calday="'+i+'" aria-label="'+(m+1)+'月'+i+'日，'+list.length+'条会话" style="left:'+x+'px;top:'+y+'px"><i></i><span>'+two152(i)+'</span>'+(list.length?'<sup>'+list.length+'</sup>':'')+'</button>'
 }
 const pw=Math.min(narrow?65:102,Math.max(35,cw*.97),Math.max(36,ch*1.04)),ph=pw*1.12
 let spanX=Math.min(cw*5.3,w-pw-40,pw*8.6),spanY=Math.max(0,Math.min(ch*(rows-.45)-ph*.49,h-top-ph-18,spanX*1.14))
 const sx=(w-spanX-pw)/2,sy=top+Math.max(3,(h-top-spanY-ph)*.38)
 calOrder.forEach((t,k)=>{
   const cell=calCells.get(day152(t)),f=calOrder.length===1?.5:k/(calOrder.length-1)
   let ratio=[.92,1,.97,.89,1.01,.95][t.id%6],W=pw*ratio,H=ph*(.87+(t.id*7%9)*.023)
   let x=sx+spanX*f+Math.sin(k*2.38)*pw*.09,y=sy+spanY*f+Math.sin(k*2.3+.5)*ph*.047
   if(calLoose){
     let pile=cell.list.indexOf(t),total=cell.list.length
     W=Math.min(cw*.72,ch*.57);H=Math.min(ch*.67,W*1.09)
     x=cell.x-W*.5+(pile-(total-1)/2)*Math.min(7,cw*.115)
     y=cell.y+Math.min(21,ch*.28)+pile*Math.min(3,ch*.04)
   }
   posA.set(t.id,[x,y,W,H,k])
 })
 const total=calOrder.length
 $('calBar').innerHTML='<button data-month="-1" aria-label="上个月">‹</button><button data-month="now" title="回到示例月份">'+yr+' . '+two152(m+1)+'</button><button data-month="1" aria-label="下个月">›</button><span class="calRule"></span><button data-mode152="pile" aria-pressed="'+(!calLoose)+'">斜叠</button><button data-mode152="dates" aria-pressed="'+calLoose+'">按日</button>'
 $('atcount').textContent=yr+' . '+two152(m+1)+'　'+total+' 个会话'
 $('athint').textContent=calLoose?'点击日期查看当天的全部会话':'按时间从左上到右下 · 悬停展开 · 点日期查找'
 $('atEmpty').hidden=!!arr.length
 if(!arr.length)$('atEmpty').innerHTML='当月没有匹配会话　<button data-month="now">回到示例月</button>'
 return labels
}
function paper152(t,el){
 const [x,y,w,h,k]=posA.get(t.id)
 const colors=['#dbe2ed','#ecd9c1','#e6e6ce','#f0e0db','#d7e5de','#ebe7df','#cddce7','#ecdfc5','#e6d7cb','#d2dfd6','#e1deeb','#d2e1e1','#e6d6c2','#283f4b']
 el.style.setProperty('--sheetW',w+'px');el.style.setProperty('--sheetH',h+'px')
 el.style.setProperty('--sheetColor',colors[k%colors.length]);el.style.setProperty('--sheetText',k%14===13?'#fffaf0':'#303636')
 el.style.setProperty('--paperN',k+1);el.style.setProperty('--step',Math.min(w/86,h/100))
 el.setAttribute('aria-label',t.title+' · '+t.date+' · '+models[(t.person||1)-1])
 el.innerHTML='<span class="print152"><span class="folio152">'+img(t.person||1)+'<small>'+two152(day152(t))+'</small></span><b>'+html(t.title)+'</b><em>'+html(t.tag||'协作')+'　/　'+String(t.id).padStart(2,'0')+'</em></span>'
 el.title=t.date+' · '+t.title
 el.onpointerenter=()=>lift152(t.id);el.onpointerleave=()=>lift152(0)
 el.onfocus=()=>{if(el.matches(':focus-visible'))lift152(t.id)};el.onblur=()=>lift152(0)
}
function lift152(id){
 if(modeA!==2||panA||lastFlight16)return
 calHover=id;let t=byRoom15(id),d=day152(t)
 document.querySelectorAll('.date152').forEach(el=>el.classList.toggle('currentDay',+el.dataset.calday===d))
 calOrder.forEach((z,i)=>{
  let el=cacheA.get(z.id);if(!el)return
  let distance=i-(posA.get(id)?.[4]??-100)
  el.classList.toggle('lift152',id===z.id)
  let shift=(!calLoose&&id&&distance&&Math.abs(distance)<4)?Math.sign(distance)*(4-Math.abs(distance))*3:0
  el.style.setProperty('--fan',shift+'px')
 })
 $('calTip').hidden=!id
 if(id)$('calTip').textContent=t.date+'　'+t.title+' · '+models[(t.person||1)-1]
}
function dayPanel152(day){
 const cell=calCells.get(day);if(!cell)return
 pickA(0);let host=$('atpick');host.hidden=false
 host.innerHTML='<div class=bar><strong>'+(calMonth%12+1)+' 月 '+day+' 日</strong><small>'+cell.list.length+' 条</small><button class=push data-at=close aria-label="关闭预览">×</button></div>'+(cell.list.map(t=>'<button class="wide dayItem" data-cid="'+t.id+'">'+img(t.person||1)+'<b>'+html(t.title)+'</b><small class=push>'+new Date(t.stamp).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})+'</small></button>').join('')||'<p>当天没有匹配的会话。</p>')
 animate(host)
}
function initCal152(){
 $('atfield').insertAdjacentHTML('beforeend','<div id=calBar></div><small id=calTip hidden></small>')
 $('atlas15').addEventListener('click',e=>{
  if(modeA!==2)return
  let ctrl=e.target.closest('[data-month],[data-mode152],[data-calday],[data-cid]')
  if(!ctrl)return
  if(ctrl.dataset.calday){dayPanel152(+ctrl.dataset.calday);return}
  if(ctrl.dataset.cid){pickA(+ctrl.dataset.cid);return}
  if(ctrl.dataset.month){if(ctrl.dataset.month==='now'&&!calOrder.length){groupFilter=0;filterA='';termA=$('atq').value=''}calMonth=ctrl.dataset.month==='now'?2026*12+11:calMonth+Number(ctrl.dataset.month);pickA(0)}
  if(ctrl.dataset.mode152)calLoose=ctrl.dataset.mode152==='dates'
  layoutA(true)
 })
 $('atlabels').addEventListener('pointerover',e=>{let x=e.target.closest('[data-calday]');if(x&&modeA===2){let ids=calCells.get(+x.dataset.calday)?.list||[];for(let t of ids)cacheA.get(t.id)?.classList.add('matched152')}})
 $('atlabels').addEventListener('pointerout',e=>{if(modeA===2&&e.target.closest('[data-calday]'))document.querySelectorAll('.matched152').forEach(el=>el.classList.remove('matched152'))})
}

function setupA(){
 rooms[0].sections[0]=['回稿到了，先让你写完','三份意见都想保住你的阅读位置，分歧在于什么时候展开新稿。','打字时只更新未读数。想知道谁改了意见，点下面这条修订就能对照两稿。']
 const ids=[['协作',1,27],['工作台',3,26],['阅读',1,25]]
 rooms.forEach((t,i)=>{[t.tag,t.person,t.day]=ids[i]})
 sampleA.forEach(([title,tag,desc,p,day])=>{
  const t=thread(++serial,title,'回顾这项设计，留下还需要验证的地方。',[[title,desc],['回到工作现场','这条会话是独立样例。可以修改分支、暂存段落，或从 HUD 会话中再次找到它。']])
  Object.assign(t,{tag,person:p,day});rooms.push(t)
 })
 $('atq').oninput=()=>{termA=$('atq').value.trim().toLowerCase();layoutA(true)}
 $('atclear').onclick=()=>{groupFilter=0;filterA='';termA=$('atq').value='';layoutA(true)}
 $('atlas15').onclick=e=>{let el=e.target.closest('[data-at]');if(!el)return;let a=el.dataset.at
 if(a==='home'&&modeA===2){cameraA.delete(lastCameraSize);layoutA(true);return}
 if(a==='home'){savedA.clear();cameraA.delete(lastCameraSize);layoutA(true);return}
 if(a==='clear')return $('atclear').click()
 if(a==='fit')return fitA()
 if(a==='minus'||a==='plus')return zoomA(a==='minus'?.82:1.2)
 if(a.startsWith('view')){changeA(+a.slice(4));return}
 if(a.startsWith('tag:')){filterA=filterA===a.slice(4)?'':a.slice(4);layoutA(true);return}
 if(a==='close'){pickA(0);return}
 if(a==='open'){let t=rooms.find(t=>t.id===selectedA);if(t)turnPage16(1,()=>{fromAtlas=true;route(t,false);$('back').disabled=false});return}
 if(a==='mark'){let t=rooms.find(t=>t.id===selectedA);if(t){t.mark=+!t.mark;sideList();layoutA(true);if(matchesA(t))pickA(t.id)}return}
 if(a==='keep'){let t=rooms.find(t=>t.id===selectedA);if(t)stashAdd(t.title,t.sections[0]?.[1]||t.q||t.title,0,null,'会话',t.id);return}
 }
 rooms.forEach((x,i)=>{x.stamp=+new Date(2026,11,x.day,9+i%9,i*7%60);x.date=new Date(x.stamp).toLocaleDateString('zh-CN',{month:'numeric',day:'numeric'})})
 let field=$('plane')
 document.addEventListener('keydown',e=>{if(atlasOn&&!dlg.open&&!panelG&&$('gWindow').hidden&&e.key==='Escape'){if(selectedA)pickA(0);else if(filterA||termA||groupFilter)$('atclear').click();else leave()}})
 rooms.find(t=>t.id===14).sections.push(...Array.from({length:12},(_,i)=>[guideItems[i%9][0]+' · 第 '+(i+2)+' 轮',guideItems[i%9][1],steps[i%9][2]]))
 
 field.addEventListener('wheel',e=>{e.preventDefault();let r=field.getBoundingClientRect();if(((modeA===0&&field.clientWidth>=545)||modeA===2||e.ctrlKey||e.metaKey)&&!e.shiftKey)zoomA(Math.exp(-Math.max(-70,Math.min(e.deltaY,70))*.004),e.clientX-r.left,e.clientY-r.top);else{axA-=e.deltaX;ayA-=e.deltaY;camera(false)}},{passive:false})
 const pts=new Map();let pinch=0
 field.onpointerdown=e=>{
 if(e.button!==0||e.target.closest('button[data-at],button[data-calday]'))return
 pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===2){let [a,b]=pts.values();pinch=Math.hypot(a[0]-b[0],a[1]-b[1]);panA=null;field.setPointerCapture(e.pointerId);return}
 let card=e.target.closest('[data-chat]');let id=card?+card.dataset.chat:null
 let q=posA.get(id);panA={id,el:card,origin:q?[...q]:null,x:e.clientX,y:e.clientY,tx:axA,ty:ayA,moved:false};field.setPointerCapture(e.pointerId)
 }
 field.onpointermove=e=>{
 if(!pts.has(e.pointerId))return
 pts.set(e.pointerId,[e.clientX,e.clientY])
 if(pts.size===2){let [a,b]=pts.values(),d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch>0)zoomA(d/pinch);pinch=d;return}
 if(!panA)return
 const p=panA,dx=e.clientX-p.x,dy=e.clientY-p.y;if(Math.hypot(dx,dy)<5&&!p.moved)return
 p.moved=true
 if(p.el&&modeA===0){let q=[p.origin[0]+dx/scaleA,p.origin[1]+dy/scaleA];savedA.set(field.clientWidth<545?p.id+'-small':p.id,q);posA.set(p.id,q);p.el.style.translate=q[0]+'px '+q[1]+'px';p.el.classList.add('movingA');linesA()}
 else{axA=p.tx+dx;ayA=p.ty+dy;camera(false)}
 }
 field.onpointerup=e=>{pts.delete(e.pointerId);let p=panA;panA=null;if(!p)return;p.el?.classList.remove('movingA');if(!p.moved)pickA(p.id===selectedA?0:p.id||0)}
 field.onpointercancel=e=>{pts.delete(e.pointerId);panA?.el?.classList.remove('movingA');panA=null}
 field.onkeydown=e=>{if(e.key==='+'||e.key==='=')zoomA(1.2);if(e.key==='-')zoomA(.83);if(e.key==='0')fitA();if(['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();let ids=[...posA.keys()],k=ids.indexOf(+e.target.dataset.chat||selectedA),d=['ArrowDown','ArrowRight'].includes(e.key)?1:-1;let next=ids[(k+d+ids.length)%ids.length];if(next){let el=cacheA.get(next);el.focus({preventScroll:true});let q=posA.get(next);axA=field.clientWidth/2-(q[0]+90)*scaleA;ayA=field.clientHeight/2-(q[1]+46)*scaleA;camera()}}
 if(e.key==='Enter'&&e.target.dataset.chat){e.preventDefault();pickA(+e.target.dataset.chat)}}
 $('atcards').addEventListener('click',e=>{if(!e.detail&&e.target.closest('[data-chat]'))pickA(+e.target.closest('[data-chat]').dataset.chat)})
 new ResizeObserver(()=>{if(!atlasOn)return;clearTimeout(az);az=setTimeout(()=>{if(!atlasOn||!field.clientWidth||!field.clientHeight)return;const size=[modeA,field.clientWidth,field.clientHeight].join('/');if(size!==lastCameraSize)layoutA(moves16(),true)},90)}).observe(field)
}
function openA(){
 if(!atlasOn){preserve();if(hud){stopWork();hud=false}atlasOn=true;fromAtlas=false}
 document.body.classList.remove('onHud','mobileOpen','focused');document.body.classList.add('onAtlas')
 $('atlas15').hidden=false;$('heading').innerHTML='HUD 会话 <small>本地样例</small>';$('back').disabled=false;$('pulsebar').hidden=true
 sideList();layoutA(false,true)
}
function exitA(){if(!atlasOn)return;if(panelG)closeIndexG();if(!termA&&!filterA&&!groupFilter)cameraA.set(lastCameraSize,[axA,ayA,scaleA]);atlasOn=false;document.body.classList.remove('onAtlas');$('atlas15').hidden=true}
function matchTag(t,f){return !f||[t.tag,models[(t.person||1)-1],t.star?'置顶':'',t.mark?'待确认':'',t.draft||t.files.length?'草稿':'',t.unread?'有新稿':''].includes(f)}
function matchesA(t){return (!groupFilter||getG(groupFilter).ids.includes(t.id))&&matchTag(t,filterA)&&[t.title,t.q,t.tag,models[(t.person||1)-1],...t.sections.flat(),...t.sent.map(m=>m.text)].join(' ').toLowerCase().includes(termA)}
function changeA(i){
 if(i===3){groupAction('index');return}if(panelG)closeIndexG();if(i===modeA)return
 if(!termA&&!filterA&&!groupFilter)cameraA.set(lastCameraSize,[axA,ayA,scaleA]);previousA=modeA;modeA=i;layoutA(true,true)
}
function camera(smooth=true){
 const a=[...posA.values()],f=$('plane')
 if(a.length){const x=a.map(p=>p[0]),y=a.map(p=>p[1]);axA=Math.min(f.clientWidth-66-Math.min(...x)*scaleA,Math.max(66-(Math.max(...x)+181)*scaleA,axA));ayA=Math.min(f.clientHeight-60-Math.min(...y)*scaleA,Math.max(60-(Math.max(...y)+93)*scaleA,ayA))}
 
 const w=$('world15');w.style.transition=smooth&&motion?'transform .52s cubic-bezier(.2,.74,.18,1)':'none'
 w.style.transform='translate3d('+axA+'px,'+ayA+'px,0) scale('+scaleA+')';$('atzoom').textContent=Math.round(100*scaleA)+'%'
}
function zoomA(f,x=$('plane').clientWidth/2,y=$('plane').clientHeight/2){let z=Math.max(.27,Math.min(2.3,scaleA*f));axA=x-(x-axA)*z/scaleA;ayA=y-(y-ayA)*z/scaleA;scaleA=z;camera(false)}
function fitA(){if(modeA===2){cameraA.delete(lastCameraSize);layoutA(true);return}
 let a=[...posA.values()];if(!a.length)return;let X=a.map(p=>p[0]),Y=a.map(p=>p[1]),l=Math.min(...X)-14,t=Math.min(...Y)-32,r=Math.max(...X)+194,b=Math.max(...Y)+112
 let w=$('plane').clientWidth,h=$('plane').clientHeight;scaleA=Math.min(1,w/(r-l),h/(b-t));axA=(w-(l+r)*scaleA)/2;ayA=(h-(t+b)*scaleA)/2;camera()
}
let tagPosA=[]
function linesA(){
 let svg=$('threads15');if(modeA!==0){svg.innerHTML='';return}
 let paths=''
 tagPosA.forEach(([tag,x,y],j)=>{for(let [id,[l,t]] of posA){let item=rooms.find(t=>t.id===id);if((item.tag||'协作')!==tag)continue;paths+='<path data-path="'+id+'" d="M'+x+' '+y+' Q'+x+' '+(t+44)+' '+(l+88)+' '+(t+44)+'" stroke="'+shadesA[j]+'"/>'}})
 svg.innerHTML=paths
}
function traceA(tag,id){if(modeA===2||lastFlight16)return;
 if(panA)return
 for(let [k,el] of cacheA){let related=!tag||el.dataset.tag===tag
 el.classList.toggle('quietA',!related);el.classList.toggle('nearA',!!tag&&related&&k!==id)}
 for(let line of $('threads15').children)line.classList.toggle('lineActive',!!tag&&cacheA.get(+line.dataset.path)?.dataset.tag===tag)
}
function pickA(id){
 selectedA=id;let p=$('atpick'),t=rooms.find(x=>x.id===id)
 for(let [k,el] of cacheA)el.classList.toggle('selectA',k===id)
 if(!t){p.hidden=true;return}
 p.hidden=false;p.innerHTML='<div class=bar>'+img(t.person||1)+'<b>'+html(t.title)+'</b>'+b(icon('x'),'close','push','关闭预览').replace('data-act','data-at')+'</div><p>'+html(t.sections[0]?.[1]||t.sent.at(-1)?.text||'新会话')+'</p><small>'+html(t.tag||'协作')+'　·　'+(t.date||'未知日期')+'　·　'+(t.draft?'有草稿':'本地样例')+'</small><div class="bar wrap"><button data-at=mark>'+(t.mark?'移除待确认':'待确认')+'</button><button data-at=keep>暂存</button><button class="push primary" data-at=open>进入会话 ↗</button></div>';if(modeA===2)p.insertAdjacentHTML('beforeend','<button class="wide dayItem" data-calday="'+day152(t)+'">同日会话 · '+(calCells.get(day152(t))?.list.length||1)+' 条　↗</button>');animate(p)
}
function layoutA(flight=true,restore=false){
 if(!atlasOn)return
 let namesA=['星图','网格','日历','索引']
 document.querySelector('.atTabs').innerHTML=namesA.map((n,i)=>'<button data-at="view'+i+'" aria-pressed="'+(modeA===i)+'"><i></i>'+n+'</button>').join('')
 let shown=rooms.filter(matchesA).filter(t=>modeA!==2||selectedMonth152(t)),field=$('plane'),panel=$('atindex'),tags=[...rolesA,...models,'待确认','有新稿','置顶','草稿']
 if(modeA!==2)$('atEmpty').innerHTML='没有匹配的会话<button data-at=clear>清除筛选</button>'
 $('calTip').hidden=true
 let before152=captured16(field)
 $('atfield').dataset.layout=modeA
 panel.hidden=modeA!==3
 panel.innerHTML='<div class=bar><strong>标签索引</strong><button data-at=clear class=push>清空</button></div>'+tags.map((t,i)=>'<button class="wide '+(filterA===t?'active':'')+'" data-at="tag:'+t+'">'+t+'<small class=push>'+rooms.filter(x=>matchTag(x,t)).length+'</small></button>').join('')
 $('atcount').textContent=shown.length+' / '+rooms.length+' 个会话'+(filterA?' · '+filterA:'')
 $('athint').textContent=['虚线表示主题归类 · 拖动整理 · 滚动缩放','按日期排列 · 滚动浏览','按会话日期归档 · 滚动浏览','按标签查找 · 点选预览'][modeA]
 $('atclear').hidden=!termA&&!filterA&&!groupFilter;if(groupFilter)$('atcount').textContent=shown.length+' 条 · '+getG(groupFilter).name;paintIndexBtn();$('atEmpty').hidden=!!shown.length
 let W=field.clientWidth,H=field.clientHeight;if(!W||!H)return
 let mini=W<545,cols=Math.max(2,Math.min(5,Math.floor(W/189))),sx=Math.max(192,Math.min(222,(W-16)/cols)),sy=111
 let scale=Math.min(1,(W-13)/(cols*sx))
 if(modeA===0){scale=Math.min(1,Math.max(.52,Math.min((W-24)/1130,(H-16)/635)));if(mini)scale=.75}
 let before=before152
 let arr=shown.slice().sort((a,b)=>(b.stamp||0)-(a.stamp||0)||a.id-b.id)
 posA.clear();tagPosA=[];let heads=''
 const head=(s,x,y,tag='')=>{heads+='<button '+(tag?'data-at="tag:'+tag+'"':'disabled')+' class="topicA" style="left:'+x+'px;top:'+y+'px">'+html(s)+'</button>'}
 let tx=0,ty=0
 if(modeA===0){
   const anchors=[[236,138],[829,130],[548,410]]
   const offset=[[-202,-110],[2,-121],[98,18],[-146,46],[67,127],[-230,144]]
   if(mini&&!termA&&!filterA&&!groupFilter){
     scale=Math.min(.92,(W-16)/431)
     let y=16
     rolesA.forEach((tag,j)=>{
       const q=arr.filter(t=>(t.tag||'协作')===tag),ax=215,ay=y+121,flank=[[9,18],[239,0],[24,155],[222,136],[125,258]]
       head(tag+' · '+q.length,ax-36,ay-5,tag);tagPosA.push([tag,ax,ay+6])
       q.forEach((t,i)=>{let [dx,dy]=flank[i]||[14+(i%2)*198,366+Math.floor((i-5)/2)*109];posA.set(t.id,savedA.get(t.id+'-small')||[dx,y+dy])})
       y+=q.length>4?379:283
       if(q.length>5)y+=Math.ceil((q.length-5)/2)*109
     });tx=(W-431*scale)/2
   }else if(termA||filterA||groupFilter||arr.length>14){
     let y=36
     rolesA.forEach((tag,j)=>{let q=arr.filter(t=>(t.tag||'协作')===tag);if(!q.length)return
      let c=mini?Math.min(2,q.length):Math.max(1,Math.min(q.length,Math.floor(W/(scale*196))));let x0=(W/scale-c*196)/2;head(tag+'  ·  '+q.length,x0+5,y-29,tag);tagPosA.push([tag,x0+39,y-15])
      q.forEach((t,i)=>posA.set(t.id,[x0+(i%c)*196+6,y+Math.floor(i/c)*111+(i%2)*11]));y+=Math.ceil(q.length/c)*111+43
     })
   }else{
    rolesA.forEach((tag,j)=>{let [x,y]=anchors[j],q=arr.filter(t=>(t.tag||'协作')===tag);tagPosA.push([tag,x,y]);head(tag+' · '+q.length,x-39,y-12,tag)
    q.forEach((t,i)=>{let o=offset[i]||[(i%3-1)*199,248+Math.floor((i-6)/3)*105];posA.set(t.id,savedA.get(t.id)||[x+o[0],y+o[1]])})})
    tx=(W-1140*scale)/2;ty=Math.max(5,(H-627*scale)/2)
   }
 }else if(modeA===2){
   heads=calLayout152(arr,W,H);scale=1;tx=ty=0;arr=calOrder
 }else{
  tx=(W-cols*sx*scale)/2
  if(modeA===3)arr.sort((a,b)=>a.title.localeCompare(b.title,'zh'))
  arr.forEach((t,i)=>posA.set(t.id,[i%cols*sx+6,18+Math.floor(i/cols)*sy]))
 }
 lastCameraSize=[modeA,W,H].join('/');if(restore&&cameraA.has(lastCameraSize)&&!termA&&!filterA&&!groupFilter)[tx,ty,scale]=cameraA.get(lastCameraSize)
 axA=tx;ayA=ty;scaleA=scale;camera(false)
 $('atlabels').innerHTML=heads
 $('atlabels').querySelectorAll('[data-at]').forEach(el=>{el.onpointerenter=()=>traceA(el.dataset.at.slice(4));el.onpointerleave=()=>traceA('')})
 for(let [k,el] of cacheA){animA.get(k)?.cancel();el.hidden=!posA.has(k)}
 for(let [i,t] of arr.entries()){
  let el=cacheA.get(t.id)
  if(!el){
   el=document.createElement('button');el.className='chatA';el.dataset.chat=t.id;el.dataset.tag=t.tag||'协作'
   $('atcards').append(el);cacheA.set(t.id,el)
   el.onpointerenter=()=>traceA(el.dataset.tag,t.id);el.onfocus=()=>{if(el.matches(':focus-visible'))traceA(el.dataset.tag,t.id)};el.onblur=()=>traceA('');el.onpointerleave=()=>traceA('');el.ondblclick=()=>turnPage16(1,()=>{fromAtlas=true;route(t,false);$('back').disabled=false});
  }
  let col=shadesA[Math.max(0,rolesA.indexOf(el.dataset.tag))],pt=posA.get(t.id)
  el.hidden=false;el.style.setProperty('--tone',col);el.style.translate=pt[0]+'px '+pt[1]+'px'
  el.innerHTML='<span class=bar>'+img(t.person||1)+'<small>'+el.dataset.tag+'</small><small class=push>'+(t.date||'未知日期')+'</small></span><strong>'+html(t.title)+'</strong><span class=bar><i></i><small>'+html(t.unread?t.unread+' 份新稿':t.draft?'草稿':t.mark?'待确认':models[(t.person||1)-1])+'</small><em class=push>('+String(t.id).padStart(2,'0')+')</em></span>'
  if(modeA===2){paper152(t,el)}else{
   el.removeAttribute('aria-label');el.removeAttribute('title');el.classList.remove('lift152','matched152')
   el.onpointerenter=()=>traceA(el.dataset.tag,t.id);el.onfocus=()=>{if(el.matches(':focus-visible'))traceA(el.dataset.tag,t.id)};el.onblur=()=>traceA('');el.onpointerleave=()=>traceA('')
  }
 }
 if(flight)glide16(arr,before,scale)
 linesA();traceA('');if(!posA.has(selectedA))pickA(0);else if(selectedA)pickA(selectedA)
}
window.addEventListener('message',e=>{if(e.source===$('hudframe').contentWindow&&e.data?.action==='sessionAtlas15'&&hud)turnPage16(-1,openA)})

function init15(){setupA();
 $('heading').insertAdjacentHTML('afterend',b(icon('compass')+'体验导览','guide','tour15'))
 $('model').insertAdjacentHTML('afterend',b(icon('side'),'mini','miniLauncher','迷你会话'))
 $('model').title='点选模型，或向上拖出迷你会话'
 let pt=null,noMenu=false
 $('model').onpointerdown=e=>{pt=e.clientY;noMenu=false;$('model').setPointerCapture(e.pointerId)}
 $('model').onpointermove=e=>{if(pt!==null&&pt-e.clientY>26){pt=null;noMenu=true;if(!$('miniPanel15'))mini15()}}
 $('model').onpointerup=$('model').onpointercancel=()=>pt=null
 $('model').addEventListener('click',e=>{if(noMenu){noMenu=false;e.stopPropagation()}})
 document.addEventListener('dragstart',e=>{let h=e.target.closest('[data-capture]');if(!h)return;drag15=h.dataset.capture;e.dataTransfer.setData('text/plain',h.textContent);$('dockTarget').hidden=false})
 document.addEventListener('dragend',()=>{$('dockTarget').hidden=true;drag15=null})
 for(let x of [$('dockTarget'),$('stashSide')]){x.ondragover=e=>{if(drag15!==null)e.preventDefault()};x.ondrop=e=>{if(drag15===null)return;e.preventDefault();e.stopPropagation();doAct(drag15==='file'?'stashSample':'saveText:'+drag15);$('dockTarget').hidden=true;drag15=null}}
 document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key==='j'&&!e.isComposing){e.preventDefault();library15()}})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSample()})
 try{let saved=JSON.parse(sessionStorage.getItem('studio-view'));if(saved)[pal,night,font,measure,glass,motion,quiet15,follow15,delay15]=saved}catch{}
 look15()
}

const rawG=%%SAMPLE%%
const groups15=[
 {id:1,name:'Alma × HUD 交互评审',project:'Alma Studio',date:'12 月 27 日',ids:[1,2,8,12,13],desc:'首稿、交叉评议与裁定',real:true},
 {id:2,name:'会话切换与输入保护',project:'Alma Studio',date:'12 月 27 日',ids:[1,3,7],desc:'草稿、输入法与选区'},
 {id:3,name:'模型用量与小窗联看',project:'Alma Studio',date:'12 月 26 日',ids:[9,10],desc:'窗口与平台用量'},
 {id:4,name:'派发逻辑与星轨',project:'工作台',date:'12 月 26 日',ids:[2,4,5,12],desc:'任务拓扑与多路合流'},
 {id:5,name:'书页和长回复',project:'阅读体验',date:'12 月 25 日',ids:[3,6,11,14],desc:'附件与章节定位'},
 {id:6,name:'验收与未决项',project:'工作台',date:'12 月 27 日',ids:[8,13],desc:'待确认事项与验收结果'}]
const byRoom15=id=>rooms.find(t=>t.id===id),getG=id=>groups15.find(g=>g.id===id)
let panelG=false,freeG=false,groupFilter=0,currentG=0,groupTab=0,groupMode=0,groupQuery='',groupScroll={},groupMemo={},foldedG=new Set(),dragG=null,groupClickStop=false,spotG=null
const gBtn=(txt,op,cls='',tip='')=>'<button data-g="'+op+'" class="'+cls+'" '+(tip?'title="'+tip+'" aria-label="'+tip+'"':'')+'>'+txt+'</button>'
const handleG='<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">'+[3,8,13].map(y=>'<circle cx="5" cy="'+y+'" r="1.2"/><circle cx="11" cy="'+y+'" r="1.2"/>').join('')+'</svg>'
function gRecords(g){
 if(g.real)return [['draft-06',1,'主持首稿'],['draft-00',2,'独立方案'],['draft-04',4,'独立方案'],['draft-02',3,'独立方案'],['draft-05',4,'交叉评议'],['draft-01',2,'交叉评议'],['draft-03',3,'交叉评议'],['draft-07',1,'裁定']].map(([id,m,kind],i)=>({text:rawG[id].replaceAll('**','').replaceAll('`',''),m,kind,id,step:[0,1,2,3,5,6,7,8][i]}))
 return g.ids.map(k=>{const t=byRoom15(k);return {m:t.person,kind:t.title,text:t.sections[0][1],room:k}})
}
function groupOff(){if(!panelG)return;panelG=false;$('groupDrawer').hidden=true;document.body.classList.remove('showIndex15');paintIndexBtn();if(atlasOn)layoutA(false,true)}
function paintIndexBtn(){document.querySelectorAll('[data-at^="view"]').forEach((el,k)=>{el.setAttribute('aria-pressed',String(k===(panelG?3:modeA)))})
 let x=document.querySelector('[data-at="view3"]');if(x){x.setAttribute('aria-pressed',String(panelG));x.setAttribute('aria-expanded',String(panelG))}}
function indexOpen(focus=false){
 if(!atlasOn)openA()
 if(freeG&&!$('gWindow').hidden)hideWindowG();panelG=true;$('groupDrawer').hidden=false;document.body.classList.add('showIndex15')
 $('gSearch').value=groupQuery;drawGroups();paintIndexBtn();layoutA(false,true)
 if(focus)$('gSearch').focus({preventScroll:true})
}
function setGroupFilter(id){
 groupFilter=id;filterA='';termA=$('atq').value='';pickA(0);layoutA(true)
 drawGroups();$('atclear').hidden=!groupFilter
}
function drawGroups(){
 let div=$('gList'),origTop=div.scrollTop
 $('gNav').innerHTML=['群聊','成员','标签'].map((t,i)=>gBtn(t,'tab:'+i,groupTab===i?'current':'')).join('')
 $('gModes').hidden=groupTab!==0
 $('gModes').innerHTML=['按项目','按日期','待确认'].map((t,i)=>gBtn(t,'mode:'+i,groupMode===i?'sel':'')).join('')
 $('gSearch').placeholder=['搜索群名、项目或成员','查找成员','查找标签'][groupTab]
 let q=groupQuery.toLowerCase().trim(),out=''
 if(groupTab!==0){
  let terms=groupTab===1?models:[...rolesA,'待确认','有新稿','置顶','草稿']
  out='<p class=gMeta>'+(groupTab===1?'会话成员':'会话标签')+'</p><div class=gChips>'+terms.filter(t=>t.toLowerCase().includes(q)).map((t,i)=>gBtn((groupTab===1?img(models.indexOf(t)+1):'')+t+' <sup>'+rooms.filter(r=>matchTag(r,t)).length+'</sup>','filter:'+t,filterA===t?'sel':'')).join('')+'</div>'
 }else{
  let list=groups15.filter(g=>[g.name,g.project,g.desc,...g.ids.map(k=>byRoom15(k).title),...gRecords(g).map(r=>models[r.m-1])].join(' ').toLowerCase().includes(q)&&(groupMode!==2||g.ids.some(k=>byRoom15(k).mark)))
  let keys=Array.from(new Set(list.map(g=>groupMode===1?g.date:g.project)))
  if(groupMode===1)keys.sort((a,b)=>b.localeCompare(a))
  for(let key of keys){
   let children=list.filter(g=>(groupMode===1?g.date:g.project)===key)
   out+='<div class="group15">'+gBtn('<span>'+key+'</span><small>'+children.length+'</small><em class=push>'+(foldedG.has(key)?'＋':'−')+'</em>','fold:'+key,'gSection')
   if(!foldedG.has(key))for(let g of children){
    let r=gRecords(g),unread=g.ids.reduce((a,k)=>a+(byRoom15(k).unread||0),0),waiting=g.ids.filter(k=>byRoom15(k).mark).length
    out+='<div class="gRow '+(groupFilter===g.id?'gHit':'')+'" data-gr="'+g.id+'">'+gBtn(handleG,'grab:'+g.id,'gDrag','拖出此群聊')+gBtn('<span>'+html(g.name)+' <sup>'+r.length+'</sup></span><small>'+(g.real?'示例记录':'示例')+' · '+g.ids.length+' 条会话'+(waiting?' · '+waiting+' 待确认':'')+(unread?' · '+unread+' 未读':'')+'</small>','read:'+g.id,'gName')+gBtn(icon('arrow'),'float:'+g.id,'gOpen','抽出'+g.name)+'</div>'
   }
   out+='</div>'
  }
 }
 div.innerHTML=out||'<p class=fine>没有匹配的群聊，试试成员名。</p>';div.scrollTop=origTop
 $('gFoot').innerHTML=(groupFilter||filterA?gBtn('查看全部会话','all','link15'):('<small>'+groups15.length+' 个任务群聊 · 本机预览</small>'))+gBtn('抽出目录 ↗','pop','push')
}
function saveG(){let box=$('gBody');if(!box||$('gWindow').hidden)return;groupScroll[currentG]=box.scrollTop;let m=$('gNote');if(m)groupMemo[currentG]=m.value}
function setFloatG(x,y){
 let f=$('gWindow');let w=f.offsetWidth,h=f.offsetHeight
 f.style.top=Math.max(7,Math.min(innerHeight-h-7,y))+'px';f.style.left=Math.max(7,Math.min(innerWidth-w-7,x))+'px';f.style.right=f.style.bottom='auto'
}
function drawWindowG(id,free=true,x=null,y=null){
 let f=$('gWindow'),old=f.getBoundingClientRect()
 saveG();let g=getG(id);currentG=id;freeG=free;f.hidden=false;f.classList.toggle('freeG',free)
 let title=g?g.name:'群聊索引',head='<div class="bar gHandle">'+gBtn(icon('back'),'directory','','回到群聊目录')+'<b>'+title+'</b><span class=push></span>'+gBtn(free?'放回':'抽出 ↗',free?'dock':'pop','gAction')+gBtn(icon('x'),'hideWin','','关闭群聊窗口')+'</div>'
 let text=''
 if(g){
  text='<div class="bar gCaption"><span>'+(g.real?'示例讨论':'示例分组')+' · '+gRecords(g).length+' 条</span>'+gBtn('定位会话','trace','push')+'</div>'
  text+='<div id=gBody>'+gRecords(g).map((r,i)=>'<article class=messageG>'+img(r.m)+'<div><div class="bar"><b>'+models[r.m-1]+'</b><small>'+html(r.kind)+'</small></div><p>'+html(r.text)+'</p><div class="bar">'+gBtn('暂存','clip:'+i)+gBtn('引用到笔记','cite:'+i)+(r.room?gBtn('打开会话','jump:'+r.room):gBtn('思维流 ↗','graph:'+r.step))+'</div></div></article>').join('')+'</div><textarea aria-label="此群私人笔记" id=gNote rows=2 placeholder="本地私人笔记，不发给成员">'+html(groupMemo[id]||'')+'</textarea>'
 }else{
  text='<div id=gBody class=gPopList><small>点击群名阅读，拖动标题栏移动。</small>'+groups15.map(g=>gBtn(html(g.name)+'<small class=push>'+gRecords(g).length+'</small>','choose:'+g.id,'wide')).join('')+'</div>'
 }
 f.innerHTML=head+text
 $('groupDrawer').classList.toggle('gCovered',!free)
 if(!free){$('atfield').append(f);f.style.cssText='';}
 
 else{document.body.append(f);f.style.cssText='';setFloatG(x??(old.width&&old.x>0&&old.x!==$('groupDrawer').getBoundingClientRect().x?old.x:innerWidth-f.offsetWidth-22),y??(old.height&&old.y>0?old.y:78))}
 $('gBody').scrollTop=groupScroll[id]||0
 if($('gNote'))$('gNote').oninput=e=>groupMemo[currentG]=e.target.value
 if(moves16())f.animate([{opacity:.95,transform:free?'scale(.975) translateY(8px)':'translateX(-13px)'},{opacity:1,transform:'none'}],{duration:220,easing:'ease-out'})
}
function hideWindowG(){saveG();$('groupDrawer').classList.remove('gCovered');$('gWindow').hidden=true;freeG=false}
function closeIndexG(){if(!freeG)hideWindowG();groupOff()}
function groupAction(s){
 let [a,k]=s.split(':'),i=+k
 if(a==='index'){if(!atlasOn)openA();if(panelG)closeIndexG();else indexOpen();return}
 if(a==='hide'){closeIndexG();return}
 if(a==='tab'){groupTab=i;groupQuery=$('gSearch').value='';drawGroups();return}
 if(a==='fold'){foldedG.has(k)?foldedG.delete(k):foldedG.add(k);drawGroups();return}
 if(a==='mode'){groupMode=i;drawGroups();return}
 if(a==='all'){setGroupFilter(0);return}
 if(a==='filter'){groupFilter=0;filterA=filterA===k?'':k;layoutA(true);drawGroups();return}
 if(a==='read'||a==='float'||a==='grab'){setGroupFilter(i);drawWindowG(i,a!=='read');if(a!=='read')groupOff();return}
 if(a==='hideWin'){if(freeG)genie16($('gWindow'),atlasOn?document.querySelector('[data-at=view3]'):$('model'));hideWindowG();return}
 if(a==='pop'){drawWindowG($('gWindow').hidden?0:currentG,true);groupOff();return}
 if(a==='directory'){if(freeG){drawWindowG(0,true)}else{hideWindowG();indexOpen()}return}
 if(a==='dock'){let g=currentG;if(freeG)genie16($('gWindow'),atlasOn?document.querySelector('[data-at=view3]'):$('model'));hideWindowG();indexOpen();if(g)drawWindowG(g,false);return}
 if(a==='choose'){drawWindowG(i,true);if(atlasOn)setGroupFilter(i);return}
 if(a==='trace'){if(!atlasOn)openA();setGroupFilter(currentG);if(!freeG){hideWindowG();groupOff()}else if(small())hideWindowG();return}
 if(a==='jump'||a==='graph'){if(!freeG||small())hideWindowG();groupOff();if(a==='jump')route(byRoom15(i));else desk(i);return}
 let rec=gRecords(getG(currentG))[i]
 if(a==='clip'){stashAdd(rec.kind+' · '+models[rec.m-1],rec.text,0,null,'群聊',rec.room||1,rec.step);return}
 if(a==='cite'){let input=$('gNote');input.value+=(input.value?'\n':'')+models[rec.m-1]+'　'+rec.text;groupMemo[currentG]=input.value;input.focus();return}
}
function installGroups(){
 document.body.insertAdjacentHTML('beforeend','<section id=gWindow hidden aria-label="独立群聊"></section><div id=gGhost hidden></div>')
 $('gSearch').oninput=e=>{groupQuery=e.target.value;drawGroups()}
 document.addEventListener('click',e=>{
  const ctrl=e.target.closest('[data-g]');if(!ctrl)return
  if(groupClickStop&&e.detail){groupClickStop=false;return}
  groupAction(ctrl.dataset.g)
 })
 document.addEventListener('keydown',e=>{
  if(dlg.open||e.isComposing||e.key!=='Escape')return
  if(dragG){dragG=null;$('gGhost').hidden=true;e.stopImmediatePropagation();return}
  if(!$('gWindow').hidden||panelG){e.stopImmediatePropagation();e.preventDefault();if(!$('gWindow').hidden)hideWindowG();else closeIndexG()}
 },true)
 document.addEventListener('pointerdown',e=>{
  groupClickStop=false
  let el=e.target.closest('.gRow,.gHandle,.gTop');if(!el||e.button!==0)return
  if(!el.matches('.gRow')&&e.target.closest('button'))return
  let r=$('gWindow').getBoundingClientRect()
  dragG={id:el.dataset.gr?+el.dataset.gr:null,win:el.matches('.gHandle'),wasFree:freeG,x:e.clientX,y:e.clientY,dx:e.clientX-r.x,dy:e.clientY-r.y,move:false}
 },true)
 document.addEventListener('pointermove',e=>{
  let d=dragG;if(!d||!e.buttons)return
  if(!d.move&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<9)return
  d.move=true
  if(d.win&&d.wasFree){setFloatG(e.clientX-d.dx,e.clientY-d.dy);return}
  let ghost=$('gGhost');ghost.hidden=false;ghost.textContent='↗　'+(getG(d.id??(d.win?currentG:0))?.name||'群聊索引');ghost.style.left=Math.min(innerWidth-185,e.clientX+8)+'px';ghost.style.top=(e.clientY+8)+'px'
 })
 document.addEventListener('pointerup',e=>{
  let d=dragG;dragG=null;$('gGhost').hidden=true
  if(!d||!d.move)return
  groupClickStop=true;if(d.win&&d.wasFree){if(e.clientX<32)groupAction('dock');return}
  let id=d.id??(d.win?currentG:0)
  if(id&&atlasOn)setGroupFilter(id);drawWindowG(id,true,e.clientX-84,e.clientY-24);groupOff()
 },true)
 window.addEventListener('pointercancel',()=>{dragG=null;$('gGhost').hidden=true})
 window.addEventListener('resize',()=>{if(!$('gWindow').hidden){if(freeG){let r=$('gWindow').getBoundingClientRect();setFloatG(r.x,r.y)}else requestAnimationFrame(()=>drawWindowG(currentG,false))}})
}

let lastFlight16=null,turn16=null,foldMode16='paper',rate16=1,priorView16=null,tap16=0,phase16=0,hold16=false
function moves16(){return motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&foldMode16!=='still'}
function captured16(field){
 const prev=new Map(),oldMode=+($('atfield').dataset.layout??modeA),plane=field.getBoundingClientRect()
 for(const [k,el] of cacheA)if(!el.hidden){
  const rect=el.getBoundingClientRect()
  if(!rect.width||!rect.height)continue
  prev.set(k,{rect,w:el.offsetWidth,h:el.offsetHeight,oldMode,face:(oldMode===2)!==(modeA===2)?el.cloneNode(true):null})
 }
 if(lastFlight16)lastFlight16()
 return prev
}
function glide16(items,before,zoom){
 if(!moves16()||!items.length||document.hidden)return
 const field=$('plane'),area=field.getBoundingClientRect()
 const measured=items.map((item,i)=>{let el=cacheA.get(item.id);return {el,r:el.getBoundingClientRect(),old:before.get(item.id),i}})
 let flightLayer=document.createElement('div'),first=measured.find(m=>m.old)?.old
 flightLayer.className='flightLayer '+(first?.oldMode===2?'paperLayer':'');flightLayer.inert=true;flightLayer.setAttribute('aria-hidden','true')
 flightLayer.style.cssText='left:'+area.left+'px;top:'+area.top+'px;width:'+area.width+'px;height:'+area.height+'px'
 document.body.append(flightLayer)
 let runs=[],done=false;field.classList.add('inFlight')
 const finish=()=>{if(done)return;done=true;for(const a of runs)a.cancel();flightLayer.remove();field.classList.remove('inFlight');if(lastFlight16===finish)lastFlight16=null}
 lastFlight16=finish
 const clock=document.timeline.currentTime
 for(const {el,r,old,i} of measured){
  const f=old?.rect||r;if(!r.width||!r.height)continue
  const mx=f.x+f.width/2,my=f.y+f.height/2,nx=r.x+r.width/2,ny=r.y+r.height/2
  const dist=Math.hypot(mx-nx,my-ny)
  if(old&&dist<.5&&Math.abs(r.width-f.width)<1&&!old.face)continue
  const arc=Math.min(34,dist*.09)*(i%2?1:-1)
  const delay=Math.min(16,i)*10*rate16,duration=(old?(old.face?685:600):320)*rate16
  const frames=(out=false)=>Array.from({length:35},(_,j)=>{
   const u=j/34,t=u*u*u*(u*(6*u-15)+10),s=Math.sin(t*Math.PI)
   let x=mx+(nx-mx)*t+(dist?arc*s*(my-ny)/dist:0),y=my+(ny-my)*t+(dist?arc*s*(nx-mx)/dist:0)
   let w=f.width+(r.width-f.width)*t,h=f.height+(r.height-f.height)*t
   let opacity=1
   if(old?.face){
     let blend=Math.max(0,Math.min(1,(t-.24)/.52));blend=blend*blend*(3-2*blend);opacity=out?1-blend:blend
   }else if(!old)opacity=t
   const box=out?f:r, scale=out?1:zoom
   const sx=w/box.width,sy=h/box.height
   let dx=(x-w/2-box.left)/scale,dy=(y-h/2-box.top)/scale
   return {offset:u,transform:'translate3d('+dx+'px,'+dy+'px,0) scale('+sx+','+sy+')',opacity}
  })
  function play(node,keys){let a=node.animate(keys,{duration,delay,fill:'both',easing:'linear'});if(clock!=null)a.startTime=clock;runs.push(a)}
  if(old?.face){
    const holder=document.createElement('div')
    holder.style.cssText='position:absolute;left:'+(f.left-area.left)+'px;top:'+(f.top-area.top)+'px;transform-origin:0 0;width:'+f.width+'px;height:'+f.height+'px;z-index:'+(i+1)
    const copy=old.face;copy.removeAttribute('data-chat');copy.classList.remove('lift152','movingA','quietA','selectA')
    copy.style.cssText+=';translate:none!important;left:0;top:0;transform:scale('+(f.width/old.w)+','+(f.height/old.h)+')!important;transform-origin:0 0!important;transition:none!important;pointer-events:none!important'
    holder.append(copy);flightLayer.append(holder);play(holder,frames(true))
  }
  play(el,frames())
 }
 if(!runs.length){finish();return}
 Promise.allSettled(runs.map(a=>a.finished)).then(finish)
}
function turnPage16(direction,change){
 if(turn16){turn16.skipTransition?.();turn16=null}
 if(lastFlight16)lastFlight16()
 if(!moves16()||document.hidden)return change()
 if(!document.startViewTransition||foldMode16==='soft'){
   change()
   const view=hud?$('work14'):atlasOn?$('atlas15'):$('reading')
   if(foldMode16==='soft')animate(view,7);else enterLeaf16(view,direction<0)
   return
 }
 const target=$('main14')
 let applied=false
 const apply=()=>{if(applied)return;applied=true;change()}
 document.documentElement.dataset.back16=direction<0?'1':'0'
 target.style.viewTransitionName='book'
 const v=document.startViewTransition(apply);turn16=v
 v.ready.catch(()=>{})
 v.finished.finally(()=>{if(v===turn16){turn16=null;target.style.viewTransitionName='';delete document.documentElement.dataset.back16}})
}
function enterLeaf16(el,back=false){
 if(!moves16()||!el)return
 const d=back?-1:1
 el.animate([{transform:'perspective(1300px) rotateY('+(-d*13)+'deg) translateX('+d*5+'%)',opacity:.22},{transform:'perspective(1300px) rotateY(0deg) translateX(0)',opacity:1}],{duration:330*rate16,easing:'cubic-bezier(.2,.8,.2,1)'})
}
function genie16(node,anchor,reverse=false){
 if(!node||!moves16())return
 const rect=node.getBoundingClientRect(),box=anchor?.getBoundingClientRect()
 if(!rect.width||!rect.height)return
 const target=box?.width?box:{x:Math.max(12,innerWidth-90),y:14,width:68,height:25}
 document.querySelectorAll('.genie16').forEach(x=>x.remove())
 let layer=document.createElement('div');layer.className='genie16';layer.inert=true;layer.setAttribute('aria-hidden','true')
 const slices=node.id==="gWindow"?16:26,h=rect.height/slices,towardBottom=target.y+target.height*.5>rect.y+rect.height*.5
 let motions=[],parts=[]
 const ease=t=>t*t*(3-2*t),clamp=t=>Math.min(1,Math.max(0,t))
 const edge=(q,t)=>{
  const p=towardBottom?q:1-q
  const neck=ease(clamp(t*1.8-(1-p)*.78))
  const pull=ease(clamp((t-.12)*1.14))
  const w=rect.width+(Math.min(target.width,90)-rect.width)*neck
  const x=rect.left+rect.width/2+(target.x+target.width/2-rect.left-rect.width/2)*neck
  const y=(rect.top+q*rect.height)*(1-pull)+(target.y+q*target.height)*pull
  return [x-w/2,y,w]
 }
 for(let i=0;i<slices;i++){
  let band=document.createElement('div');band.style.cssText='position:absolute;inset:0 auto auto 0;width:'+rect.width+'px;height:'+(h+.5)+'px;overflow:hidden;transform-origin:0 0'
  const copy=node.cloneNode(true);copy.querySelectorAll('button').forEach(b=>{b.tabIndex=-1;b.removeAttribute('data-act');b.removeAttribute('data-g')})
  copy.querySelectorAll('textarea').forEach((x,k)=>{x.value=node.querySelectorAll('textarea')[k]?.value||''})
  copy.style.cssText='position:absolute!important;left:0!important;top:'+(-i*h)+'px!important;right:auto!important;bottom:auto!important;width:'+rect.width+'px!important;height:'+rect.height+'px!important;box-shadow:none!important;backdrop-filter:none!important;background:var(--paper)!important;transform:none!important;opacity:1!important;visibility:visible!important;resize:none!important;animation:none!important'
  for(let el of [copy,...copy.querySelectorAll('[id]')])if(el.id){el.classList.add('mirror_'+el.id);el.removeAttribute('id')}
  band.append(copy);layer.append(band);parts.push(band)
 }
 document.body.append(layer)
 let scroll=node.querySelector('#gBody')?.scrollTop||0
 const start=document.timeline.currentTime
 parts.forEach((band,i)=>{
  if(scroll)band.querySelector('.mirror_gBody').scrollTop=scroll
  let f=Array.from({length:41},(_,j)=>{
   const t=reverse?1-j/40:j/40,p=edge(i/slices,t),q=edge((i+1)/slices,t),sx=p[2]/rect.width,bend=(q[0]-p[0])/h,sy=(q[1]-p[1])/h
   return {transform:'matrix('+sx+',0,'+bend+','+sy+','+p[0]+','+p[1]+')',opacity:1-ease(clamp((t-.77)/.23))}
  })
  let m=band.animate(f,{duration:(reverse?490:530)*rate16,easing:'cubic-bezier(.31,.02,.22,1)',fill:'both'});if(start!=null)m.startTime=start;motions.push(m)
 })
 if(reverse)node.style.visibility='hidden'
 Promise.allSettled(motions.map(x=>x.finished)).then(()=>{layer.remove();if(reverse)node.style.visibility=''})
 setTimeout(()=>{layer.remove();if(reverse)node.style.visibility=''},Math.ceil(700*rate16))
}

const examples16=[
 ['拆开两稿','diff'],['暂停与单步','steps'],['筛待确认','pending16'],['查看成员','actors'],['撤销试调','prefs'],['精简阅读','focus'],['章节计数','long15'],['步骤与用量','meter'],['按段导览','long15'],['单步前进','steps'],['用量来源','stats16'],['回稿信号','demo'],['嵌套来源','source'],['调整纸面','prefs'],['星图重排','atlas16'],['字号试调','prefs'],['玻璃层次','prefs'],['保留位置','mini'],['动效开关','prefs'],['头像回应','actor:3'],['写作免扰','quietTest'],['属性面板','prefs'],['受阻归因','actor:2'],['章节跳转','long15'],['暂停动效','prefs'],['分组计数','groups'],['看附件','preview:sample'],['编辑分支','fork:0'],['按步回看','steps'],['定位复核','toGraph:7'],['主题对照','prefs'],['成员名册','legion16'],['图标动作','actors'],['关系视图','orbit'],['专注阅读','focus'],['确认范围','source'],['预览文件','preview:sample'],['退出专注','focus'],['回看贡献','steps'],['完成反馈','actor:4'],['拖动暂存','stash'],['查看计量','stats16'],['输入工具','tools'],['收起侧栏','sidebar'],['任务回放','tree16'],['外观预览','prefs'],['自由视角','orbit'],['切换四视图','atlas16'],['局部联动','actors']]
function showRef16(i){
 dismiss()
 if(hud||atlasOn)leave()
 const action=examples16[i][1]
 if(!current.sections.length||['source','fork:0','steps','diff','meter'].includes(action))route(rooms[0],false)
 if(action==='pending16'){onlyPending=true;sideList();if(small())document.body.classList.add('mobileOpen');else document.body.classList.remove('folded');return}
 if(action==='focus'){document.body.classList.add('focused');showToast('专注阅读 · 按 Esc 返回');return}
 doAct(action)
}
function hub16(){
 modal('整合体验','<div class="bar wrap" id="links16">'+[['会话四视图','atlas16'],['群聊索引','groups16'],['派发与回传','flow16'],['星轨','orbit16'],['迷你会话','mini16'],['动效设置','settings16'],['用量','stats16'],['军团','legion16'],['目标','goals16']].map(([s,k])=>b(s,k)).join('')+'</div><div class="guideGrid">'+guideItems.map(([s,d],i)=>'<button data-act="demoGo:'+i+'"><small>0'+(i+1)+'</small><b>'+s+'</b><span>'+d+'</span></button>').join('')+'</div><div class="bar wrap">'+b('47 + 2 个参考','refs')+b('文件与备份','lead')+b('工作台目录','command16','primary push')+'</div><p class=fine>本地样例。编辑、试稿和回稿只在本页生效，刷新清空。不会连接真实模型。</p>','guide')
}
let pending16=null
function desk16(view){
 dismiss()
 if(ready14&&hud){$('hudframe').contentWindow.postMessage({action:'studio16',view},'*');return}
 pending16=view;desk()
 if(ready14)requestAnimationFrame(post16)
}
function post16(){
 if(pending16&&ready14){$('hudframe').contentWindow.postMessage({action:'studio16',view:pending16},'*');pending16=null}
}
function viewSettings16(){
 modal('切换与动效','<p class=fine>翻页用于聊天、会话和工作台。切换资料布局时，卡片沿各自的路径归位。</p><div class="bar options15">'+['纸张翻页','轻移','静态'].map((t,i)=>b(t,'effect16:'+i,foldMode16===['paper','soft','still'][i]?'active':'')).join('')+'</div><div class=row>过渡时长<div class="bar push">'+[.78,1,1.38].map((x,i)=>b(['轻快','标准','慢看'][i],'rate16:'+x,rate16===x?'active':'')).join('')+'</div></div><p class=fine>'+(!motion||matchMedia('(prefers-reduced-motion: reduce)').matches?'当前已关闭动态效果。':'移动小窗时只跟随拖动，收起时向胶囊收拢。')+'</p><div class="bar wrap">'+b('试翻一页','atlas16')+b('打开迷你窗','mini16')+b('完成','close','primary push')+'</div>','effects')
}
function syncMotion16(){if(!moves16()){turn16?.skipTransition();lastFlight16?.()}
 document.documentElement.style.setProperty('--turn16',(.51*rate16)+'s')
 document.body.classList.toggle('still',!moves16())
 try{sessionStorage.setItem('switch16',JSON.stringify([foldMode16,rate16]))}catch{}
 syncHUD15()
}
function actions16(cmd){if(vaultAction(cmd))return true;
 let [a,v]=cmd.split(':')
 if(a==='example16'){showRef16(+v);return true}
 if(a==='stress16'){dismiss();if(!running15)run15(true);return true}
 if(a==='guide'){hub16();return true}
 if(a==='settings16'){viewSettings16();return true}
 if(a==='effect16'){foldMode16=['paper','soft','still'][+v];motion=foldMode16!=='still';look15();syncMotion16();viewSettings16();return true}
 if(a==='rate16'){rate16=+v;syncMotion16();viewSettings16();return true}
 if(a==='mini16'){dismiss();document.body.classList.remove('mobileOpen');mini15();return true}
 if(a==='groups16'){dismiss();document.body.classList.remove('mobileOpen');indexOpen();return true}
 if(a==='atlas16'){dismiss();if(atlasOn)changeA((modeA+1)%3);else openA();return true}
 if(['stats16','legion16','tree16','flow16','goals16','command16','orbit16'].includes(a)){desk16(a.slice(0,-2));return true}
 if(a==='genieClose'){mini15();return true}
 if(a==='saveAttachment16'){return false}
 return false
}
function install16(){
 try{const config=JSON.parse(sessionStorage.getItem('switch16'));if(config)[foldMode16,rate16]=config}catch{}
 syncMotion16()
 const row=$('tasks15')
 $('atq').addEventListener('keydown',e=>{if(e.key==='Enter'&&posA.size===1)pickA([...posA.keys()][0])})
 let x0=0,y0=0
 const title=$('heading')
 title.title='左右滑动标题，切换相邻会话'
 title.onpointerdown=e=>{if(!atlasOn&&!hud&&!dlg.open){x0=e.clientX;y0=e.clientY;title.setPointerCapture(e.pointerId)}}
 title.onpointerup=e=>{
   if(!title.hasPointerCapture(e.pointerId)||atlasOn||hud)return
   let diff=e.clientX-x0
   if(Math.abs(diff)<52||Math.abs(diff)<Math.abs(e.clientY-y0)*1.7)return
   const k=rooms.indexOf(current),dir=diff<0?1:-1
   const target=rooms[k+dir]
   if(target)turnPage16(dir,()=>route(target));else showToast('已经到会话列表边缘')
 }
 
 row.insertAdjacentHTML('beforebegin','<div class="bar s16Btns">'+b(icon('side')+'小窗','mini16')+b(icon('sliders')+'动效','settings16')+'</div>')
 document.querySelectorAll('[data-act=guide]').forEach(el=>{if(el.classList.contains('wide'))el.innerHTML=icon('compass')+'整合体验 <small class=push>9 项</small>'})
 $('left').querySelector('[data-act=refs]').innerHTML=icon('book')+'交互参考 <small class=push>47 + 2</small>'
 $('heading').insertAdjacentHTML('afterend','<button data-act="mini16" id="mDock16" aria-label="打开或收起迷你会话" title="打开或收起迷你会话">'+icon('side')+'</button>')
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dlg.open&&$('miniPanel15')&&!e.isComposing){e.stopImmediatePropagation();mini15()}},true)
}

%%VAULT%%
init15();installGroups();initCal152();styleApply();restoreVault();showPage();sideList();install16();initVault()
if(location.hash==='#atlas'){openA()}else if(location.hash==='#calendar'){modeA=2;openA()}else if(location.hash==='#index'){openA();indexOpen()}else if(location.hash==='#hud'){desk()}else if(location.hash==='#guide')hub16()
