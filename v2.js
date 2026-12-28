'use strict';
// Finance logic is shared with the CLI. Model labels are never accepted as data.
const vb=(action,text,cls='')=>'<button type="button" data-v="'+action+'" class="'+cls+'">'+text+'</button>';
const pdfNote=f=>f.code!=='000651'?null:f.y===2024?
 {url:'https://static.cninfo.com.cn/finalpage/2025-04-28/1223330631.PDF#page=35',page:'35',text:'公司将经营现金流净额的降幅主要归于渠道模式和市场变化等因素。'}:
 {url:'https://static.cninfo.com.cn/finalpage/2026-04-29/1225250396.PDF#page=29',page:'29–30',text:'公司提到两项现金流入增加，分别来自销售商品及提供劳务、其他经营相关活动。'};
function noteBlock(f){
 const n=pdfNote(f);
 return n?'<div class="origin"><b>管理层解释</b>　'+n.text+'这是公司对变动的解释，尚未独立验证因果。 '+link(n,'年报全文第 '+n.page+' 页')+'</div>':''
}
function evidenceText(f){
 const n=pdfNote(f);
 return ['延伸检查 · 四项经营指标是否同步增长？',...f.metrics.map(m=>m.name+' '+E.pct(m.display)),...(n?['管理层解释（非独立因果证明） '+n.text+' '+n.url]:[])]
}
function reportRibbon(r){
 if(!r.ids.length)return '';
 let m=r.f.metrics;
 let focus=m.filter(x=>x.display<=0).length;
 return '<div class="focus"><strong>'+r.f.name+'　'+r.f.y+'</strong><span>'+(focus===0?'四项指标均增长，仍需区分当期事实与未来推断':focus===4?'四项指标均未增长，请复核原有假设':(4-focus)+' 项增长，'+focus+' 项未增长。哪些证据会改变你的判断？')+'</span>'+vb('sides','看正反证据 ↓','quiet')+'</div>'
}
function debate(r){
 if(!r.ids.length)return '';
 const f=r.f,m=f.metrics;
 const side=(positive)=>{
   const arr=m.filter(a=>positive?a.display>0:a.display<=0);
   return '<div class="side '+(positive?'yes':'no')+'"><h3>'+icon(positive?'yes':'no')+(positive?'支持改善':'需要复查')+' · '+arr.length+' 项</h3>'+
    (arr.map(a=>btn('metric'+a.i,a.name+'<b>'+E.pct(a.display)+' ↗</b>','lrow')).join('')||'<p class="small">这一侧暂无匹配指标。四个指标无法覆盖全部经营情况。</p>')+'</div>'
 };
 return '<div id="debate" class="panel pad"><div class="line"><h2>经营指标是否同步改善？</h2>'+vb('time','用下一期验证 →','primary')+'</div><p class="small">延伸检查 · 以各指标同比大于 0% 为改善标准。点击数字可查原值，不改变上方原句判断。</p><div class="twos">'+side(true)+side(false)+'</div>'+noteBlock(f)+'<p>还缺哪些证据？'+(m[3].display<0?'经营现金流下降，先核对销售收现和应收账款变化，再判断回款是否转弱。':m[0].display<=0?'经营现金流增长，收入却未同步增长。还需区分销售收现与其他经营现金流入。':'四项指标同向也不能证明可持续性。再查产品销量、毛利率及下一期回款。')+'</p></div>'
}
let timeline=null;
function replayScreen(){
 const box=$('extended'), t=timeline||{code:'000651',step:0}, f=E.facts(reports,t.code,2024);
 const picker='<select id="replayCompany" aria-label="回放公司" '+(t.step?'disabled':'')+'>'+Object.keys(reports).map(c=>'<option value="'+c+'" '+(t.code===c?'selected':'')+'>'+reports[c].name+'</option>').join('')+'</select>';
 let html='<div class="title"><h1>历史回放</h1>'+picker+'</div><div class="stages">'+['读当期报告','锁定判断标准','揭晓下一期'].map((a,i)=>'<span class="'+(i<=t.step?'lit':'')+'">0'+(i+1)+'　'+a+'</span>').join('')+'</div>';
 const sourceBar=g=>'<div class="line muted"><b>'+g.name+' · '+g.y+' 年报</b>'+link(g,g.date+' 披露 · 第 '+g.page+' 页')+'</div>';
 html+='<div class="panel pad">'+sourceBar(f)+'<div class="metrics">'+f.metrics.map(a=>vb('old'+a.i,a.name+'<strong>'+E.pct(a.display)+'</strong>')).join('')+'</div>'+noteBlock(f)+'</div>';
 if(t.step<2){
   html+='<div class="panel pad"><h2>'+(t.step?'已锁定，下一期会符合你的预期吗？':'如果经营全面好转，下一年哪些指标必须增长？')+'</h2><p class="muted">每个选中指标的年度同比都必须严格高于设定值。任一未满足，就需要复查这个假设。</p>';
   html+='<div class="rulegrid">'+f.metrics.map((a,i)=>'<label><input type="checkbox" name="pick" value="'+i+'" '+((t.picks||[0,1,3]).includes(i)?'checked ':'')+(t.step?'disabled':'')+'>'+a.name+'</label>').join('')+'</div>'+
   '<div class="line wrapline"><label>同比 &gt;　<input type="number" aria-label="回放增速阈值" id="threshold" min="-100" max="1000" required step="0.01" value="'+(t.threshold||0)+'" '+(t.step?'disabled':'')+'> %</label><div class="actionsInline">'+(t.step?vb('reset','重新设置')+vb('reveal','揭晓 2025 年报 →','primary'):vb('lock','锁定条件','primary'))+'</div></div><p role="alert" id="ruleError"></p></div>';
 }else{
   const g=E.facts(reports,t.code,2025);
   if(g.metrics.some((a,i)=>a.prev!==f.metrics[i].value))throw Error('相邻报告口径或比较值有变，请先核实重述。');
   const pass=t.picks.filter(i=>g.metrics[i].display>t.threshold);
   const change=100*(g.metrics[3].now/f.metrics[3].before-1);
   html+='<div class="panel pad">'+sourceBar(g)+'<h2 class="result '+(pass.length===t.picks.length?'yes':'no')+'">'+pass.length+' / '+t.picks.length+' 项满足条件，'+(pass.length===t.picks.length?'暂未触发复查':'需要复查原假设')+'</h2>'+
    t.picks.map(i=>vb('new'+i,'<b>'+E.names[i]+'</b><span>同比 &gt; '+t.threshold+'%</span><b>'+E.pct(g.metrics[i].display)+'</b><b class="'+(pass.includes(i)?'yes">满足':'no">未满足')+'</b>','checkline')).join('')+
   '<div class="basebox"><h3>换个基期，经营现金流还算改善吗？</h3><p>2025 年比 2024 年 '+E.pct(g.metrics[3].display)+'，与 2023 年相比则为 <b>'+E.pct(change)+'</b>。'+(g.metrics[3].display>0&&change<0?'同比反弹，仍低于两年前的水平。':'两个基期对应不同的问题。')+'</p>'+
   '<div class="three">'+[f.metrics[3].before,f.metrics[3].now,g.metrics[3].now].map((v,i)=>'<span>'+(2023+i)+' 年　<b>'+money(v)+'</b> 亿</span>').join('')+'</div><div class="actionsInline">'+vb('baseline','查看两期原值与公式','quiet')+'</div></div>'+noteBlock(g)+
   '<div class="actionsInline">'+vb('reviseTime','带着新证据复核','primary')+vb('reset','再试一次')+'</div></div>'
 }
 box.innerHTML=html+'<p class="small">历史练习 · 两期数据已在本地。锁定前本页只展示 2024 年报，刷新可重置。仅供事后复查，不预测未来或计算收益。</p>';
 $('replayCompany').onchange=e=>{timeline={code:e.target.value,step:0};replayScreen()};
}
function lockReplay(){
 const field=$('threshold'),picks=[...document.querySelectorAll('[name=pick]:checked')].map(x=>Number(x.value));
 if(!picks.length||!field.validity.valid){$('ruleError').textContent='请至少选一个指标，阈值为 −100 至 1000，最多两位小数。';return}
 timeline=Object.freeze({step:1,code:$('replayCompany').value,threshold:field.valueAsNumber,picks:Object.freeze(picks)});replayScreen()
}
const labelsCN=['营业收入','归母净利润','扣非净利润','经营现金流','主业复苏','可持续性','因果关系','其他'];
const labelCN=t=>labelsCN[E.tags.indexOf(t)]||'未识别';
const labInputs=['公司赚的钱更多了','这意味着主营业务已经复苏','经营现金流也在增长','扣非净利润增加','未来的增长有保障','销售收入下滑','生意越做越大','这一年多挣了不少'];
const labTarget=['profit','recovery','cash','adjusted','durable','sales','sales','profit'];
const labRuns=[
 ['Qwen 编号','52299659578',['adjusted','durable','cash','cash','cash','profit','profit','profit']],
 ['Qwen 中文','52300282447',Array(8).fill('other')],
 ['BGE 检索','52301606443',['profit','recovery','cash','adjusted','durable','other','sales','profit']]
];
function cachedPlan(input){
 // Only exact, verified, single-clause matches. No cached numbers or conclusions.
 const t=input.text.replace(/[。！]$/,'');
 if(input.text===E.examples[0][2])return {labels:['profit','recovery','cash'],via:'BGE 实测标签回放 · 本地复算'};
 const index=labInputs.indexOf(t), tag=labRuns.at(-1)[2][index];
 if(index<0||!tag||tag!==labTarget[index]||E.split(t).length!==1)return null;
 return {labels:[tag],via:'BGE 实测标签回放 · 非实时推理'}
}
function modelAudit(r){
 return !r.labels?'':'<p>模型原始标签　'+r.labels.map(labelCN).join(' / ')+'。口径与边界检查可覆盖标签。标签不参与金额或同比计算。</p>';
}
function modelLab(){
 const score=a=>a.filter((t,i)=>t===labTarget[i]).length;
 const latest=labRuns.at(-1)[2];
 return '<div class="panel pad"><h2>换个模型，结论会更可靠吗？</h2><p class="muted">Qwen2.5 0.5B 与 BGE 中文向量模型 · 浏览器内实际运行。8 个自拟短句反复调试，衡量语义标签匹配，不代表真实用户准确率。点击版本可看运行日志。</p>'+
 '<div class="three">'+labRuns.map(([name,id,labels])=>'<span>'+link({url:'https://github.com/SingularityEpoch/countercheck/actions/runs/'+id},name)+'　<b>'+score(labels)+' / 8</b></span>').join('')+'</div>'+
 '<p>另用 24 句新样例测试，规则加短语检索命中 13 句，BGE 命中 16 句。<a target="_blank" rel="noopener noreferrer" href="https://github.com/SingularityEpoch/countercheck/blob/main/docs/semantic-eval.json">查看逐句记录 ↗</a></p><p>明确指标按原文取证。模型与短语检索冲突时保留疑问，模型单独识别的财务指标需用户确认。</p>'+
 '<details open><summary>逐句对照 · 点击可复核通过校验的单句</summary>'+labInputs.map((s,i)=>'<div class="modelrow"><span>'+s+'<small>期望 '+labelCN(labTarget[i])+'</small></span>'+labRuns.map(a=>'<b class="'+(a[2][i]===labTarget[i]?'yes':'no')+'">'+labelCN(a[2][i])+'</b>').join('')+(latest[i]===labTarget[i]&&E.split(s).length===1?vb('try'+i,'复核'):'<small>不复用</small>')+'</div>').join('')+'</details><p class="small">三列依次为 Qwen 编号、Qwen 中文、BGE 检索。此表是固定的历史实测结果，点击「重新检测」仅运行本地规则用例，不会下载模型。other 包含无法解析的模型输出。</p></div>'
}
function qualityScreen(){
 const a=runChecks(E,reports),groups=[...new Set(a.map(x=>x.group))],passed=a.filter(x=>x.ok).length;
 const fmt=k=>E.status[k]||({stop:'拦截',异常:'程序异常'})[k];
 $('extended').innerHTML='<div class="title"><h1>评测中心</h1>'+vb('rerun','重新检测','primary')+'</div><div class="panel pad"><h2 id="score">'+passed+' / '+a.length+' 条本地回归检查通过</h2><p class="muted">96 条由 8 份年报、4 个指标和 3 种判断组合生成，另有 38 条边界用例。这里只测试核验引擎，不统计真实用户效果。</p>'+
 groups.map(group=>{
   const list=a.filter(x=>x.group===group),n=list.filter(x=>x.ok).length;
   return '<details '+(n<list.length?'open':'')+'><summary>'+group+'　<b class="'+(n===list.length?'yes':'no')+'">'+n+' / '+list.length+'</b></summary>'+list.sort((x,y)=>x.ok-y.ok).map(x=>'<div class="case"><span>'+reports[x.code].name+' '+x.y+'</span><b>'+esc(x.text)+'</b><span>预期 '+fmt(x.expect)+'</span><b class="'+(x.ok?'yes':'no')+'">实际 '+fmt(x.actual)+'</b></div>').join('')+'</details>'
 }).join('')+'</div>'+modelLab()
}
function clarify(input){
 const t=input.text.replaceAll(reports[input.code].name,'').replaceAll(reports[input.code].alias,'').replace(/[。？！?！\s]/g,'');
 const generic=/^(这家)?(公司)?(的)?(业绩|经营|经营情况|经营状况|表现)(已经|明显|正在|有所)?(改善|好转|好起来|更好|变好|增长|回暖)(了|吗)?$/.test(t);
 const vague=t.match(/^(归母净利润|营收|营业收入|净利润|扣非净利润|现金流|经营现金流)(显著|明显|大幅)(增长|上升|改善|下降|下滑)(了|吗)?$/);
 if(!generic&&!vague)return false;
 const metric=vague?.[1],direction=vague&&/下降|下滑/.test(vague[3])?'下降':'增长';
 const choices=generic?['营业收入增长','归母净利润增长','扣非净利润增长','经营现金流增长','营业收入增长，归母净利润增长，经营现金流增长']:[metric+direction,metric+direction+'至少10%',metric+direction+'至少20%'];
 renderChoices(input,generic?'你说的改善，想用什么来衡量？':'多大的变化才算明显？',choices);
 return true
}
let scopeChoices=[];
function renderChoices(input,question,choices){
 scopeChoices=choices;
 $('output').innerHTML='<div class="panel pad"><h2>'+question+'</h2><p>原句「'+esc(input.text)+'」</p><p class="muted">请选择口径再取证。选项会替换输入框中的原句，你也可以直接修改。</p><div class="actionsInline">'+choices.map((c,i)=>vb('choose'+i,esc(c))).join('')+btn('edit','自己修改','quiet')+'</div></div>'
}
function confirmModel(input,result,ai){
 if(!ai)return false;
 const uncertain=result.rows.filter(a=>a.method==='大模型'&&a.i!=null&&E.nearest(a.s).score<.30&&!/营收|营业收入|营业额|销售收入|净利|利润|盈利|现金流|扣非/.test(a.s));
 if(!uncertain.length)return false;
 const updated=result.rows.map(a=>uncertain.includes(a)?E.names[a.i]+'（'+a.s+'）':a.s).join('，');
 renderChoices(input,ai.via+' · 建议按「'+uncertain.map(a=>E.names[a.i]).join('、')+'」理解，是否符合原意？',[updated]);
 return true
}
function qwenOptions(){
 return '<h3>BGE · 中文语义检索</h3><p>用语义向量识别口语化的财务表述。点击同意后，在下次核验时从 jsDelivr 和 Hugging Face 下载运行库与数十 MB 的模型。在浏览器内计算，原句不发送给模型服务。外部站点会收到资源请求。</p>'+(location.protocol==='file:'?'<p>实时推理需要在线版或本地 HTTP 服务。</p>':btn('bge','同意按需加载 BGE',mode==='bge'?'primary':''))+'<h3>Qwen 2.5 · 端侧实验</h3><p>测试中仅命中 2 / 8，建议优先用本地分析或 BGE。选择后再次核验时，浏览器从 jsDelivr 与 Hugging Face 加载代码和数百 MB 模型，可能较慢。第三方收到网络请求，原句在浏览器内推理。缓存失败会再次下载。移动网络建议使用本地分析。</p>'+(location.protocol==='file:'?'<p>请通过在线版或本地 HTTP 服务使用此功能。离线文件可在评测中心复现已记录的标签。</p>':btn('qwen','同意按需加载 Qwen',mode==='qwen'?'primary':''))+'<p class="small">可在评测中心查看真实试验和误判。模型可能分类错误，请核对每个字段。</p>'
}
let qworker=null,cancelPending=null,workerMode='';
function cancelModel(){if(cancelPending)cancelPending()}
function localQwen(input){
 const bge=mode==='bge',name=bge?'BGE':'Qwen';
 if(workerMode!==mode){qworker?.terminate();qworker=null;workerMode=mode}
 const parts=E.split(input.text.replaceAll(reports[input.code].name,'').replaceAll(reports[input.code].alias,'').replaceAll(input.code,''));
 if(!parts.length||parts.length>8)throw Error('请保留 1 至 8 条判断。');
 $('output').innerHTML='<div class="panel pad"><h2 id="modelState">正在准备 '+name+' · 将加载模型资源</h2><p>加载和推理速度取决于设备、网络及可用内存。</p>'+vb('cancel','取消并切回本地分析')+'</div>';
 return new Promise((resolve,reject)=>{
   const stop=msg=>{clearTimeout(timeout);cancelPending=null;qworker?.terminate();qworker=null;reject(Error(msg))};
   const timeout=setTimeout(()=>stop(name+' 加载或推理超时，请检查网络与设备内存。'),240000);
   cancelPending=()=>stop('本次推理已取消');
   try{
     if(!qworker)qworker=new Worker(bge?'./bge.js':'./qwen.js',{type:'module'});
     qworker.onerror=()=>stop(name+' 运行环境不可用，请检查浏览器及网络。');
     qworker.onmessage=({data})=>{
       if(data.error)return stop(name+' 下载或推理失败，请检查模型站点访问与可用内存。');
       if(data.labels){clearTimeout(timeout);cancelPending=null;resolve({labels:data.labels,via:name+' · 本次端侧推理'});return}
       if($('modelState'))$('modelState').textContent=data.step?name+' 正在分析第 '+data.step+' / '+parts.length+' 句':'正在加载 '+name+' 模型 '+(data.progress?data.progress+'%':'…')
     };
     qworker.postMessage(parts)
   }catch{stop(name+' 不可用。请检查浏览器支持。')}
 })
}
function routeExtended(){
 const replay=location.hash==='#replay',quality=location.hash==='#quality';
 $('replayNav').classList.toggle('active',replay);
 $('qualityNav').classList.toggle('active',quality);
 $('extended').hidden=!replay&&!quality;
 try{if(replay)replayScreen();if(quality)qualityScreen()}catch(e){$('extended').textContent='数据异常，已停止。'+e.message}
 return replay||quality
}
function applyTheme(dark){
 document.documentElement.classList.toggle('dark',dark);document.getElementById('theme').textContent=dark?'☀':'☾';
 try{localStorage.setItem('cf-theme',dark?'dark':'light')}catch{}
}
try{applyTheme(localStorage.getItem('cf-theme')==='dark')}catch{}
document.getElementById('theme').onclick=()=>applyTheme(!document.documentElement.classList.contains('dark'));
document.addEventListener('click',e=>{
 const action=e.target.closest('[data-v]')?.dataset.v;
 if(!action)return;
 const n=Number(action.match(/\d+$/)?.[0]);
 try{
 switch(action.replace(/\d+$/,'')){
 case 'time':timeline={code:current.f.code,step:0};location.hash='#replay';return;
 case 'sides':$('debate').scrollIntoView({block:'center',behavior:'smooth'});return;
 case 'lock':return lockReplay();
 case 'reset':timeline={code:timeline.code,step:0};return replayScreen();
 case 'reveal':if(timeline?.step===1){timeline={...timeline,step:2};replayScreen();$('extended').querySelector('.result').scrollIntoView({block:'center'})}return;
 case 'baseline':{
   const a=E.facts(reports,timeline.code,2024),b=E.facts(reports,timeline.code,2025);
   show('经营现金流 · 换基期复算',link(a,'2024 年报 · '+a.date)+dataList(a,[3])+link(b,'2025 年报 · '+b.date)+dataList(b,[3])+'<p>（2025 年原值 ÷ 2023 年原值 − 1）× 100% = '+E.pct((b.metrics[3].value/a.metrics[3].prev-1)*100)+'。两份报告的 2024 年比较值已核对一致。</p>');return
 }
 case 'old':return trace(E.facts(reports,$('replayCompany').value,2024),[n]);
 case 'new':return trace(E.facts(reports,timeline.code,2025),[n]);
 case 'reviseTime':{
   const t=timeline;
   fill({code:t.code,y:2025,text:t.picks.map(i=>E.names[i]+'同比大于'+t.threshold+'%').join('，')});
   selectMode('local');current=null;location.hash='#check';return run(true)
 }
 case 'rerun':qualityScreen();return toast('已重新运行本地检查');
 case 'try':selectMode('local');fill({code:'000651',y:2024,text:labInputs[n]});location.hash='#check';current=null;return run(true);
 case 'choose':$('idea').value=scopeChoices[n];if($('idea').value.length>240)return invalidate();return run();
 case 'cancel':selectMode('local');return run()
 }
 }catch(e){$('extended').textContent='已停止，无法验证当前数据。'+e.message}
});
