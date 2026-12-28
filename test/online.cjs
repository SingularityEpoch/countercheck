// Public, anonymous reads only. A successful HTTP response alone cannot identify a release.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const base='https://singularityepoch.github.io/countercheck/';
const files=['index.html','app.js','engine.js','reports.js','style.css','checks.js','qwen.js','bge.js','v2.js'];
async function check(file){
  const u=new URL(file==='index.html'?'':file,base);
  const r=await fetch(u,{redirect:'error',signal:AbortSignal.timeout(15000)});
  assert.equal(r.status,200,u.href+' '+r.status);
  const data=Buffer.from(await r.arrayBuffer());
  assert.ok(data.equals(fs.readFileSync(path.join(__dirname,'../dist',file))),u.href+' content differs');
  console.log('200, exact match',u.href,data.length);
}
(async()=>{
  const tries=process.argv.includes('--wait')?20:1;
  for(let n=1;n<=tries;n++){
    try{await Promise.all(files.map(check));return}
    catch(e){if(n===tries)throw e; console.log('Deployment pending:',e.message);await new Promise(r=>setTimeout(r,9000))}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
