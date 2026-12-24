
'use strict';
const main=document.querySelector('#review'),q=new URLSearchParams(location.search),iso=/^\d{4}-\d{2}-\d{2}$/;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pnum=(n,d=2)=>Number.isFinite(n)?(Object.is(n,-0)?'0.00':n.toFixed(d)):'—';
const edge=(n,d=2)=>Number.isFinite(n)?(Math.abs(n)<1e-8?'0.00':(n>0?'+':'')+pnum(n,d)):'—';
const fmtFill=v=>v?esc(v.time)+' · '+pnum(v.price):'—';
const get=async path=>{try{const r=await fetch(path,{cache:'no-cache'});return r.ok?await r.json():null}catch{return null}};
function signedUrl(u){try{const x=new URL(u);return x.protocol==='https:'?esc(x.href):null}catch{return null}}
async function read(){
 const list=await get('data/daytrade/reviews.json')??{dates:[]};
 const chosen=q.get('date');
 const dates=(Array.isArray(list.dates)?list.dates:[]).filter(d=>iso.test(d)).sort().reverse();
 const current=await get('data/daytrade/latest.json');
 const date=chosen&&iso.test(chosen)?chosen:(current?.date??dates[0]);
 if(!iso.test(date??'')){main.textContent='还没有可读取的日内计划。';return}
 const [review,midday]=await Promise.all([get('data/daytrade/'+date+'-review.json'),get('data/'+date+'/mid.json')]);
 let plan=await get('data/daytrade/'+date+'.json');
 let phase='';let ref=null;
 if(review?.planRef&&/^[0-9a-f]{40}$/.test(review.planRef.sha)&&review.planRef.date===date){
  const used=review.planSnapshot??null;
  if(used?.date===date&&used.stocks){plan=used;ref=review.planRef.sha;}
  else phase='复盘文件缺少锁定的原计划，不据此记盈亏。';
 }
 if(review?.status==='closed_market'||review?.status==='no_plan'){
  main.innerHTML='<section class="hero"><p class="eyebrow">逐期对账 / SIMULATION</p><h1>'+esc(date)+'：没有可复盘的交易</h1><p>'+esc(review.note)+'</p></section>'+links(date,dates,current?.date);return;
 }
 if(!plan?.stocks){main.innerHTML='<section class="hero"><h1>没有这一天的早报计划</h1><p>不拿盘后价格反填策略。</p></section>'+links(date,dates,current?.date);return;}
 const rRows=ref?review.records??{}:{};
 const noonPanel=midday?.date===date&&midday.edition==='mid'?'<section class="panel section"><h2>午报先核对了什么</h2><p>'+esc(midday.text)+'</p><p class="caption">下午调整仅在午报发布后生效；下方模拟账以锁定的早报为准，不重复计数。</p><p><a href="archive.html?slot=mid&amp;date='+date+'">打开当日午报 →</a></p></section>':'';
 const limits={earliestEntry:plan.earliestEntry??'09:45:00',entryCutoff:(plan.entryCutoff??'14:45')+':00',timeExit:plan.timeExit??'15:45:00',closeTime:plan.closeTime??'16:00:00'};
 const rows=Object.entries(plan.stocks).map(([code,p])=>{const q=rRows[code];const verdict=PanjingReview.judge(code,p,q,limits);return {code,p,q,verdict}});
 const wins=rows.filter(r=>r.verdict.status==='win').length,losses=rows.filter(r=>r.verdict.status==='loss').length;
 const count=rows.filter(r=>['win','loss','flat'].includes(r.verdict.status)).length;
 if(!phase)phase=ref?(review.note||'收盘后按早报冻结版本复核。'):'待复盘：当前只显示早报预案，尚无模拟成交或盈亏。';
 main.innerHTML='<section class="hero"><p class="eyebrow">早报对账 / PAPER TRADING</p><h1>'+esc(date)+' 模拟复盘</h1><p>'+esc(phase)+'</p><span class="pill">'+(ref?'已锁定早报原版':'待收盘核验')+'</span></section>'+noonPanel+
 '<section class="panel section"><h2>成交才计盈亏</h2><div class="metrics"><div><small>可计盈亏的模拟单</small><b>'+count+'</b></div><div><small>盈利</small><b>'+wins+'</b></div><div><small>亏损</small><b>'+losses+'</b></div><div><small>持平</small><b>'+(count-wins-losses)+'</b></div></div>'+
 '<p class="caption">净收益扣模拟双边费用和滑点，不等于真实账户。未触发、未成交、不适用和无法判定都不计入分母。</p></section>'+
 '<section class="panel section"><h2>逐股核对</h2><div class="scroll"><table class="table"><thead><tr><th>股票</th><th>早报区间 / 止损 / 止盈</th><th>结果</th><th>模拟入场</th><th>模拟退出</th><th>净盈亏 / 每股</th><th>净收益率</th></tr></thead><tbody>'+
 rows.map(({code,p,verdict:v})=>'<tr><td><a href="stock.html?code='+esc(code)+'">'+esc(p.name)+'</a></td><td>'+(Array.isArray(p.entry)?pnum(p.entry[0])+'–'+pnum(p.entry[1])+' / '+pnum(p.stop)+' / '+pnum(p.target):esc(p.action))+'</td><td>'+esc(v.label)+'</td><td>'+fmtFill(v.e)+'</td><td>'+fmtFill(v.x)+'</td><td>'+edge(v.net)+'</td><td>'+(Number.isFinite(v.netPct)?edge(v.netPct)+'%':'—')+'</td></tr>').join('')+'</tbody></table></div>'+rows.map(({p,q,verdict:v})=>'<div class="scenario"><h3>'+esc(p.name)+' · '+esc(v.label)+'</h3><p>'+esc(v.explanation)+(v.costBasis?' · 成本口径：'+esc(v.costBasis):'')+(signedUrl(q?.evidence)?' · <a href="'+signedUrl(q.evidence)+'">证据</a>':'')+'</p></div>').join('')+
 '<p class="caption">'+(ref?'<a href="https://github.com/cyl-logan/panjing-market-desk/blob/'+ref+'/data/daytrade/'+date+'.json">锁定的早报 Git 版本</a>':'<a href="daytrade.html?date='+esc(date)+'">查看这期早报预案</a>')+(review?' · <a href="data/daytrade/'+date+'-review.json">复盘 JSON</a>':'')+'</p></section>'+links(date,dates,current?.date);
}
function links(date,dates,latest){return '<section class="panel section"><h2>历史对账</h2><p>'+[...new Set([latest,date,...dates].filter(d=>iso.test(d??'')))].sort().reverse().map(d=>'<a href="review.html?date='+esc(d)+'">'+esc(d)+'</a>').join('　')+'</p></section>'}
read().catch(()=>{main.textContent='复盘档案暂不可用，不填推测值。'});
