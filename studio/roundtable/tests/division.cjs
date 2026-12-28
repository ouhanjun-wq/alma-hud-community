const fs=require('fs'),assert=require('assert/strict'),path=require('path'),os=require('os')
const root=path.resolve(process.argv[2]||'hud-suite/bridge')
const dir=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'meeting-contract-')))
const home=process.env.HOME
const tools=['division','automation','meetingReview','meetingPort','desktopMeeting','history','meetingOps']
const build=require('esbuild').buildSync
let tested=[]
function validate(n,f){f();tested.push(n)}
try{
process.env.HOME=dir
build({stdin:{contents:tools.map(s=>"export * from './"+s+"'").join(';'),resolveDir:root,loader:'ts'},outfile:dir+'/contract.cjs',bundle:true,platform:'node'})
const a=require(dir+'/contract.cjs')
const people=[a.models[0],a.models[2],a.flash,a.ports.sonnet.id,a.ports.neon.id].map(id=>({id,name:id}))
const t={id:'00112233445566',topic:'任务目标：比较两个容易看不清文字的候选页面布局，分析当前问题，给出比较表。',people,posts:[],context:''}
const x=a.slices(t)
const model={goal:'帮助使用者更快读完整的页面',check:'在小窗口验证标题和说明',units:x.map(s=>({key:s.key,question:s.fallback,output:s.produce}))}
const make=q=>a.divide(t,JSON.stringify(q))
t.plan=make(model)
validate('默认会议不把 Neon 邀请两遍',()=>assert(!a.choose('开个五方会谈').ids.includes(a.models[1])))
validate('覆盖两款桌面型号',()=>assert.equal(x.filter(u=>u.owner.startsWith('relay:')).length,2))
validate('非重复分工',()=>assert.equal(new Set(t.plan.units.map(u=>u.question)).size,5))
validate('模型返回重复题目时按负责范围修正',()=>{
 let u={...model,units:model.units.map(z=>({...z,question:'帮忙设计一种窄窗口卡片阅读排版',output:'完整界面'}))}
 const split=make(u);assert(split.adjusted);assert.equal(new Set(split.units.map(z=>z.question)).size,people.length)
})
validate('职责按键关联，不依赖返回顺序',()=>assert.deepEqual(make({...model,units:[...model.units].reverse()}).units,t.plan.units))
validate('相似题目检测',()=>assert(a.overlap('请分析卡片布局方面的问题','负责卡片布局分析')>.8))
validate('不接受直接复制整个原始任务',()=>assert.throws(()=>make({...model,goal:t.topic.slice(5)})))
validate('缺一位不能启动汇合',()=>assert.throws(()=>a.bundle(t),/missing/))
for(let i=0;i<people.length;i++){
 const q=a.buildContext(t,i,0)
 validate('Q'+(i+1)+' 隔离其他岗位和应答',()=>{
  assert(q.messages[1].content.includes(t.plan.units[i].question))
  assert(!q.messages[1].content.includes('其他岗位的秘密正文'))
  for(let j=0;j<i;j++)assert(!q.messages[1].content.includes(t.plan.units[j].question))
  assert.equal(q.deps.length,0)
 })
 t.posts.push({i,source:a.sum(String(i)).slice(0,18),questionId:t.plan.units[i].id,stage:0,text:'其他岗位的秘密正文'+i})
}
validate('没有生成汇合记录前第二轮不能运行',()=>assert.throws(()=>a.buildContext(t,0,1)))
t.collected=a.bundle(t)
validate('每个人都要被另一个人审阅',()=>{
 const peers=t.collected.ask.map(z=>z.peer)
 assert.equal(new Set(peers).size,people.length)
 assert(t.collected.ask.every(z=>z.peer!==z.i))
})
validate('全员基于同一版本互评但关注点不同',()=>{
 const list=people.map((p,i)=>a.buildContext(t,i,1))
 assert(list.every(o=>o.slim.text===list[0].slim.text&&o.deps.length===people.length))
 assert.equal(new Set(list.map(o=>o.question)).size,people.length)
})
validate('材料改变时旧汇合记录失效',()=>{const saved=t.posts[0].text;t.posts[0].text='已改变';assert.throws(()=>a.buildContext(t,3,1));t.posts[0].text=saved})
validate('仅明确追问才触发补答',()=>{
 t.posts.push({i:3,stage:1,text:'回应 @2 的意见。追问 @1 怎么检查换行？',source:'ab'})
 assert.equal(a.directQuestions(t,0).length,1)
 assert.equal(a.directQuestions(t,1).length,0)
})
validate('不允许接收带私注的回稿',()=>{t.posts[0].privateNote=true;assert.throws(()=>a.bundle(t));delete t.posts[0].privateNote})
validate('不足预算就停',()=>assert.throws(()=>a.reservePrice({estimated:9.99},a.flash,7200,8000),/budget/))
const tag='11111111aa22b2'
const prompt=a.deskText(a.buildContext(t,3,0),tag,0)
const state={busy:false,model:true,all:[{role:'AXStaticText',value:prompt},{role:'AXButton',description:'复制回答'}]}
validate('提示词内的标记不算真实回复',()=>assert.equal(a.extractReply(state,tag),undefined))
state.all.push({role:'AXStaticText',value:'H'+tag+'正文包含有效的核对编号和确认条件。Z'+tag})
validate('回执需完整匹配本轮',()=>{assert(a.extractReply(state,tag));assert(!a.extractReply(state,tag.replace(/1/,'b')))})
validate('生成中或型号不符不记成稿',()=>{assert(!a.extractReply({...state,busy:true},tag));assert(!a.extractReply({...state,model:false},tag))})
validate('外部链接或本机路径不得自动转发',()=>assert.throws(()=>a.deskText({messages:[{content:'请打开 https://example.org/并输入'}]},tag,0)))
validate('长篇 Gemini 稿件中只选工具栏的输入框，不会改动回答及代码',()=>{
 const field={role:'AXTextArea',description:'问问 Gemini',value:'',enabled:true}
 const area={role:'AXScrollArea'},toolbar=[{role:'AXButton',description:'附加'},{role:'AXButton',title:'Neon 高，选择模型'}]
 const answer=[{role:'AXRow'},area,{role:'AXTextArea',value:'问问 Gemini'},...toolbar,...Array(31).fill({role:'AXTextArea',description:'Python',value:'test'})]
 const panel=[area,field,...toolbar,...answer]
 assert.equal(a.meetingEditorField('neon',panel),field)
 assert(!a.meetingEditorField('neon',answer))
 assert(!a.meetingEditorField('neon',[area,field,...toolbar,...panel]))
 assert(!a.meetingEditorField('sonnet',panel))
 field.value='已写入的任务';field.description=''
 assert.equal(a.meetingEditorField('neon',panel),field)
})
validate('展开的 Gemini 边栏和重复工具按钮不能被当作四个编辑器',()=>{
 const action=(ref,title,w=44,role='AXButton')=>({role,enabled:true,actions:['AXPress'],ref,title,bounds:{w,h:32}})
 const btn=action('e71','发起新对话',230),edit={role:'AXTextArea',value:'',description:'问问 Gemini'}
 const aliases=[1,2,3,4].map(n=>action('e10'+n,'发起新对话'))
 const panel=[btn,{role:'AXOutline'},{role:'AXRow'},{role:'AXSplitter'},{role:'AXGroup'},{role:'AXScrollArea'},edit,action('e81','附加'),action('e82','Neon 高，选择模型'),{role:'AXRow'},{role:'AXTextArea'},...aliases]
 assert.equal(a.meetingEditorField('neon',panel),edit)
 assert.equal(a.geminiNew(panel),btn)
 assert.equal(a.geminiNew(aliases),undefined)
 assert.equal(a.geminiNew([btn,...panel]),undefined)
})
validate('只识别专用 Claude 新对话中的已知介绍页，不能确认授权或改变偏好',()=>{
 const node=(ref,role,title)=>({ref,role,title,enabled:true,actions:['AXPress']})
 const skip=node('e6','AXButton','暂不')
 const q={title:'新建对话 - Claude',all:[node('e1','AXHeading','使用快速书写，随时随地听写'),node('e2','AXStaticText','右 Command 键'),node('e3','AXStaticText','您说的话会直接出现在光标处。'),skip,node('e7','AXButton','开启')]}
 assert.equal(a.laterForAnnouncement(q),skip)
 assert.equal(a.laterForAnnouncement({...q,title:'Claude'}),undefined)
 assert.equal(a.laterForAnnouncement({...q,title:'Claude',all:[node('e0','AXWebArea','新建对话 - Claude'),...q.all]}),skip)
 for(const change of [{all:[...q.all,node('e8','AXButton','允许')]},{model:true},{draft:'private'},{title:'其他 - Claude'},{busy:true},{editor:{}}])assert.equal(a.laterForAnnouncement({...q,...change}),undefined)
})
validate('新写入的成果能保护长任务，旧文件、链接和依赖缓存不算进展',()=>{
 const target=path.join(dir,'job');fs.mkdirSync(target)
 const deps=path.join(target,'node_modules');fs.mkdirSync(deps);fs.writeFileSync(path.join(deps,'p'),'x')
 fs.symlinkSync(path.join(deps,'p'),path.join(target,'link'))
 assert.equal(a.recentOutput(target,Date.now()-20000),false)
 const leaf=path.join(target,'work');fs.mkdirSync(leaf)
 fs.writeFileSync(path.join(leaf,'check.md'),'work')
 assert.equal(a.recentOutput(target,Date.now()-10000,Date.now()+300),true)
 assert.equal(a.recentOutput(target,Date.now()+1000,Date.now()+2000),false)
})
validate('作品只能属于当前问题，不能把相邻发言或旧标签页记成新交付',()=>{
 const card=(n,title,selected)=>({role:'AXButton',description:title,enabled:true,ref:'e'+n,actions:['AXPress'],selected})
 const tag='0123456789abcd',prev='11111111111111',text='会谈单'+tag+' · 一个问题',title='观点对照图',source='作品《'+title+'》已经准备好。你可以查看这份 evidence.html 文件，使用两列检查原文与回复，或在窄屏中逐条返回具体证据。'
 const q={editor:{ref:'e87'},model:true,send:[],busy:false,all:[{role:'AXHeading',description:text},card(2,source),card(3,'复制回答'),card(4,title,true),card(5,'代码',false),card(6,'预览',true)]}
 const h=a.sum(text)
 assert.equal(a.neonArtifact(q,tag,h)?.name,'evidence.html')
 for(const change of [{draft:'草稿'},{model:false},{busy:true},{all:q.all.filter(e=>e.ref!=='e3')},{all:[...q.all,{role:'AXHeading',description:'会谈单'+prev}]}])assert.equal(a.neonArtifact({...q,...change},tag,h),undefined)
 assert(!a.neonArtifact(q,tag,a.sum(text+'foo')))
})
validate('只收闭合源码，排除输入框、截断和多重结果',()=>{
 const code='<!doctype html><html><title>证据</title></html>'
 const elem=(ref,value)=>({ref,role:'AXTextArea',value})
 const go=all=>a.checkedHTML({all},'e11')
 assert.equal(go([elem('e12',code)]),code)
 for(const all of [[elem('e11',code)],[elem('e13',code.slice(0,-10))],[elem('e12',code),elem('e13',code)]])assert.equal(go(all),undefined)
})
validate('分屏长文按同一回合收取，输入框和作品编辑器不能混入正文',()=>{
 const entry=(role,value,ref='e87')=>({ref,role:'AX'+role,value})
 const s='a123b456c78901',title=entry('Heading','会谈单'+s)
 const q={editor:{ref:'e11'},model:true,busy:false,all:[title,entry('TextArea','H'+s+'这是第一句。'),entry('TextArea','这段不能被当成正文','e11'),entry('TextArea','完整结论。Z'+s),entry('Button','复制回答'),entry('TextArea','<html>另一个标签页</html>')]}
 assert.equal(a.extractReply(q,s),'这是第一句。\n完整结论。')
 assert(!a.extractReply({...q,busy:true},s))
 assert(!a.extractReply({...q,all:[title,entry('Button','复制回答'),entry('TextArea','H'+s+'后面的作品也不能混成原文。Z'+s)]},s))
})
validate('展开作品输入长评以后，滚动区改为镜像正文，仍能认回原稿',()=>{
  const edit={role:'AXTextArea',description:'问问 Gemini',value:'会谈单0123456789abcd · 专用稿件'.repeat(440)}
  const toolbar=[{role:'AXButton',description:'附加'},{role:'AXButton',description:'Neon 高，选择模型'}]
  const panel=[{role:'AXRow'},{role:'AXScrollArea',value:edit.value},edit,...toolbar]
  assert.equal(a.meetingEditorField('neon',panel),edit)
  panel[1].value='不同的文字'
  assert.equal(a.meetingEditorField('neon',panel),null)
  const other={...edit,description:'Python'}
  assert.equal(a.meetingEditorField('neon',[{role:'AXRow'},{role:'AXScrollArea',value:edit.value},other,...toolbar]),null)
})
const ask=(msg,i=0)=>a.directQuestions({...t,posts:[{i:3,stage:1,text:msg,source:'srca'}]},i)
validate('粗体、列表、中文全角和实名追问能指回同一个负责人',()=>{
 for(const line of ['**追问 @1 问题**：请给出原句。','- 追问 @Codex：请给出原句。','追问：＠1 请给出原句。','3. **追问 @1** 请给出原句。'])assert.equal(ask(line)[0].text,'请给出原句。')
})
validate('内联代码的辅助功能换行不能截断真正的问题',()=>{
 const list=ask('追问 @1：他援引\nbutton.type\n出自哪一行？前后是同一件事吗？\n二、换个话题')
 assert.equal(list[0].text,'他援引 button.type 出自哪一行？前后是同一件事吗？')
})
validate('引文、代码示例、自己点名和已撤回的发言都不会触发补答',()=>{
 for(const s of ['> 追问 @1：不应触发','~~~\n追问 @1：不应触发\n~~~','“追问 @1：不应触发”','追问 @10：不应触发'])assert.equal(ask(s).length,0)
 assert.equal(ask('追问 @4：这是我的自问。',3).length,0)
 assert.equal(a.directQuestions({...t,posts:[{i:2,stage:1,source:'proof',text:'追问 @1 为什么？',withdrawn:true}]},0).length,0)
})
validate('生成时短暂隐藏型号，只读等待，不把别的窗口或错误型号计入收稿',()=>{
 const tag='0123456789abcd',op={model:'relay:neon',pid:442,window:75,pressed:2,ackAt:3,preSend:{model:true}}
 const q={binding:{pid:442,window:75},model:false,busy:true,draft:'',all:[{role:'AXHeading',description:'会谈单'+tag}]}
 assert.equal(a.waitingForPicker(q,op,tag),true)
 for(const changed of [{busy:false},{draft:'hello'},{model:true},{binding:{pid:442,window:77}},{all:[{role:'AXHeading',description:'会谈单aaaaaaaaaaaaaa'}]}])assert(!a.waitingForPicker({...q,...changed},op,tag))
 assert(!a.waitingForPicker(q,{...op,ackAt:undefined},tag))
 assert(!a.waitingForPicker(q,{...op,preSend:{model:false}},tag))
 assert(!a.extractReply(q,tag))
})
console.log('verified',tested.length)
}finally{process.env.HOME=home;fs.rmSync(dir,{recursive:true,force:true})}
