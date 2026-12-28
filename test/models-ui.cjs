const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true});
 try{
   const url=process.argv.includes('--online')?'https://singularityepoch.github.io/countercheck/':'http://127.0.0.1:4860/';
   const p=await browser.newPage();p.setDefaultTimeout(250000);
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   p.on('request',r=>{if(r.method()!=='GET'||decodeURI(r.url().split('?')[0]).includes('多挣'))errors.push('unexpected request')});
   await p.goto(url);
   const at=q=>p.locator(q);
   for(const mode of ['bge','qwen']){
     await at('#mode').click();await at('[data-do="'+mode+'"]').click();
     await at('#idea').fill(mode==='bge'?'这一年多挣了不少':'经营现金流也在增长');
     await at('#submit').click();
     if(mode==='bge'){
       await at('[data-v="choose0"]').waitFor();assert.match(await at('#output').innerText(),/BGE · 本次端侧推理.*归母净利润/);
       await at('[data-v="choose0"]').click();
     }
     await at('.footnote').waitFor();
     assert.match(await at('.footnote').innerText(),/本次端侧推理/);
     assert.match(await at('.headline').innerText(),mode==='bge'?/数据支持/:/与数据矛盾/);
     await at('[data-do="audit"]').click();assert.match(await at('#content').innerText(),/模型原始标签/);await at('#close').click();
     console.log('PASS live',mode,'browser inference, explicit metric guard, audit trail')
   }
   assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
