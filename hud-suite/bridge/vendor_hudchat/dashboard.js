'use strict'
let periodData=null, rangeKey='session', metricPeers=[], skipRead=false
const labels=['输入','输出','缓存读取','缓存写入','思考']
const keys=['input','output','read','write','reasoning']
const colors=['#12ad98','#9465ed','#477df3','#f19d39','#ef608a']
const sum=vs=>vs.reduce((a,b)=>a+b,0)
const metricFmt=x=>x>=1e9?+(x/1e9).toFixed(2)+'B':x>=1e6?+(x/1e6).toFixed(2)+'M':x>=1000?+(x/1000).toFixed(1)+'k':String(x)
const pct=(a,n)=>a&&n?(a/n<.001?'<0.1%':a<n&&a/n>.999?'>99.9%':+(a/n*100).toFixed(1)+'%'):'0%'
const svgNS='http://www.w3.org/2000/svg'
function shape(p,name,attrs){
 const node=document.createElementNS(svgNS,name)
 for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v)
 p.append(node);return node
}
function summarize(t){
 if(!t?.length)return null
 const start=t[0][0],end=t.at(-1)[0],delta=end-start
 const gap=([1,2,5,10,15,30,60,120,240,360,720,1440].find(n=>delta<=n*60000*27)||Math.ceil(delta/60000/27))*60000
 const begin=Math.floor(start/gap)*gap
 const stamps=Array.from({length:1+Math.floor((end-begin)/gap)},(_,i)=>begin+i*gap)
 const series=stamps.map(()=>Array(5).fill(0))
 for(const [ts,...v] of t)v.forEach((k,i)=>series[Math.floor((ts-begin)/gap)][i]+=k)
 const labels=stamps.map(x=>{let d=new Date(x);return (delta>=86400000?(d.getMonth()+1)+'/'+d.getDate()+' ':'')+(gap<86400000?date(x):'')})
 return {series,labels,gap}
}
function panelState(on,scope){
 if(scope)rangeKey=scope
 $('#meter').hidden=!on
 $('main').classList.toggle('insights',on)
 $('#usage').classList.toggle('active',on)
 $('#usage').setAttribute('aria-expanded',String(on))
 $('#usage').title=on?'返回聊天  Esc':'查看用量统计'
 if(on){if(!$('#searchbar').hidden)$('#cancel').click();drawDashboard();$('#meter').scrollTop=0}
 else updateBottom()
}
function breakdown(p,values){
 let total=sum(values),shown=values.map((v,i)=>i===2&&skipRead?0:v),den=sum(shown)
 let section=put(p,'section','split-panel')
 let head=put(section,'div','metric-head')
 put(head,'h3','','Token 构成')
 let toggle=put(head,'button','chip'+(skipRead?' checked':''),skipRead?'显示缓存读取':'隐藏缓存读取')
 toggle.disabled=!values[2]||total===values[2]
 toggle.setAttribute('aria-pressed',String(skipRead))
 toggle.onclick=()=>{skipRead=!skipRead;drawDashboard()}
 let card=put(section,'div','composition')
 let ring=put(card,'div','ring')
 let svg=shape(ring,'svg',{viewBox:'0 0 148 148','aria-hidden':'true'})
 const circle={cx:74,cy:74,r:62,fill:'none','stroke-width':16}
 shape(svg,'circle',{...circle,stroke:'var(--line)'})
 const center=put(ring,'div','core'),value=put(center,'strong'),tag=put(center,'small')
 const legend=put(card,'div','legend')
 const order=[2,0,1,3,4],arcs=[],rows=[]
 let off=0
 function highlight(idx=-1){
   value.textContent=metricFmt(idx<0?den:values[idx])
   tag.textContent=idx<0?(skipRead?'其余 Token':'全部 Token'):labels[idx]
   for(let j of order){
    arcs[j]?.setAttribute('opacity',idx<0||idx===j?'1':'0.3')
    rows[j]?.classList.toggle('hovered',idx===j)
   }
 }
 for(let i of order){
   const count=shown[i],f=den?count/den:0
   if(f){
    const arc=arcs[i]=shape(svg,'circle',{...circle,stroke:colors[i],pathLength:1000,'stroke-dasharray':(1000*f)+' 1000','stroke-dashoffset':-off*1000,transform:'rotate(-90 74 74)'})
    off+=f
    arc.onmouseenter=()=>highlight(i);arc.onmouseleave=()=>highlight()
   }
   let line=rows[i]=put(legend,'div','metric-row m'+i)
   put(line,'i');put(line,'span','',labels[i])
   put(line,'b','',num(values[i]))
   put(line,'small','',skipRead&&i===2?'已隐藏':pct(count,den))
   if(i===2&&skipRead)line.classList.add('muted')
   else {line.tabIndex=0;line.onmouseenter=line.onfocus=()=>highlight(i);line.onmouseleave=line.onblur=()=>highlight()}
 }
 highlight()
}
function timeline(parent,series,names,title,interval){
 const totals=series.map(v=>sum(v.map((n,i)=>skipRead&&i===2?0:n)))
 const high=Math.max(...totals,1),peak=totals.indexOf(high)
 const block=put(parent,'section','pace-panel')
 let header=put(block,'div','metric-head')
 put(header,'h3','',title)
 const badge=put(header,'span','peak')
 const live=i=>{badge.textContent=i<0?(peak<0?'无消耗':'峰值  '+names[peak]+'  ·  '+metricFmt(high)):names[i]+'  ·  '+num(totals[i])+' Token'}
 live(-1)
 const plot=put(block,'div','plot')
 const heights=96
 const chart=shape(plot,'svg',{viewBox:'0 0 600 100',preserveAspectRatio:'none',role:'img','aria-label':title})
 for(let y of [4,52,100])shape(chart,'path',{d:'M0 '+y+' H600',stroke:'var(--line)','stroke-dasharray':y===100?'':'3 3','vector-effect':'non-scaling-stroke'})
 const N=series.length,span=600/N,bw=Math.min(53,span*.65)
 const ticks=put(block,'div','ticks')
 for(let [i,nums] of series.entries()){
   let y=100
   const g=shape(chart,'g',{})
   for(let k of [2,0,1,3,4]){
    if(k===2&&skipRead||!nums[k])continue
    const h=nums[k]/high*heights;y-=h
    shape(g,'rect',{x:i*span+(span-bw)/2,y,width:bw,height:h,fill:colors[k],rx:Math.min(h/4,2.4)})
   }
   const hot=shape(g,'rect',{x:i*span,y:0,width:span,height:100,fill:'transparent',tabindex:0,role:'img','aria-label':names[i]+' '+num(totals[i])+' Token'})
   shape(hot,'title',{}).textContent=names[i]+' · '+num(totals[i])+' Token\n'+[2,0,1,3,4].filter(k=>!skipRead||k!==2).map(k=>labels[k]+' '+num(nums[k])).join('\n')
   hot.onmouseenter=hot.onfocus=()=>live(i)
   hot.onmouseleave=hot.onblur=()=>live(-1)
 }
 const length=Math.min(interval>3600000?3:5,N)
 for(let i=0;i<length;i++)put(ticks,'span','',names[Math.round((N-1)*i/Math.max(1,length-1))])
 if(N===1)ticks.classList.add('single')
}
function ranking(parent,group,subtitle){
 if(!group.length)return
 const pane=put(parent,'section','ranking')
 const h=put(pane,'div','metric-head')
 put(h,'h3','',subtitle)
 const peak=Math.max(...group.map(x=>x.total),1)
 const total=sum(group.map(x=>x.total))
 put(h,'small','',rangeKey==='session'?'独立统计，不计入上方总量':group.length+' 个会话')
 const body=put(pane,'div','sources')
 function row(s){
   let button=put(body,'button','rank')
   button.title=s.title+' · '+num(s.total)+' Token'
   avatar(button,brand(s.model,s.source))
   let info=put(button,'div','rankinfo')
   put(info,'span','',s.title)
   let line=shape(info,'svg',{viewBox:'0 0 100 5',preserveAspectRatio:'none','aria-hidden':'true'})
   shape(line,'rect',{width:100,height:5,fill:'var(--line)'})
   shape(line,'rect',{width:100*s.total/peak,height:5,fill:'var(--accent)'})
   let numbers=put(button,'div','ranknum')
   put(numbers,'b','',num(s.total))
   put(numbers,'small','',rangeKey==='session'?shortName(s.model):pct(s.total,total))
   button.onclick=()=>{panelState(false);openOrigin({peer:s.id})}
 }
 group.sort((a,b)=>b.total-a.total)
 group.slice(0,5).forEach(row)
 if(group.length>5){
  let more=put(pane,'button','more','查看其余 '+(group.length-5)+' 个会话')
  more.onclick=()=>{more.remove();group.slice(5).forEach(row)}
 }
}
function drawDashboard(){
 if($('#meter').hidden||!current)return
 let root=$('#meter');root.replaceChildren()
 let box=put(root,'div','dashboard')
 const top=put(box,'div','metric-top'),nav=put(top,'div','tabs')
 for(let [key,title] of [['session','当前会话'],['today','今天'],['week','近 7 天']]){
   let b=put(nav,'button',rangeKey===key?'on':'',title);b.dataset.period=key
   b.onclick=()=>{rangeKey=key;skipRead=false;drawDashboard();root.scrollTop=0}
 }
 btn(top,'X','关闭统计',()=>panelState(false))
 let local=rangeKey==='session'
 let packet=local?summarize(data?.trend):periodData?.[rangeKey]
 if(!local&&!packet){put(box,'p','empty','没有可读取的分时记录。');return}
 let counts=local?keys.map(k=>current.usage[k]||0):keys.map((k,i)=>sum(packet.series.map(x=>x[i])))
 const total=sum(counts)
 if(!counts[2]||total===counts[2])skipRead=false
 let headline=put(box,'div','hero')
 let main=put(headline,'div')
 put(main,'small','',local?'会话总用量':rangeKey==='today'?'今日总用量':'七天总用量')
 put(main,'strong','',num(total));put(main,'span','',' Token')
 let f=put(headline,'div','cost')
 put(f,'small','',local?'API 估价':'有用量记录的会话')
 put(f,'b','',local?(current.usd==null?'暂无报价':'≈ $'+current.usd.toFixed(2)+(current.partial?'+':'')):String(Object.keys(packet.rank).length))
 if(!total)put(box,'div','empty','暂无可显示的 Token 用量')
 else {
   breakdown(box,counts)
   if(packet?.series?.length&&sum(packet.series.map(sum))===total){
    let every=local?(packet.gap>=3600000?packet.gap/3600000+' 小时':packet.gap/60000+' 分钟'):''
    let title=local?(packet.series.length===1?'记录时刻':'每 '+every+' 用量'):rangeKey==='today'?'每小时用量':'每日用量'
    timeline(box,packet.series,packet.labels,title,packet.gap||0)
   }else if(local&&data)put(box,'small','hint','当前只有汇总数据，暂无匹配的分时记录。')
 }
 if(local)ranking(box,metricPeers.slice(),'关联会话')
 else ranking(box,Object.entries(packet.rank).map(([id,total])=>{let row=rows.find(r=>r.id===id);return row?{...row,total}:null}).filter(Boolean),'用量排行')
 let note=put(box,'div','source-note')
 put(note,'p','',local?'用量来自 Agent HUD。API 估价不代表实际扣费。':'按本机日期统计 Codex、Antigravity 和 Cursor 的可用记录，包含已归档会话。')
 if(local)put(note,'small','',current.project+' · '+current.id)
 if(periodData?.asof)put(note,'small','','数据更新于 '+date(periodData.asof,true)+' '+date(periodData.asof)+'　⌘R 刷新')
}
document.addEventListener('pointerdown',ev=>{
 if(!$('#meter').hidden&&!ev.target.closest('#meter,#usage,aside'))panelState(false)
})
