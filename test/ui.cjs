// Optional. Uses an existing Playwright installation and Chromium.
const {chromium}=require(process.env.PLAYWRIGHT_PATH||'playwright');
const assert=require('node:assert/strict');
const online=process.argv.includes('--online');
const url=online?'https://singularityepoch.github.io/countercheck/':require('node:url').pathToFileURL(require('node:path').join(__dirname,'../dist/index.html')).href;
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
 try{
  for(let width of [1440,390]){
   const page=await browser.newPage({viewport:{width,height:width===390?844:960}});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(['error','warning'].includes(m.type()))errors.push(m.text())});
   page.setDefaultTimeout(online?20000:5000);
   const at=q=>page.locator(q),text=q=>at(q).innerText(),act=n=>at('[data-do="'+n+'"]').click();
   const response=await page.goto(url);
   if(online)assert.equal(response.status(),200);
   assert.match(await page.title(),/证伪者/);assert.equal(page.url(),url);
   assert.equal(await at('.claim').count(),3);
   assert.equal(await at('body').evaluate(n=>n.scrollWidth<=innerWidth),true);
   assert.match(await text('.headline'),/-47.93%/);
   await act('claim0');assert.match(await text('#content'),/32,184,570,372.28/);
   assert.match(await at('#content a').getAttribute('href'),/1223330640/);await at('#close').click();
   await act('audit');assert.match(await text('#content'),/检索/);await at('#close').click();
   await act('lab');await at('#field').selectOption('3');await at('#val').fill('0');
   assert.equal(await at('#preview .no').count(),1);await at('#val').fill('60');assert.equal(await at('#preview .no').count(),2);
   await act('pin');assert.match(await text('.ask'),/60%/);
   await act('save');await at('#rec').click();await act('open0');assert.match(await text('#content'),/自定条件/);
   await at('#content [data-do="replay0"]').click();await act('rewrite');await act('apply');assert.match(await text('.headline'),/数据支持/);
   assert.match(await text('.compare'),/1 \/ 1 \/ 1 → 2 \/ 0 \/ 0/);
   await act('feedback');await act('reason1');await at('#rec').click();await page.reload();
   assert.match(await text('#history'),/方向或阈值错误/);await act('delete0');await act('confirm');assert.equal(await at('.item').count(),1);
   await at('#home').click();await act('sample2');assert.match(await text('.headline'),/证据不足/);await act('next');assert.match(await text('.headline'),/8.39/);
   await at('#idea').fill('请告诉我应该买入吗');await at('#submit').click();assert.match(await text('#output'),/不提供交易/);assert.equal(await at('.report').count(),0);
   await act('sample3');assert.match(await text('.headline'),/数据支持/);
   await at('#about').click();assert.equal(await at('#content a').count(),8);
   await at('#close').click();assert.deepEqual(errors,[]);
   console.log('PASS',width,'px','trace, audit, two thresholds, save, replay, revision, feedback, persistence, delete, change year, risk, data links. No errors or warnings.');
   const v=action=>at('[data-v="'+action+'"]').click();
   const enter=async s=>{await at('#idea').fill(s);await at('#submit').click()};
   const fit=async()=>assert.equal(await at('body').evaluate(n=>n.scrollWidth<=innerWidth),true);
   await act('sample0');await enter('宁波银行净利润增长');assert.equal(await at('.report').count(),0);assert.match(await text('#output'),/公司/);
   await enter('业绩改善');assert.equal(await at('.claim').count(),0);await v('choose1');assert.match(await text('.headline'),/数据支持/);
   await enter('营收大幅下降');await v('choose1');assert.match(await text('.headline'),/矛盾/);
   await enter('经营现金流没跟上利润增速');assert.match(await text('.claim'),/58.84/);
   await act('sample0');await v('sides');assert.equal(await at('.side').count(),2);await v('time');
   await at('#threshold').waitFor();assert.doesNotMatch(await text('#extended'),/57.93|463.83/);
   await at('#threshold').fill('1001');await v('lock');assert.match(await text('#ruleError'),/阈值/);
   await at('#threshold').fill('0');await v('lock');assert.ok(await at('#threshold').isDisabled());
   assert.doesNotMatch(await text('#extended'),/57.93|463.83/);
   await v('reveal');assert.match(await text('.result'),/1 \/ 3/);assert.match(await text('.basebox'),/-17.76%/);await fit();
   await v('baseline');assert.equal(await at('#content a').count(),2);await at('#close').click();
   await v('reviseTime');assert.equal(await at('.claim').count(),3);assert.equal(await at('#period').inputValue(),'2025');
   await at('#qualityNav').click();await v('rerun');assert.match(await text('#score'),/134 \/ 134/);await fit();
   await v('try7');await at('[data-v="choose0"]').waitFor();assert.match(await text('#output'),/归母净利润/);await v('choose0');assert.match(await text('.headline'),/数据支持/);
   await at('#theme').click();assert.ok(await at('html.dark').count());await at('#theme').click();await at('#home').click();
   assert.deepEqual(errors,[]);console.log('PASS',width,'px','clarification, wrong issuer, comparison, replay lock, baseline, 134 probes and theme.');
   // Exercise missing-model recovery deterministically, independent of local Chrome's AI setup.
   // Only this second page load simulates a missing browser API. Real static assets are still used.
   await page.addInitScript(()=>Object.defineProperty(globalThis,'LanguageModel',{value:undefined,configurable:true}));
   await page.reload();await act('sample3');
   await at('#mode').click();await act('llm');await at('#submit').click();await at('[data-do="retry"]').waitFor();
   assert.match(await text('#output'),/不可用/);assert.equal(await at('.report').count(),0);
   await act('retry');assert.match(await text('.headline'),/数据支持/);assert.deepEqual(errors,[]);
   console.log('PASS',width,'px','simulated missing browser model, stale conclusion cleared, explicit retry. No errors or warnings.');
   await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
