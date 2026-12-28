// Expected labels specified before running this evaluation.
const expected=["profit","profit","profit","adjusted","adjusted","adjusted","sales","sales","sales","cash","cash","cash","recovery","recovery","recovery","durable","durable","durable","cause","cause","cause","other","other","other"];
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true});
 try{
 const p=await browser.newPage();
 p.on('pageerror',e=>console.log(e.message));p.on('console',m=>console.log(m.type(),m.text().slice(0,140)));
 p.on('response',r=>{if(!r.ok()||r.url().includes('.onnx'))console.log(r.status(),r.url().split('?')[0].slice(0,120))});
 await p.goto('http://127.0.0.1:4860/');
 const groups=[['这家公司赚的钱更多了','主营业务已经复苏','现金流也在改善','营收在涨','归母净利润和经营现金流也在增长','扣非净利润增长超过15%','增长可以持续','经营现金流增长超过30%'],...[["今年公司少赚了一些","最终落袋的盈利提高了","股东应占溢利下降","把特殊收益扣掉后公司净利上升","扣除偶发损益后盈利走低","剔除一次性项目后赚得更少","全年卖东西的收入更多了","营业规模有所收缩"],["销售额正在下降","日常经营带来的现金少了","经营活动净现金流入上升","公司经营净流量下滑","核心生意已经走出低谷","主营板块出现回暖迹象","经营基本面在变好","这样的势头还能保持吗"],["往后的盈利也能不断上升","未来几年能继续扩张","主要得益于降价促销","回暖是因为成本压力缓解","订单增加拉动业绩","公司更换了董事长","股本结构改变了","研发费用率再创新高"]]];
 for(const group of groups){
 const result=await p.evaluate(group=>new Promise((resolve,reject)=>{
   const w=new Worker('./bge.js',{type:'module'});
   w.onerror=()=>reject(Error('worker unavailable'));
   w.onmessage=e=>{if(e.data.error)reject(Error(e.data.error));if(e.data.labels)resolve(e.data.labels);if(e.data.step)console.log('inference',e.data.step)};
   w.postMessage(group);
   setTimeout(()=>reject(Error('model timeout')),240000)
 }),group);
 console.log('BGE sample labels',JSON.stringify(result));
 if(result.length!==8)throw Error('invalid output');
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
