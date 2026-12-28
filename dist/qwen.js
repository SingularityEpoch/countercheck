// Optional real in-browser model. Only static model resources are requested.
// A single constrained label routes an evidence check, never a financial figure.
let generator;
const id='onnx-community/Qwen2.5-0.5B-Instruct';
const tags=['sales','profit','adjusted','cash','recovery','durable','cause','other'];
const system='以下是一个分类任务。只返回一个最相关的词语：营业收入、净利润、扣非净利润、现金流、主业复苏、未来、原因、其他。';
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
     const response=await generator([{role:'system',content:system},{role:'user',content:'请判断“'+sentence+'”最符合哪个类别？'}],{max_new_tokens:12,do_sample:false});
     const value=response[0].generated_text.at(-1).content.trim();
     self.postMessage({debug:value});
     const match=value.match(/营业收入|净利润|扣非净利润|现金流|主业复苏|未来|原因|其他/);
     const i=['营业收入','净利润','扣非净利润','现金流','主业复苏','未来','原因','其他'].indexOf(match?.[0]);
     labels.push(i<0?'other':tags[i]);
   }
   self.postMessage({labels});
 }catch(e){self.postMessage({error:e.message?.slice(0,160)||'模型不可用'})}
};
