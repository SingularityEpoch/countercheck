const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true});
 try{
 const p=await browser.newPage();
 p.on('pageerror',e=>console.log(e.message));p.on('console',m=>console.log(m.type(),m.text().slice(0,140)));
 p.on('response',r=>{if(!r.ok()||r.url().includes('.onnx'))console.log(r.status(),r.url().split('?')[0].slice(0,120))});
 await p.goto('http://127.0.0.1:4860/');
 for(const model of ['bge','qwen']){
 const result=await p.evaluate(model=>new Promise((resolve,reject)=>{
   const w=new Worker('./'+model+'.js',{type:'module'});
   w.onerror=()=>reject(Error('worker unavailable'));
   w.onmessage=e=>{if(e.data.error)reject(Error(e.data.error));if(e.data.labels)resolve(e.data.labels);if(e.data.debug)console.log('raw',JSON.stringify(e.data.debug));if(e.data.step)console.log('inference',e.data.step)};
   w.postMessage(['公司赚的钱更多了','这意味着主营业务已经复苏','经营现金流也在增长','扣非净利润增加','未来的增长有保障','销售收入下滑','生意越做越大','这一年多挣了不少']);
   setTimeout(()=>reject(Error('model timeout')),240000)
 }),model);
 console.log(model+' actual labels',JSON.stringify(result));
 if(result.length!==8)throw Error('invalid output');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
