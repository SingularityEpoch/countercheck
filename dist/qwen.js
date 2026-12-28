// Optional real in-browser model. Only static model resources are requested.
// A single constrained label routes an evidence check, never a financial figure.
let generator;
const id='onnx-community/Qwen2.5-0.5B-Instruct';
const tags=['sales','profit','adjusted','cash','recovery','durable','cause','other'];
const system='将句子分类，输出正确选项字母。A 营业收入，B 净利润，C 扣非净利润，D 现金流，E 主业复苏，F 未来持续性，G 原因，H 其他。';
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
     const prompt='<|im_start|>user\n'+system+'\n句子：卖货的收入比上年高\n答案：A\n句子：企业盈利少了\n答案：B\n句子：剔除一次性损益后利润增长\n答案：C\n句子：经营活动现金净流出\n答案：D\n句子：核心业务好转\n答案：E\n句子：明年还会继续吗\n答案：F\n句子：主要是提价带来的\n答案：G\n句子：市值很高\n答案：H\n句子：'+sentence+'<|im_end|>\n<|im_start|>assistant\n答案：';
     const response=await generator(prompt,{max_new_tokens:2,do_sample:false,return_full_text:false});
     const value=response[0].generated_text.trim();
     self.postMessage({debug:value});
     const i='ABCDEFGH'.indexOf(value[0]);
     labels.push(i<0?'other':tags[i]);
   }
   self.postMessage({labels});
 }catch(e){self.postMessage({error:e.message?.slice(0,160)||'模型不可用'})}
};
