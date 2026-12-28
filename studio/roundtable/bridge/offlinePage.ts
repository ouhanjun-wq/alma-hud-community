import {createHash} from 'node:crypto'
const safe=(s:any)=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]||''))

function format(s:string){
 const inline=(t:string)=>safe(t).replace(/\*\*([^*\n]{1,300})\*\*/g,'<strong>$1</strong>').replace(/`([^`\n]{1,180})`/g,'<code>$1</code>')
 const parts=s.replace(/\r/g,'').split('\n')
 const out:string[]=[]
 for(let n=0;n<parts.length;n++){
  const t=parts[n].trim()
  if(!t||/^\x60{3}/.test(t))continue
  if(t.startsWith('{')&&t.includes('"question"')&&t.includes('"options"'))continue
  if(/^\|.+\|$/.test(t)&&/^\|[\s|:-]+\|$/.test(parts[n+1]||'')){
    const row=(a:string)=>a.slice(1,-1).split('|').map(x=>inline(x.trim()))
    const head=row(t)
    n+=2
    const body=[]
    while(n<parts.length && /^\|.+\|$/.test(parts[n])){
      const data=row(parts[n++])
      body.push('<div class="lineitem">'+data.map((v,i)=>'<div><small>'+ (head[i]||'')+'</small> '+v+'</div>').join('')+'</div>')
    }
    n--
    out.push(body.join(''))
  }else if(/^#{1,6}\s+/.test(t))out.push('<h3>'+inline(t.replace(/^#{1,6}\s+/,''))+'</h3>')
  else if(/^[-*]\s+/.test(t))out.push('<p class=bullet>'+inline(t.slice(2))+'</p>')
  else out.push('<p>'+inline(t)+'</p>')
 }
 return out.join('')
}
const style=String.raw`
:root{color-scheme:light dark;--paper:#f8f5ed;--ink:#2d332e;--mute:#646c64;--line:#dcd8ca;--tea:#296357;--panel:#fffef9;--tint:#e6eee5;--clay:#984d32}
*{box-sizing:border-box;overflow-wrap:anywhere}
body{margin:0 auto;padding:26px clamp(15px,4.1vw,58px) 65px;max-width:1240px;background:var(--paper);color:var(--ink);font:15px/1.74 -apple-system,BlinkMacSystemFont,sans-serif}
header,nav,.bar{display:flex;flex-wrap:wrap;gap:10px;align-items:center}header{justify-content:space-between;letter-spacing:.08em;border-bottom:1px solid var(--line);padding-bottom:15px}
h1,h2,h3{font-family:Charter,Songti SC,serif;line-height:1.48;margin:.72em 0 .47em}
h1{font-size:clamp(24px,2.7vw,34px);font-weight:650}h2{font-size:22px}h3{font-size:18px}
small,.muted,footer{color:var(--mute);font-size:13px}
.quad{display:inline-grid;grid-template-columns:7px 7px;gap:2px;margin:0 9px 0 2px;transform:rotate(-12deg);vertical-align:middle}
.quad i{display:block;background:#457b71;height:7px;border-radius:4px 2px 4px 3px}
.quad i:nth-child(2){background:#c87046}.quad i:nth-child(3){background:#d4a156}.quad i:nth-child(4){background:#828f9e}
main{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:clamp(14px,3vw,34px);align-items:start;margin-top:25px}
main>*{min-width:0}article{padding:16px 19px;border:1px solid var(--line);border-radius:17px;background:var(--panel);margin-bottom:14px}
aside h2:first-child,main h2:first-child,article h3:first-child{margin-top:0}
.tag{font-weight:600;color:var(--tea);letter-spacing:.02em}
pre,p{margin:.6em 0;white-space:pre-wrap}summary{cursor:pointer;user-select:none;font-weight:600}
summary small{font-weight:400;margin-left:5px}blockquote{margin:15px 0 16px;padding:6px 15px;border-left:3px solid var(--clay);white-space:pre-wrap}
button,input,textarea{max-width:100%;font:inherit;line-height:1.55;color:inherit;padding:8px 13px;border:1px solid var(--line);background:var(--panel);border-radius:12px}
button{cursor:pointer;transition:background .18s,transform .18s}button:active{transform:scale(.98)}
button:disabled{opacity:.55;cursor:default}
button:hover,button[aria-pressed=true],input:focus,textarea:focus{border-color:var(--tea);background:var(--tint)}
:focus-visible{outline:2px solid var(--tea);outline-offset:2px}
.cta{background:var(--tea);color:var(--panel)}.cta:hover{color:var(--tea)}
textarea{display:block;width:100%;min-height:80px;resize:vertical;margin:5px 0 14px}
label{display:block}.choice{display:flex;align-items:flex-start;gap:9px;padding:12px;border-radius:12px;border:1px solid var(--line);margin:8px 0;cursor:pointer}
.choice input{flex:none;accent-color:var(--tea);margin-top:5px}.choice:has(:checked){background:var(--tint);border-color:var(--tea)}
#refs{border-top:1px solid var(--line);margin-top:22px;padding-top:14px}
#refs details{border-bottom:1px solid var(--line);padding:14px 1px}
#refs details[open]{padding:16px;background:var(--panel);border-radius:12px}
nav{gap:6px}nav button{font-size:13px;border-radius:16px;padding:5px 11px}
.bullet{padding-left:1em}.bullet::before{content:"·";float:left;margin-left:-.9em;color:var(--clay);font-weight:bold}.lineitem{padding:12px 0;border-top:1px solid var(--line)}.lineitem small{color:var(--tea)}.lineitem>div:first-child{font-weight:600}.subtitle{max-width:90ch;color:var(--mute);margin:0 0 8px}footer{border-top:1px solid var(--line);margin-top:32px;padding-top:16px}
@media(max-width:780px){main{display:flex;flex-direction:column}aside{order:-1}main>*{width:100%}article{padding:13px}header{letter-spacing:0;gap:6px}#search{width:100%}}
@media(prefers-color-scheme:dark){:root{--paper:#22231f;--ink:#ecece4;--mute:#c2c3bb;--line:#495049;--tea:#a7d9ca;--panel:#2d3029;--tint:#34453f;--clay:#eda584}}
@media(prefers-reduced-motion:reduce){button{transition:none}button:active{transform:none}}
@media print{nav,.bar,button,#search,.private{display:none}main{display:block}article{break-inside:avoid}}
`
const behavior=String.raw`
'use strict';
const find=id=>document.getElementById(id);
const articles=Array.from(document.querySelectorAll('#refs details'));
let speaker='',ack=false;
function repaint(){
 const query=find('search').value.toLowerCase().trim();
 let visible=0;
 for(const d of articles){
  d.hidden=!!((speaker&&speaker!==d.dataset.author)||(query&&!d.textContent.toLowerCase().includes(query)));
  if(!d.hidden)visible++;
 }
 find('count').textContent=visible+' / '+articles.length+' 条原文';
}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{
 speaker=b.dataset.author;
 document.querySelectorAll('nav button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
 repaint();
});
find('search').oninput=repaint;repaint();
find('all').onclick=()=>{const show=articles.some(d=>!d.hidden&&!d.open);articles.forEach(d=>{if(!d.hidden)d.open=show})};
const choice=()=>document.querySelector('[name="pick"]:checked');
const update=()=>{
 ack=false;find('confirm').disabled=!choice();find('state').textContent='未确认，仅在本页保留';
};
if(find('confirm')){
 document.querySelectorAll('[name="pick"],#reason').forEach(x=>x.oninput=update);
 find('confirm').onclick=()=>{if(!choice())return;ack=true;find('state').textContent=choice().dataset.hold?'本页已记录暂缓，方案未决':'已在本页确认，原聊天未变'};
}
find('save').onclick=()=>{
 const heading=find('goal').textContent;
 const name=ack&&choice()?choice().parentElement.innerText.trim():'未确认';
 const reason=find('reason')?.value||'';
 const lines=['# '+heading,'',find('subtitle')?.textContent||'','','## 原会谈状态',find('decision').innerText,'','## 离线选择',name,'','## 公开理由',reason,'','## 核对原文'];
 for(const d of articles){lines.push('','### '+d.querySelector('summary').textContent,'',d.querySelector('p').textContent.split('\n').map(s=>'> '+s).join('\n'))}
 const text=lines.join('\n').replaceAll('<','&lt;').replace(/!\[/g,'!\\[');
 try{
  const link=document.createElement('a'),uri=URL.createObjectURL(new Blob([text],{type:'text/markdown;charset=UTF-8'}));
  link.download='Alma-复核.md';link.href=uri;link.click();setTimeout(()=>URL.revokeObjectURL(uri),15000);
 }catch{find('copy').hidden=false;find('copy').value=text;}
};
`
const hash=createHash('sha256').update(behavior).digest('base64')
const script='<script>'+behavior+'</script>'
export function verifyOffline(html:string){
 const j=html.indexOf('<script>')
 return html.startsWith('<!doctype html>')&&j>0&&html.endsWith(script+'</body></html>')&&j===html.lastIndexOf('<script>')&&!/<(?:iframe|form|object|embed|base)\b/i.test(html)&&html.includes("default-src 'none'")&&html.includes("script-src 'sha256-"+hash+"'")
}
export function page(doc:any){
 const decision=doc.decision,findPost=(id:string)=>doc.posts.find((p:any)=>p.id===id)
 const output=findPost(doc.work),summary=findPost(doc.summary)
 const phase=['独立建议','交叉讨论','直接回应','整理复盘','本轮成品','定向返工']
 const status=decision.stale?'旧决定的依据已变更':decision.selection?'已有明确选择':decision.type==='summary'?'仅采纳整理建议，具体方案未决':'具体方案仍未决'
 const title=doc.goal.split(/[，。；！\n]/)[0]
 const short=title.length>=9&&title.length<=28?title:doc.work?'本轮交付与复核':'讨论记录与决定'
 const authors=[...new Set(doc.posts.map((p:any)=>p.author))]
 const stamp=(p:any)=>safe(p.author)+' · '+phase[p.stage]+(p.outdated?' · 依据已变更':p.supplement?' · 补收':'')
 const block=(p:any,title:string)=>'<article><div class=tag>'+title+'</div><small>'+stamp(p)+'</small>'+format(p.text)+'</article>'
 const cards=[output?block(output,'本轮成品'):'',doc.workReason?'<blockquote>'+safe(doc.workReason)+'</blockquote>':'',summary?block(summary,'汇总与复盘'):'<blockquote>尚无有效汇总。缺席和待核项不能算作同意。</blockquote>'].join('')
 const seats=doc.members.map((p:any)=>'<p><b>'+safe(p.name)+'</b> · '+safe(p.duty)+'<br><small>'+safe(p.state)+'</small></p>').join('')
 const choose=doc.question&&!decision.stale&&!decision.selection
 const ballot=choose?'<h3>'+safe(doc.question)+'</h3>'+doc.options.map((label:string,i:number)=>'<label class=choice><input type=radio name=pick value="'+i+'" '+(i===2?'data-hold="1"':'')+'><span>'+safe(label)+'</span></label>').join('')+
  '<label>公开理由<textarea id=reason placeholder="可留空，随记录导出"></textarea></label><div class=bar><button id=confirm class=cta disabled>确认本页选择</button><small id=state role=status>未确认</small></div>':''
 return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'sha256-'+hash+'\'; base-uri \'none\'; form-action \'none\'"><title>Alma × HUD · 离线复核</title><style>'+style+'</style></head><body><header><strong><span class=quad aria-hidden=true><i></i><i></i><i></i><i></i></span>Alma × HUD</strong><small>本机副本 · '+doc.posts.length+' 条原文</small><button id=save class=cta>导出公开记录</button></header><h1 id=goal>'+safe(short)+'</h1><p id=subtitle class=subtitle>'+safe(doc.goal===short?'':doc.goal)+'</p><small>验收要点　'+safe(doc.check)+'</small><main><section>'+cards+'</section><aside><article><div id=decision><div class=tag>'+status+'</div><p>'+safe(decision.recorded||'尚未选择')+'</p></div>'+ballot+'<details class=private><summary>私注 · 不随记录导出</summary><textarea aria-label="私注" placeholder="仅保留到关闭或刷新页面"></textarea></details><small>本页不联网。修改只保留到关闭或刷新，不会写回 Alma。</small></article><article><h3>谁参与了讨论</h3>'+seats+(doc.missing.length?'<small>待核 · '+safe(doc.missing.join('、'))+'</small>':'')+'</article></aside></main><section id=refs><h2>核对原文</h2><nav aria-label="按人查找"><button aria-pressed=true data-author="">全部</button>'+authors.map(name=>'<button data-author="'+safe(name)+'" aria-pressed=false>'+safe(name)+'</button>').join('')+'</nav><div class=bar><input id=search aria-label="搜原文" type=search placeholder="关键词或来源编号"><button id=all>展开或收起</button><small id=count role=status></small></div>'+doc.posts.map((p:any)=>'<details data-author="'+safe(p.author)+'" id="src-'+p.id+'"><summary>'+stamp(p)+'<small> '+safe(p.id)+'</small></summary><p>'+safe(p.text)+'</p></details>').join('')+'</section><textarea id=copy hidden readonly aria-label="复制公开记录"></textarea><footer>Alma × HUD　/　原群中已撤回的发言仅可在原会谈核对。</footer>'+script+'</body></html>'
}
