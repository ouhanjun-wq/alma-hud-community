const fs=require('fs'),assert=require('node:assert/strict'),{chromium}=require('playwright')
;(async()=>{const browser=await chromium.launch();try{
const p=await browser.newPage()
await p.route('http://127.0.0.1:17181/',route=>route.fulfill({contentType:'text/html',body:'<html><body><main></main></body></html>'}))
await p.goto('http://127.0.0.1:17181/')
await p.addScriptTag({path:'AlmaHUD/plugins/hud-suite/web/goals.js'})
let outcome=await p.evaluate(()=>{
 const c={scope:'live',threadId:'unit1'}
 window.hudGoalContext=()=>c
 const i=(key,main,action='new')=>HUDGoals.importPlans(c,[{main,key,action,keep:['保留图标'],children:['验证','验证'],source:'本机提取',route:'群聊'}])
 const read=()=>HUDGoals.snapshot(c)
 i('1','部署 Windows');const n=read().items.length;i('1','重复');const dup=read().items.length
 i('2','部署 Mac','revise');const revised=read().title
 i('3','能不能查一下','question');const afterQuestion=read().items.length
 const storageKey='hud_v3_goals:1:thread:unit1',data=JSON.parse(localStorage[storageKey])
 const userChange={...data.history.find(x=>x.action==='更新自动目标').changes[0],text:'手动保留',v:data.history.length+1}
 data.history.push({id:userChange.id,changes:[userChange],v:userChange.v,action:'手改',at:Date.now(),source:'本人'})
 localStorage[storageKey]=JSON.stringify(data)
 i('4','尝试覆盖','revise')
 return [n,dup,revised,afterQuestion,read().title,HUDGoals.snapshot({scope:'live',threadId:'unit2'})?.title]
})
console.log(outcome);assert.deepEqual(outcome.slice(0,5),[3,3,'部署 Mac',3,'手动保留']);assert.notEqual(outcome[5],'手动保留')
}finally{await browser.close()}})()
