// Synthetic diagnostic set, one intent per utterance. No claims about population accuracy.
const E=require('../dist/engine.js');
const suites=[
 ['sales','营业收入增长','营收没有增长','销售端的生意规模在扩大','收入端涨了'],
 ['profit','归母净利润变少','利润下降10%','股东应占盈利缩水了','这一年多挣了不少'],
 ['adjusted','扣非利润下滑','剔除一次性收益后的盈利上升','扣除非经常性损益后增长','经常性净利增加'],
 ['cash','经营现金流下降','现金流改善','做生意的净现金多了','经营带来的净现金变少了'],
 ['recovery','主业复苏','基本面向好','业务全面回暖','经营状况有起色'],
 ['durable','未来利润持续增长','增长能持续吗','往后增长有保障','后续增长可期'],
 ['cause','增长来自提价','主要靠补贴','是产品竞争力增强','主要是产品涨价'],
 ['other','净利率下降','新接订单变多','资产负债率下降','自由现金流增加']
];
let total=0,matched=[0,0],diff=[];
for(const [expected,...sentences] of suites)for(const text of sentences){
 total++;
 const out=[false,true].map((v,i)=>{const actual=E.plan(text,null,v).map(q=>q.tag).join(',');matched[i]+=Number(actual===expected);return actual});
 if(out[0]!==out[1]||out[1]!==expected)diff.push({text,expected,rules:out[0],hybrid:out[1]});
}
console.log(JSON.stringify({total,rules:matched[0],hybrid:matched[1],diff},null,2));

