// Chinese sentence embeddings. No prompts or user text are sent to model hosts.
let encoder,bank;
const tags=['sales','profit','adjusted','cash','recovery','durable','cause','other'];
const examples=[
 '营业收入同比增长|公司销售规模扩大|公司卖货的收入上升|生意规模缩小',
 '归母净利润增加|公司赚到更多钱|企业盈利变少|企业多挣了钱',
 '扣非净利润减少|剔除一次性收益后的盈利增长|扣除非经常性损益后净利润增加',
 '经营现金流同比下降|经营活动产生的现金流量净额增加|现金流显著改善',
 '主业复苏|主营业务好转|经营质量改善',
 '可持续增长|未来的表现更好|明年仍可保持增长',
 '增长主要因为提价|补贴推动了盈利提升|成本下降导致业绩变化',
 '市值上升|股息分红|不相关的问题|天气变化'
].flatMap((s,i)=>s.split('|').map(text=>({text,tag:tags[i]})));
self.onmessage=async({data})=>{
 try{
   if(!Array.isArray(data)||data.length>8||data.some(x=>typeof x!=='string'||x.length>240))throw Error('输入无效');
   if(!encoder){
     const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js');
     env.allowLocalModels=false;
     env.backends.onnx.wasm.numThreads=1;
     encoder=await pipeline('feature-extraction','Xenova/bge-small-zh-v1.5',{device:'wasm',dtype:'q8',progress_callback:p=>{
       if(p.status==='progress'&&p.file?.endsWith('.onnx'))self.postMessage({progress:Math.round(p.progress||0)});
     }});
     bank=(await encoder(examples.map(a=>a.text),{pooling:'cls',normalize:true})).tolist();
   }
   const labels=[];
   for(const sentence of data){
     self.postMessage({step:labels.length+1});
     const [vec]=(await encoder([sentence],{pooling:'cls',normalize:true})).tolist();
     const scores=bank.map((v,i)=>({tag:examples[i].tag,score:v.reduce((s,x,j)=>s+x*vec[j],0)})).sort((a,b)=>b.score-a.score);
     const best=scores[0],other=scores.find(x=>x.tag!==best.tag);
     labels.push(best.score>=.55&&best.score-other.score>=.025?best.tag:'other');
   }
   self.postMessage({labels});
 }catch(e){self.postMessage({error:e.message?.slice(0,160)||'模型不可用'})}
};
