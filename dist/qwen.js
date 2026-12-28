// Optional real in-browser model. Only static model resources are requested.
// A single constrained label routes an evidence check, never a financial figure.
let generator;
const id='onnx-community/Qwen2.5-0.5B-Instruct';
const tags=['sales','profit','adjusted','cash','recovery','durable','cause','other'];
const system='请将用户提供的财报短句分类。只回答最贴切的一种类别名称，不解释。可选类别：营收、净利润、扣非净利润、现金流、主业复苏、未来预期、原因、其他。';
const choices=['营收','净利润','扣非净利润','现金流','主业复苏','未来预期','原因','其他'];
const examples=['卖货的收入比上年高','企业盈利少了','剔除非经常性损益后利润增长','经营活动现金净流出','核心业务好转','明年还会继续吗','主要是提价带来的','市值很高'].flatMap((content,i)=>[{role:'user',content},{role:'assistant',content:choices[i]}]);
self.onmessage=async ({data})=>{
 try{
   if(!Array.isArray(data)||data.length>8||data.some(x=>typeof x!=='string'||x.length>240))throw Error('输入无效');
   if(!generator){
     const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js');
     env.allowLocalModels=false;
     env.backends.onnx.wasm.numThreads=1;
     generator=await pipeline('text-generation',id,{device:'wasm',dtype:'q8',progress_callback:p=>{
       if(p.status==='progress'&&p.file?.endsWith('.onnx'))self.postMessage({progress:Math.round(p.progress||0)});
     }});
   }
   const labels=[];
   for(const sentence of data){
     self.postMessage({step:labels.length+1});
     const response=await generator([{role:'system',content:system},...examples,{role:'user',content:sentence}],{max_new_tokens:9,do_sample:false});
     const value=response[0].generated_text.at(-1).content.trim();
     self.postMessage({debug:value});
     const i=choices.indexOf(value.replace(/[。！.]/g,''));
     labels.push(i<0?'other':tags[i]);
   }
   self.postMessage({labels});
 }catch(e){self.postMessage({error:e.message?.slice(0,160)||'模型不可用'})}
};
