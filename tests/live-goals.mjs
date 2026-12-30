// Run with Playwright installed. Optional argument points to a daily HUD web tree.
import { chromium } from 'playwright';
import { resolve } from 'node:path';
const dir=resolve(process.argv[2]||'studio/reading/web');
const br=await chromium.launch({executablePath:process.env.BROWSER_PATH||undefined});
try{
 const page=await br.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('http://localhost/**',r=>r.fulfill({contentType:'text/html',body:'<body data-view="goals"><main><div class="hg-panel"><h2>目标</h2></div></main>'}));
 await page.goto('http://localhost/');
 for(const f of ['goals.js','workbook.js'])await page.addScriptTag({path:resolve(dir,f)});
 const res=await page.evaluate(async()=>{
  const assert=(ok,label)=>{if(!ok)throw Error(label)};
  const main=document.querySelector('main'),rows=()=>[...main.querySelectorAll('.wb-conversation')];
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const list=[{id:'alma:work1',name:'A',title:'排版校对'},{id:'codex:12345678-abcd-1234-a123-000000000123',name:'B',title:'交互测试'},{id:'aux',name:'C',title:'检查封面'},{id:'alma:hidden',title:'禁用',noStore:true}];
  let rev=0;const seen=[];
  const read=async(s,t)=>{
   seen.push([s,t]);
   if(!rev||s!=='live')return null;
   return {source:'AI 会话整理',revision:rev,plan:{goal:'调整纸色 '+rev,rule:'依据草稿',check:'复验画面',basis:'本次需求',bounds:'',units:[{key:'paper',scope:'配色',deliver:'校样',priority:100,why:'唯一任务'}]}};
  };
  const show=(data=list,reader=read)=>HUDWorkbook.showActivity(main,data,true,false,reader,{scope:'live',threadId:''});
  show();await sleep(80);
  assert(rows().length===3&&rows().every(r=>!r.open&&r.querySelector('h3')),'all collapsed rows get an immediate local goal');
  assert(seen.length===2&&seen[0][1]==='work1'&&seen[1][0]===list[1].id,'scope or privacy');
  list[1].title='修改后';show();
  assert(rows()[1].textContent.includes('修改后'),'title change');
  rev=1;rows()[0].open=true;await sleep(100);
  assert(rows()[0].textContent.includes('调整纸色 1')&&rows()[0].textContent.includes('100%'),'official outline');
  rev=2;await sleep(2350);
  assert(rows()[0].textContent.includes('调整纸色 2'),'heartbeat');
  let finish;const hold=()=>new Promise(resolve=>finish=resolve);
  show([list[0]],hold);show([list[2]]);finish(await read('live','work1'));await sleep(60);
  assert(!main.innerText.includes('调整纸色')&&rows()[0].textContent.includes('检查封面'),'late result isolated');
  show([{id:'aux',title:'password: hidden'}]);assert(!main.innerHTML.includes('password:'),'secret');
  document.body.classList.add('locked');show();assert(!rows().length,'lock');
  assert(localStorage.length===0,'drafts must be read-only');
  return 'OK';
 });
 if(errors.length)throw Error(errors.join('\n'));
 console.log(res);
}finally{await br.close()}
