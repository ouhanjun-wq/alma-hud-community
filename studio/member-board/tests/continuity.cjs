const {chromium}=require('playwright'),assert=require('assert').strict
;(async()=>{const b=await chromium.launch();try{const p=await b.newPage({viewport:{width:1170,height:825}})
await p.goto('file://'+process.cwd()+'/Board.html')
await p.waitForTimeout(1050)
let x=await p.evaluate(async()=>{
 const snap=()=>[...document.querySelectorAll('.odRing canvas')].map(c=>c.toDataURL())
 const a=snap();await new Promise(r=>setTimeout(r,450));const y=snap()
 const active=a.map((s,i)=>s!==y[i])
 const heights=[],positions=[]
 const box=document.querySelector('.odMember')
 await new Promise(resolve=>{function pass(){const p=box.querySelector('.odTask:last-child');heights.push(box.getBoundingClientRect().height);positions.push(p.getBoundingClientRect().top);if(t<3900)requestAnimationFrame(pass);else resolve()}pass()})
 const jump=a=>Math.max(...a.slice(1).map((v,i)=>Math.abs(v-a[i])))
 return {active,distinct:new Set(y).size,heightRange:[Math.min(...heights),Math.max(...heights)],jump:jump(positions),growth:Math.max(...heights)-heights[0],frames:heights.length}
})
console.log(x);assert.equal(x.distinct,6);assert(x.active.every(Boolean));assert(x.growth<1)
await p.click('#play')
await p.waitForTimeout(300)
const still=await p.evaluate(async()=>{const sample=()=>[...document.querySelectorAll('canvas')].map(x=>x.toDataURL()).join('');const a=sample();await new Promise(r=>setTimeout(r,320));return a===sample()})
console.log({still});assert(still)
for(let i=0;i<6;i++)await p.click('#again')
assert.equal(await p.locator('.odMember').count(),6)
await p.click('.odToggle');await p.click('.odToggle');await p.click('#motion')
assert.equal(await p.locator('canvas').count(),6)
}finally{await b.close()}})()
