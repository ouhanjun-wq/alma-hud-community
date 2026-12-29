const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{const b=await chromium.launch();try{
for(const [width,colorScheme] of [[1240,'light'],[390,'dark'],[320,'light']]){
 const p=await b.newPage({viewport:{width,height:780},colorScheme})
 await p.goto('file://'+process.cwd()+'/Learning.html')
 await p.locator('summary').first().click()
 if(width===1240)await p.screenshot({path:'lessons.jpg'})
 await p.getByText('507 篇上游复盘',{exact:true}).click()
 assert.equal(await p.locator('li:visible').count(),507)
 await p.locator('input').fill('011')
 assert.equal(await p.locator('li:visible').count(),3)
 await p.locator('input').fill('094')
 assert.equal(await p.locator('li:visible').count(),0)
 await p.getByText('实践手册',{exact:true}).click()
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width)
 console.log(width,colorScheme,'PASS');await p.close()
}
}finally{await b.close()}})()
