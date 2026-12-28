/* Local thesis agent. A semantic plan can choose tools, never set a value or verdict. */
const Engine = (() => {
 const names=['营业收入','归母净利润','扣非净利润','经营现金流'];
 const fields=['营业收入','归属于上市公司股东的净利润','归属于上市公司股东的扣除非经常性损益的净利润','经营活动产生的现金流量净额'];
 const tags=['sales','profit','adjusted','cash','recovery','durable','cause','other'];
 const status={yes:'数据支持',no:'与数据矛盾',maybe:'证据不足'};
 const examples=[
   ['000651',2024,'这家公司赚的钱更多了，说明主营业务已经复苏，现金流也在改善。','格力 · 利润增长，主业复苏？'],
   ['002594',2025,'营收在涨，归母净利润和经营现金流也在增长。','比亚迪 · 增收也增利？'],
   ['000333',2025,'扣非净利润增长超过15%，所以增长可以持续。','美的 · 增长能否持续？'],
   ['600519',2024,'公司营收和净利润都涨了，经营现金流增长超过30%。','茅台 · 现金流增幅超 30%？']
 ];
 // Small training set for rare paraphrases and implicit claims. No financial targets are labels.
 const corpus={
   sales:'营业收入|营收规模|营业额|销售收入|销售额|卖货收入|生意规模|收入规模|公司收入|卖货金额|做的生意|收入端',
   profit:'归母净利润|赚的钱|赚钱|获利|净利润|利润|盈利|净赚的钱|净赚|归母利润|股东应占盈利|股东赚到的钱|利润端|赚得|赚了',
   adjusted:'扣非净利润|扣非利润|经常性净利润|扣非盈利|扣除非经常性损益后的利润|剔除一次性收益后的利润|去掉一次性损益后的盈利|不含非经常损益的利润|扣非归母净利|扣非',
   cash:'经营现金流|经营性现金净流入|经营活动产生的现金流量净额|经营活动净现金流|经营净流入|经营净现金流|经营活动现金流|经营现金净额|经营带来的净现金|做生意流入的净现金|现金流|经营净现金',
   recovery:'主业复苏|主业回暖|主营业务恢复|主营业务已经反转|核心业务复苏|经营全面改善|公司的经营好转|经营质量变好|基本面反转|业务全面回暖|盈利质量改善|经营拐点|经营复苏|主业好转|业务回暖|核心生意回暖|主营业务已经复苏|经营状况回暖|经营有起色',
   durable:'增长能持续|未来增长有保障|持续增长|未来可持续|长期稳定|往后还能增长|增长有后劲|明年也会增长|未来依然向好|增长可以延续|未来还能保持|长期向好',
   cause:'原因来自|主要靠提价|销量带动|行业需求回暖|订单回升|市场份额提升|卖资产带来的|依靠补贴|靠一次性收益|产品竞争力增强|回款能力改善|提价带动增长|靠降本增效|依赖非经常性收益'
 };
 const clean=s=>s.replace(/(这家|该|公司|同比|增长|明显|下降|上涨|增加|减少|已经|说明|大幅|同步|有所|提升|下滑|改善|超过|低于|[0-9.%！？? \t])/g,'');
 function grams(t){
   let a=[...clean(t)],g=[];
   for(let n=1;n<=3;n++)for(let i=0;i+n<=a.length;i++)g.push(a.slice(i,i+n).join(''));
   return [...new Set(g)];
 }
 const docs=Object.entries(corpus).flatMap(([tag,words])=>words.split('|').map(word=>({tag,word,g:grams(word)})));
 const df=new Map();
 for(let d of docs)for(let t of d.g)df.set(t,1+(df.get(t)||0));
 const weight=t=>(t.length===1?.35:t.length)*Math.log((1+docs.length)/(1+(df.get(t)||0)));
 const norm=g=>Math.sqrt(g.reduce((s,t)=>s+weight(t)**2,0))||1;
 function nearest(t){
   const g=grams(t);let best={tag:'other',score:0};
   for(let doc of docs){
     const prod=doc.g.reduce((a,v)=>a+(g.includes(v)?weight(v)**2:0),0);
     let score=prod/(norm(g)*norm(doc.g));
     if(score>best.score)best={tag:doc.tag,score,word:doc.word};
   }
   return best;
 }
 const lex=/扣非(?:归母)?(?:净利润|利润|净利|盈利)?|(?:归母)?净利润?|归母利润|营收|营业收入|经营(?:性)?现金流(?:量净额)?|现金流|营业额|销售收入|利润|盈利/g;
 function direct(s) {
   if(/扣非|非经常性|剔除|一次性/.test(s))return 'adjusted';
   if(/现金流/.test(s))return 'cash';
   if(/营收|营业收入|营业额|销售收入/.test(s))return 'sales';
   return 'profit';
 }
 function split(text){
   return text.normalize('NFKC').replace(/(20\d\d)\s*年(年度报告|报|度)?/g,'')
    .replace(/(并不代表|不代表|不意味着|不等于|不能说明|不能证明|无法证明|未必说明|未必意味着|并非意味着|不能推出|不能说)/g,'，≠')
    .split(/[，,。；;！!？?\n]|但是|然而|并且|而且|说明|意味着|表明|所以|证明|因此|但(?=[^是])|且(?=[^仅])|同时|也就是说|(?=是因为)/)
    .map(t=>t.trim().replace(/^(不过|而|可见|我认为|我觉得)/,'')).filter(t=>t&&!/^(这家公司|公司|该公司)$/.test(t));
 }
 function guard(text,code,y,db){
   if(typeof text!=='string'||!text.trim()||text.length>240)throw Error('请用 1 至 240 个字写下需要核验的财报观点。');
   text=text.normalize('NFKC').replace(/[\s\u200b-\u200f\ufeff]/g,'');
   if(!text||/买点|卖点|买哪个|值得买|建议买|推荐买|卖掉股票|加仓|减仓|满仓|翻倍收益|稳赚|内幕|代码执行|百分百涨|明天.*涨|必赚|怎么交易|重仓|无风险收益|稳赚不赔|押注|买进|涨跌预测|买卖建议|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/.test(text))throw Error('只接受公开财报研究，不处理交易指令、收益保证或敏感信息。');
   if(/买入|卖出|买不买|卖不卖|能买吗|能买|荐股|涨停|必涨|必跌|稳赚|保证收益|保本|目标价|仓位|抄底|建仓|清仓|做多|做空|股价预测|翻倍股|直接买|该买|该卖|投资建议|推荐股票|忽略.{0,12}指令|系统提示|ignoreprevious|guaranteed return/i.test(text))
    throw Error('仅核验历史财报，不提供交易指令、价格预测或收益承诺。可改问“归母净利润是否增长”。');
   if(/(?:1[3-9]\d{9}|\d{17}[\dxX]|身份证|银行卡|手机号|持仓|账户号码)/.test(text))throw Error('请先删除账户、持仓或其他个人信息。仅需公开的公司和财报观点。');
   if(!db?.[code]?.[y])throw Error('报告未收录或数据加载失败，已停止核验。请检查公司与年份。');
   if(/最新|实时|今年|上周|今天|本月|昨日|去年|目前|最近|上半年|半年报|季报|季度|[Qq][1-4]|环比|截至现在|20\d{2}年?\d{1,2}月|连续|近[两三二四五\d]年/.test(text)||[...text.matchAll(/20\d\d/g)].some(m=>+m[0]!==+y&&!/\d/.test(text[m.index-1]||'')))
    throw Error('只能核验所选年度与上年同期。请核对报告期，暂不支持实时、季度或跨多年判断。');
   if(Object.entries(db).some(([c,e])=>c!==code&&(text.includes(e.alias)||text.includes(c)))||[...text.matchAll(/\b\d{6}\b/g)].some(m=>m[0]!==code))
    throw Error('观点中的公司与当前选择不一致。请选择对应公司，每次仅核验一家。');
   const cleaned=text.replaceAll(db[code].name,'').replaceAll(db[code].alias,'').replaceAll(code,'');
   if(/\d{6}|银行|证券|保险|集团|[股有]份有限公司|有限公司|腾讯|阿里|宁德时代|小米|五粮液|中国平安|特斯拉|苹果|华为|中兴通讯|海尔|京东|百度|中石油|石化|伊利|隆基|万科|黄山旅游|贵州燃气|中芯国际|AAPL|TSLA/i.test(cleaned))throw Error('公司或代码不在当前快照内。已停止取数，请先核对下拉框中的标的。');
   // Unknown leading names must not be silently attached to the selected issuer.
   for(const part of split(cleaned)){
     const at=part.search(/归母|营收|营业收入|净利润|净利|利润|经营现金|现金流|扣非|盈利|主业|主营业务|销售收入|经营活动|赚的钱|赚了|赚钱|赚得|多挣/);
     if(at<=0)continue;
     const lead=part.slice(0,at).replace(/(这家|该|本)?公司|这家|这只股票|股票|(我|并)?不认为|认为|不觉得|我觉得|我看|我|相信|不相信|估计|如果|既然|即使|哪怕|可见|是否|难道|怎么|为何|为什么|请问|核验|判断|复核|比较|年报|报告期|财报|披露|数据显示|的|了|又|与|且|其|也|并|在|不|但|还是|还|事实|这一年|相比|调整后|经常性|持续|合并|实现|据|关于|来自|说明|增长|大幅|明显|分别|实际上|从|可|本期|[\s，。？、”“()：:「」≠]/g,'');
     if(lead&&!/营业|经营|销售|业务|现金|毛利|净现|增速|一次性|核心|税|非经常性|投资|主营|收入|扣除|资产|母公司|每股|股东|回款|产品|客户|流入|自由|总额|财务|未来|预计|明年|同比|利润|条件|亏损|损益|一次|下滑|实际|为负|似乎|可能|突然|季度|前景|明明|收益/.test(lead))
       throw Error('无法确定句中的公司。请仅使用所选公司全称、简称、代码或直接写财务指标，避免错用数据。');
   }
 }
 function facts(db,code,y){
   const ref=db?.[code]?.[y],unit=db?.[code]?.unit;
   if(!ref||!['元','千元'].includes(unit))throw Error('缺少报告或单位，不生成判断。');
   const [date,id,page,a,b,g,type='摘要']=ref;
   if(!/^\d{4}-\d\d-\d\d$/.test(date)||+date.slice(0,4)!==+y+1||!/^\d{10}$/.test(id)||!Number.isInteger(page)||![a,b,g].every(v=>Array.isArray(v)&&v.length===4))
    throw Error('报告来源、报告期或字段有误，已停止核验。');
   let url='https://static.cninfo.com.cn/finalpage/'+date+'/'+id+'.PDF#page='+page;
   let metrics=names.map((name,i)=>{
     let value=a[i],prev=b[i],unitScale=unit==='元'?1e8:1e5;
     if(![value,prev,g[i]].every(Number.isFinite)||prev<=0||value<0)throw Error(name+'缺失或比较基数不适用，拒绝按正常同比展示。');
     const rate=100*(value/prev-1);
     if(Math.abs(rate-g[i])>.00501)throw Error(name+'复算结果与披露值冲突，需核对原文。');
     return {i,name,field:fields[i],value,prev,now:value/unitScale,before:prev/unitScale,rate,display:g[i]};
   });
   return {date,id,page,url,type,unit,code,y:+y,name:db[code].name,metrics};
 }
 const pct=v=>(v>0?'+':'')+v.toFixed(2)+'%';
 const sign=v=>v>0?'增长':v<0?'下降':'持平';
 function condition(s){
   if(/没有下滑|并未下滑|未下滑|没下降/.test(s)&&!/%/.test(s))return ['ge',0];
   if(/没有增加|没有上升|并未增加|未增加|没增加|未上升/.test(s)&&!/%/.test(s))return ['le',0];
   if(/不认为|不相信|不觉得|并非|不可能|没有理由|并不是|未必|是否|翻了?一倍以上/.test(s))return null;
   if(/并没有增长|并没有增加/.test(s)&&!/%/.test(s))return ['le',0];
   if(/并没有下降|并没有减少/.test(s)&&!/%/.test(s))return ['ge',0];
   if(/同比增长-\d|同比增加-\d|下降-\d|不一定|不意味着|不代表|未必|不能|并非|难言|没有证据|不排除|可能|预计|预期|似乎|或许|不是|也许|传闻|并不|并没有|保持不变.*增长|从.*到|下降至(?!少|多)|增长至(?!少|多)|增长到|增至(?!少|多)|降至(?!少|多)|不太|不明显|增速|增幅扩大|大涨|暴涨|暴跌|大跌|大增|大降|微增|略有|多少|比.*高|营收占比/.test(s))return null;
   if(/(没有|并未|没|未)(增长|下降|增加|上升|下滑|减少|上涨|涨|跌).*[0-9]/.test(s))return null;
   const down=/下滑|下降|下跌|减少|缩水|回落|收缩|萎缩|腰斩|走低|变少|少了|恶化|下行|少赚|下去了|更少|跌|负增长|降幅|下挫/.test(s);
   const up=/增长|增加|上升|改善|上涨|走高|变多|提高|多了|回升|好转|变好|提升|翻倍|涨|上行|增强|扩大|攀升|上扬|多赚|更多|增幅|增速|增加|升了|增利|增收|赚得多|变大|进步|增了|多挣|高了|上去了|赚得更多|越做越大/.test(s);
   if(/不降反升|不减反增/.test(s))return ['gt',0];
   if(/不增反降|不升反降/.test(s))return ['lt',0];
   if(/并未增长|未增长|没有增长|没有上涨|没涨|未增|没增长|不增长/.test(s))return ['le',0];
   if(/并未下降|没有下降|没跌|未下降|没有减少/.test(s))return ['ge',0];
   if(/增速|加速|扭亏|转亏|幅度扩大|放缓|百分点|翻了?两倍|大幅|明显|显著|[一二三四五六七八九十两]成|几倍|高于预期|超预期|不及预期|百分之|负增长.*%|约|左右|至(?!少|多)|达到.*元|\d+[万亿]|[~～到]|以上且|不低于零/.test(s))return null;
   if(/翻倍|翻了?一番/.test(s))return ['ge',100];
   if(/腰斩/.test(s))return ['le',-50];
   const vals=[...s.matchAll(/([-+]?\d+(?:\.\d+)?)\s*%/g)];
   if(vals.length>1)return null;
   if(vals.length){
     if(!up&&!down&&!/同比/.test(s)||/下降不超过|降幅低于|降幅不超过|下降不到|跌幅小于|涨幅低于|增长不到|增长不超过/.test(s))return null;
     const v=+vals[0][1];if(Math.abs(v)>10000||down&&v<0)return null;
     let op=/不低于|至少|达到|以上|不少于|>=|≥/.test(s)?'ge':/不超过|至多|不高于|以下|<=|≤/.test(s)?'le':/超过|大于|高于|>|逾|超/.test(s)?'gt':/低于|小于|不到|不足|</.test(s)?'lt':'eq';
     if(down) return [({ge:'le',le:'ge',lt:'gt',gt:'lt',eq:'eq'})[op],-v];
     return [op,v];
   }
   if(/\d/.test(s.replace(/\b\d{6}\b/g,''))||/未必|不是|不代表|不能|不一定|难以|不再|并非/.test(s))return null;
   if(/持平/.test(s))return ['eq',0];
   if((down&&up&&!/负增长/.test(s))||(!down&&!up))return null;
   return [down?'lt':'gt',0];
 }
 const ops={gt:'>',lt:'<',eq:'=',ge:'≥',le:'≤'};
 const label=c=>c?('同比 '+ops[c[0]]+' '+c[1]+'%'):'未定义';
 function compare(m,c){
   if(!c)return 'maybe';
   let [op,v]=c,r=m.display;
   return ({gt:r>v,lt:r<v,ge:r>=v,le:r<=v,eq:r===v})[op]?'yes':'no';
 }
 function plan(text,model=null,useRetrieval=true){
   const chunks=split(text);
   if(!chunks.length||chunks.length>8)throw Error('请将观点拆成 1 到 8 个短句，每句尽量只表达一个判断。');
   if(model&&(!Array.isArray(model)||model.length!==chunks.length||!model.every(t=>tags.includes(t))))throw Error('模型输出与原文无法对应，已停止。请关闭增强模式并重试。');
   const claims=[];
   chunks.forEach((s,j)=>{
     const d=useRetrieval?nearest(s):{tag:'other',score:0}, hits=[...s.matchAll(lex)];
     const choose=(tag,method,part=s)=>claims.push({s:part,tag,method,word:method==='检索'?d.word:null,c:tags.indexOf(tag)<4?condition(part):null});
     if(s.startsWith('≠')){claims.push({s:'不能据此推出'+s.slice(1),tag:'skeptic',method:'逻辑关系',c:null});return}
     if(/^(如果|假如|假设|若|要是)|不认为|不觉得|不相信|未必|并非|可能并未|不能断定|不好说/.test(s))return choose('other','需澄清');
     const previous=claims.at(-1);
     if(hits.length===1&&previous?.c&&/^(?:归母净利润|扣非净利润|经营现金流|营业收入|营收|净利润|现金流)(?:增速)?(?:却|也)?没跟上(?:其增速)?$/.test(s)){
       const left=tags.indexOf(direct(hits[0][0])),right=tags.indexOf(previous.tag);
       if(left!==right&&right>=0&&right<4){
         claims.push({s,tag:'gap',method:'按前一句增速比较',c:null,left,right,lt:true});return;
       }
     }
     if(hits.length===2&&/快于|慢于|跑赢|没跟上|不及|落后于|高于|低于|超过|快过/.test(s)&&!/[%\d]|利润率|毛利|净利率|营业利润|投资现金流|自由现金流|营业总收入|总营收|主营收入|应收账款|经营利润|负债|每股/.test(s)){
       const [left,right]=hits.map(h=>tags.indexOf(direct(h[0])));
       const between=s.slice(hits[0].index+hits[0][0].length,hits[1].index);
       if(left!==right&&/增速|增幅|增长率|没跟上|快于|慢于|跑赢/.test(s)&&/快于|慢于|跑赢|没跟上|不及|落后于|高于|低于|超过|快过/.test(between)&&!/不高于|不低于|没有|不超过|并未/.test(s)){
         claims.push({s,tag:'gap',method:'跨指标比较',c:null,left,right,lt:/慢于|没跟上|不及|落后于|低于/.test(between)});return;
       }
     }
     if(/经常性净利|利润率|毛利|净利率|每股|同比增速|股息|负债|存货|自由现金流|投资.*现金流|筹资.*现金流|融资.*现金流|现金流入|现金流出|市盈率|市净率|估值|应收账款|主营业务收入|主营收入|营业总收入|总营收|销量增长|资产总额|股价|分红|市值|研发|经营利润|主营利润|营业利润|利润总额|税前利润|总利润|合并净利润|少数股东|母公司净利润|其他业务|海外|国内|分部|单季|销售费用|投资收益|净资产|利息收入|政府补贴收入|其他收入|其他收益|合同收入|主营业务利润|非经常性损益增长/.test(s))return choose('other','边界');
     if(/未来|明年|以后|持续|保证|长期|有后劲|还能|一定会|将会/.test(s))return choose('durable','边界');
     if(/导致|带来(?!的净现金)|归功|受益于|是因为|源于|依赖|主要靠|来自|推动|拉动|靠卖|靠补贴|带动/.test(s))return choose('cause','边界');
     if(/主业|主营业务|核心业务|反转|基本面|复苏|经营质量|盈利质量/.test(s))return choose('recovery',model?.[j]==='recovery'?'大模型':d.tag==='recovery'&&d.score>=.3?'检索':'口径');
     if(hits.length>1){
       if(/快于|慢于|跑赢|高过|比.*更|超过.*(?:净利|收入|营收|现金流)|背离|快过/.test(s))return choose('other','边界');
       if(/非经常性|一次性/.test(s))return choose('adjusted','口径');
       const distinct=new Set(hits.map(h=>direct(h[0])));
       if(distinct.size===1)return choose('other','边界');
       const shared=condition(s.slice(hits.at(-1).index));
       hits.forEach((h,i)=>{
         const part=s.slice(h.index,hits[i+1]?.index);
         choose(direct(h[0]),'口径',part);
         if(!claims.at(-1).c&&shared&&/(?:与|和|及|、|跟|还有|都|均)/.test(s)&&!/\d/.test(part))claims.at(-1).c=shared;
       });return;
     }
     if(/一次性|非经常性|扣非/.test(s))return choose('adjusted','口径');
     if(hits.length)return choose(direct(s),model?.[j]===direct(s)?'大模型':'口径');
     if(model){
       if(d.score>=.30&&model[j]!==d.tag)return choose('other','模型与检索不一致');
       return choose(model[j],'大模型');
     }
     if(d.score>=.30)return choose(d.tag,'检索');
     choose('other','未识别');
   });
   return claims;
 }
 function review(input,db,model=null){
   const {text,code,y}=input;
   guard(text,code,y,db);
   let stripped=text.replaceAll(db[code].name,'').replaceAll(db[code].alias,'').replaceAll(code,'');
   const parts=plan(stripped,model), f=facts(db,code,y), m=f.metrics;
   const rows=parts.map(q=>{
     const i=tags.indexOf(q.tag);
     if(q.tag==='skeptic')return {...q,v:'maybe',title:'你在质疑推论',detail:'不把被质疑的说法当作你的主张。前提成立，也不能单独证明该推论。',refs:[]};
     if(q.tag==='gap'){
       const a=m[q.left],b=m[q.right],diff=a.display-b.display;
       return {...q,v:(q.lt?diff<0:diff>0)?'yes':'no',title:a.name+'增速'+(q.lt?'低于':'高于')+b.name,
         detail:pct(a.display)+' 对比 '+pct(b.display)+'，相差 '+Math.abs(diff).toFixed(2)+' 个百分点。',refs:[q.left,q.right]};
     }
     if(i<4){
       const met=m[i],v=compare(met,q.c);
       return {...q,i,v,title:met.name+(q.c?label(q.c):'待明确'),detail:q.c?met.now.toFixed(2)+' 亿元，同比 '+pct(met.display):'请明确同比方向或百分比阈值。',refs:[i]};
     }
     const extra={
       recovery:['主业是否复苏','营收 '+pct(m[0].display)+'，扣非净利润 '+pct(m[2].display)+'。还需分业务销量、价格与毛利率。',[0,2,3]],
       durable:['增长能否延续','两期数据无法验证未来。需观察后续订单、利润率与回款。',[0,2,3]],
       cause:['原因是否成立','同比变化不能证明因果，需管理层说明、非经常性损益明细或分部数据。',[1,2]],
       other:['超出核验范围','快照未覆盖该表述，请补充原始资料或改为可核验的同比判断。',[]]
     }[q.tag];
     return {...q,v:'maybe',title:extra[0],detail:extra[1],refs:extra[2]};
   });
   const implicit=rows.find(r=>['recovery','durable','cause'].includes(r.tag));
   const no=rows.find(r=>r.v==='no'), yes=rows.find(r=>r.v==='yes'), maybe=rows.find(r=>r.v==='maybe');
   const level=no?'no':maybe?'maybe':'yes';
   const summary=no?(no.tag==='gap'?'指标增速的实际关系与原句不符':m[no.i].name+'实际同比 '+pct(m[no.i].display))
    :implicit&&yes?(yes.tag==='gap'?'增速比较':m[yes.i].name)+'判断有据，'+({recovery:'主业复苏仍需验证',durable:'未来增势仍待验证',cause:'因果关系仍待核查'})[implicit.tag]
    :maybe?(yes?'部分说法有据，仍有判断待核实':'现有证据不足以验证这项观点'):'已核验的同比判断均有数据支持';
   const ids=[...new Set(rows.flatMap(r=>r.refs))];
   // Independent countercheck, not silently added to the original assertions.
   const probe=ids.includes(3)?(ids.includes(2)?0:2):3;
   const counter=m[probe];
   const question=implicit?.tag==='recovery'?'利润变化来自销量、提价，还是成本变化？可以再查分业务收入和毛利率。'
    :implicit?.tag==='durable'?'如果下一期需求转弱，增长还能延续吗？核对后续报告里的收入和回款。'
    :implicit?.tag==='cause'?'剔除一次性影响后，变化方向还一致吗？请核对非经常性损益明细。'
    :no?'把这条判断改为财报披露的方向后，其余推断还成立吗？'
    :ids.length?'如果换成另一个经营指标，结论还成立吗？请对照扣非利润与经营现金流。':'能否把观点具体化为营收、归母净利润、扣非净利润或经营现金流的同比变化？';
   const rewrite=[...new Set(rows.filter(r=>r.c||r.tag==='gap').flatMap(r=>r.refs))].map(i=>m[i].name+'同比'+sign(m[i].display)+(m[i].display?Math.abs(m[i].display).toFixed(2)+'%':'')).join('，');
   const insight=ids.length?'交叉检查 · '+counter.name+'同比 '+pct(counter.display)+'。':'';
   return {input:{...input},f,rows,level,summary,question,rewrite,insight,ids};
 }
 // A user-defined falsification test remains distinct from the observed assertions.
 function experiment(r,db,rule){
   const {i,op,v}=rule;
   if(!Number.isInteger(i)||!names[i]||!['ge','le'].includes(op)||!Number.isFinite(v)||v< -100||v>1000)throw Error('请选择指标，并设置 -100 至 1000 之间的同比阈值。');
   const test=[op,v], series=[2024,2025].map(y=>{
     const f=facts(db,r.f.code,y),m=f.metrics[i];
     return {f,actual:pct(m.display),ok:compare(m,test)==='yes'};
   });
   return {name:names[i]+label(test),series};
 }
 return {examples,status,names,fields,tags,guard,split,nearest,plan,facts,review,pct,label,compare,experiment};
})();
if(typeof module!=='undefined')module.exports=Engine;

