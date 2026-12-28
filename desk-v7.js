
'use strict';
const watch=[['02899','紫金矿业'],['00981','中芯国际'],['00100','MiniMax'],['02513','智谱'],['01801','信达生物'],['09868','小鹏集团'],['688256','寒武纪']];
const q=new URLSearchParams(location.search),app=document.querySelector('#app'),page=document.body.dataset.page,code=q.get('code');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const url=s=>typeof s==='string'&&/^https:\/\//.test(s)?esc(s):'#';
const path=(r,type='json')=>'data/'+r.date+'/'+r.edition+'.'+type;
const href=(c,r)=>'stock.html?code='+c+(r?'&date='+r.date+'&slot='+r.edition:'');
const fmt=(n,d=2,s='')=>Number.isFinite(n)?n.toFixed(d)+s:'—';
const signed=(n,d=2,s='%')=>Number.isFinite(n)?(n>0?'+':'')+fmt(n,d,s):'—';
const shade=n=>n>0?'pos':n<0?'neg':'dim';
const scope=r=>esc(r.date+' '+r.slot+(r.marketDate?' / 行情 '+r.marketDate:''));
const rank=r=>r.date+({am:'0',mid:'1',pm:'2'}[r.edition]??'0');
const valid=r=>r&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&['am','mid','pm'].includes(r.edition)&&Array.isArray(r.stocks);
const hero=(label,title,body,badge='')=>'<section class="hero"><p class="eyebrow">'+label+'</p><h1>'+title+'</h1><p>'+body+'</p>'+(badge?'<span class="pill">'+badge+'</span>':'')+'</section>';
document.querySelector('#tabs').innerHTML=watch.map(([c,n])=>'<a href="'+href(c)+'" '+(code===c?'aria-current="page"':'')+'>'+n+'</a>').join('');
function map(stocks){
const rows=stocks.filter(s=>Number.isFinite(s.metrics?.dist)&&Number.isFinite(s.metrics?.r5));if(!rows.length)return '<p>本期缺少可比数据。</p>';
const bound=(items,key)=>Math.max(1,...items.map(s=>Math.abs(s.metrics[key])))*1.25;
const rx=bound(rows,'dist'),ry=bound(rows,'r5'),X=x=>300+x*219/rx,Y=y=>146-y*104/ry;
const offsets={'02899':[-13,-17],'02513':[13,17],'01801':[13,15],'688256':[-13,16],'09868':[13,-9],'00100':[13,-9],'00981':[-13,20]};
return '<div class="scroll"><svg class="ruler" viewBox="0 0 600 305" role="img" aria-label="七股五日涨跌与距二十日均线的比较"><rect x="81" y="42" width="438" height="208" fill="#1b2520"/><path d="M81 146H519 M300 42V250" stroke="#60756a" stroke-dasharray="5 6"/><text x="81" y="27" font-size="13">近五个交易日涨跌</text><text x="75" y="53" text-anchor="end" font-size="12">+'+ry.toFixed(0)+'%</text><text x="75" y="250" text-anchor="end" font-size="12">−'+ry.toFixed(0)+'%</text><text x="300" y="280" text-anchor="middle" font-size="13">低于 20 日均线　 ←　 距均线（ATR 倍数）　 →　 高于</text>'+rows.map(s=>{const x=X(s.metrics.dist),y=Y(s.metrics.r5),col=s.metrics.r5>=0?'#c5efa9':'#ffad9e',[dx,dy]=offsets[s.code]??[12,-10];return '<a href="'+href(s.code)+'" aria-label="'+esc(s.name)+'研究"><title>'+esc(s.name+'：5日 '+signed(s.metrics.r5)+'，距均线 '+fmt(s.metrics.dist)+' ATR')+'</title><circle cx="'+x+'" cy="'+y+'" r="6" fill="'+col+'"/><text x="'+(x+dx)+'" y="'+(y+dy)+'" text-anchor="'+(dx<0?'end':'start')+'" font-size="13">'+esc(s.name)+'</text></a>'}).join('')+'</svg></div>';
}
function ladder(s){
const {lower,upper,next}=s.levels??{},c=s.metrics?.close;if(![lower,upper,c].every(Number.isFinite)||upper<=lower)return '<p>本期未发布可核验的价位图。</p>';
const hi=Math.max(c,upper,next??upper),lo=Math.min(c,lower),span=hi-lo,p=n=>66+(n-lo)*448/span;
const lev=(n,name,col,y)=>'<line x1="'+p(n)+'" x2="'+p(n)+'" y1="'+(y<80?y+5:73)+'" y2="'+(y<80?70:y-14)+'" stroke="'+col+'"/><text x="'+p(n)+'" y="'+y+'" fill="'+col+'" text-anchor="middle" font-size="13">'+name+' '+fmt(n)+'</text>';
return '<div class="scroll"><svg class="ruler" viewBox="0 0 610 146" role="img" aria-label="收盘价与观察价位示意，不是历史走势图"><line x1="35" x2="575" y1="72" y2="72" stroke="#40534a" stroke-width="4"/><line x1="'+p(lower)+'" x2="'+p(upper)+'" y1="72" y2="72" stroke="#82a78d" stroke-width="6"/>'+lev(lower,'观察下沿','#ffad9e',29)+lev(upper,'首次确认','#c5efa9',29)+lev(c,'当期收盘','#ffd29b',112)+(Number.isFinite(next)&&next>upper&&(next-upper)/span>.13?lev(next,'后续观察','#a6b4ab',137):'')+'<circle cx="'+p(c)+'" cy="72" r="6" fill="#ffd29b"/></svg></div>';
}
function kdj(a){
if(!Array.isArray(a)||a.length<2||a.some(r=>!Array.isArray(r)||r.length!==4||!r.slice(1).every(Number.isFinite)))return '<p>本期未发布可核验的序列。</p>';
const v=a.flatMap(r=>r.slice(1)),lo=Math.min(0,...v),hi=Math.max(100,...v),x=i=>39+i*453/(a.length-1),y=n=>129-(n-lo)*107/(hi-lo);
return '<div class="scroll"><svg class="ruler" viewBox="0 0 540 160" role="img" aria-label="KDJ三线"><title>K 青、D 黄、J 紫</title>'+[20,80].map(n=>'<path d="M39 '+y(n)+'H492" stroke="#54665d" stroke-dasharray="4 4"/><text x="7" y="'+(y(n)+4)+'" font-size="11">'+n+'</text>').join('')+['#c5efa9','#ffd29b','#c8aaf8'].map((c,i)=>'<polyline fill="none" stroke="'+c+'" stroke-width="2.2" points="'+a.map((r,j)=>x(j)+','+y(r[i+1])).join(' ')+'"/>').join('')+'<text x="39" y="153" font-size="11">'+esc(a[0][0])+'</text><text x="492" y="153" text-anchor="end" font-size="11">'+esc(a.at(-1)[0])+'</text></svg></div>';
}
function sc(title,v,cls=''){return '<div class="scenario '+cls+'"><h3>'+title+'</h3><p>'+esc(v||'本期未记录')+'</p></div>'}
function home(latest,rs){
const records=latest.stocks, pub=rs[0];
const checkpoint=rs.find(x=>x.edition==='mid');
const shortlist=records.map(s=>'<a href="'+href(s.code,latest)+'"><div><span>'+esc(s.name)+'</span><small>'+esc(s.headline)+'</small></div><strong class="'+shade(s.metrics?.r5)+' mono">'+signed(s.metrics?.r5)+'</strong></a>').join('');
const heads=['标的','5 日涨跌','量比','距 MA20','RSI','ATR%'];
const rows=records.map(s=>'<tr><td><a href="'+href(s.code,latest)+'">'+esc(s.name)+'</a></td><td class="'+shade(s.metrics?.r5)+'">'+signed(s.metrics?.r5)+'</td><td>'+fmt(s.metrics?.rvol,2,'×')+'</td><td>'+signed(s.metrics?.dist,2,' ATR')+'</td><td>'+fmt(s.metrics?.rsi,1)+'</td><td>'+fmt(s.metrics?.atrp,2,'%')+'</td></tr>').join('');
app.innerHTML=hero('七股观察 / RESEARCH &amp; REVIEW','先看分化，再看证据。',esc(pub.title)+'。逐只看价格走到了哪、成交有没有确认，以及哪条线会推翻判断。','所示量价：'+scope(latest))+(checkpoint?'<section class="panel section"><p class="eyebrow">午间检查 / '+scope(checkpoint)+'</p><h2>'+esc(checkpoint.title)+'</h2><p>'+esc(checkpoint.text)+'</p><p><a href="archive.html?slot=mid&amp;date='+checkpoint.date+'">查看午报及逐股核对 →</a></p></section>':'')+
'<div class="grid section"><section class="panel"><h2>七股位置图</h2><p class="caption">纵轴看方向，横轴看离均线多远。高位不等于见顶，低位也不是止跌。点标的进复盘。</p>'+map(records)+'</section><section class="panel"><h2>这期在看什么</h2><div class="list">'+shortlist+'</div></section></div><section class="panel section"><h2>量价对照</h2><div class="scroll"><table class="table"><thead><tr>'+heads.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div><p class="caption">量比 = 当日成交量 ÷ 此前 20 个可比完整交易日平均成交量。5 日涨跌不是相对指数收益。</p><p><a href="archive.html">翻历史报告与下载数据 →</a></p></section>';
}

function chartPanel(s,extra){
 const el=document.querySelector('#oscillator');if(!el)return;
 if(extra?.symbol!==s.code||extra?.asOf!==s.asOf)extra=null;
 const points=extra?.points??s.kdj??[],vol=new Map(extra?.volumeRelative??s.volumeRelative??[]);
 if(points.length>=2&&points.every(p=>Array.isArray(p)&&p.length===4&&p.slice(1).every(Number.isFinite))){
 let range=3;const iso=/^\d{4}-\d{2}-\d{2}$/;const hasDates=iso.test(points.at(-1)[0]);
 function display(){
 const day=points.at(-1)[0];let start='';if(hasDates){const d=new Date(day+'T00:00Z'),n=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()-range);d.setUTCDate(Math.min(n,new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate()));start=d.toISOString().slice(0,10)}
 const a=start?points.filter(p=>p[0]>=start):points;const first=a[0][0];const yvals=a.flatMap(p=>p.slice(1));const lo=Math.min(0,...yvals),hi=Math.max(100,...yvals);
 const maxV=Math.max(1.1,...a.map(p=>vol.get(p[0])??0)), withVol=a.some(p=>vol.has(p[0]));
 const x=i=>37+i*745/Math.max(1,a.length-1),y=n=>167-140*(n-lo)/(hi-lo),v=n=>249-59*n/maxV;
 const palette=['#c5efa9','#ffd29b','#c8aaf8'];
 const svg='<svg id="indsvg" viewBox="0 0 820 288" role="img" aria-label="KDJ 及相对成交量">'+[20,80].map(t=>'<line x1="37" x2="782" y1="'+y(t)+'" y2="'+y(t)+'" stroke="#596b61" stroke-dasharray="4 6"/><text x="7" y="'+(y(t)+4)+'" font-size="12">'+t+'</text>').join('')+
 palette.map((c,j)=>'<polyline fill="none" stroke="'+c+'" stroke-width="2" points="'+a.map((p,i)=>x(i)+','+y(p[j+1])).join(' ')+'"/>').join('')+
 (withVol?'<line x1="37" x2="782" y1="'+v(1)+'" y2="'+v(1)+'" stroke="#ffd29b" stroke-dasharray="4 6"/><text x="7" y="'+(v(1)+4)+'" font-size="12">1×</text>'+a.map((p,i)=>{const n=vol.get(p[0]);return Number.isFinite(n)?'<line x1="'+x(i)+'" x2="'+x(i)+'" y1="249" y2="'+v(n)+'" stroke="'+(n>=1?'#91c2a7':'#4e6a60')+'" stroke-width="'+Math.min(11,500/a.length)+'"/>':''}).join(''):'')+
 [0,Math.round((a.length-1)/3),Math.round((a.length-1)*2/3),a.length-1].filter((i,j,k)=>k.indexOf(i)===j).map(i=>'<text x="'+x(i)+'" y="277" text-anchor="'+(i===0?'start':i===a.length-1?'end':'middle')+'" font-size="12">'+esc(hasDates?a[i][0].slice(5):a[i][0])+'</text>').join('')+'<path id="indcursor" stroke="#e4eadc" opacity=".6" d="M782 20V251"/></svg>';
 el.innerHTML='<div class="chart-head"><h2>KDJ 与相对成交量</h2>'+(hasDates?'<div><button type="button" data-range="1" aria-pressed="'+(range===1)+'">1 个月</button> <button type="button" data-range="3" aria-pressed="'+(range===3)+'">3 个月</button></div>':'')+'</div><p class="caption">'+esc(first)+' 至 '+esc(day)+' · '+a.length+' 个交易日'+(extra?.warmup?' · 另用 '+extra.warmup+' 个交易日预热':'')+(!hasDates?' · 本期历史不足三个月':'')+'</p><div id="indvalues" class="mono"></div><div class="chart-svg">'+svg+'</div><label class="chart-head" for="indslide">查看某日 <input type="range" min="0" max="'+(a.length-1)+'" value="'+(a.length-1)+'" id="indslide"></label><p class="caption">K（绿）、D（黄）、J（紫）。'+(withVol?'柱图是成交股数 ÷ 过去 20 个完整交易日均量，虚线是 1×，不等于原始成交股数。':'本期没有可比的历史量比。')+'</p>';
 const slide=el.querySelector('#indslide'), plot=el.querySelector('#indsvg');
 const pick=i=>{i=Math.max(0,Math.min(a.length-1,i));const p=a[i];el.querySelector('#indvalues').textContent=p[0]+'　 K '+fmt(p[1],2)+'　 D '+fmt(p[2],2)+'　 J '+fmt(p[3],2)+'　 量比 '+fmt(vol.get(p[0]),2,'×');slide.value=String(i);el.querySelector('#indcursor').setAttribute('d','M'+x(i)+' 20V251');};
 slide.addEventListener('input',()=>pick(Number(slide.value)));plot.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const b=plot.getBoundingClientRect();pick(Math.round(((e.clientX-b.left)/b.width*820-37)/745*(a.length-1)))});pick(a.length-1);
 el.querySelectorAll('[data-range]').forEach(b=>b.addEventListener('click',()=>{range=Number(b.dataset.range);display();el.querySelector('[data-range="'+range+'"]').focus()}))
 }
 display();
 }
 const e=document.querySelector('#daycandle'),b=extra?.reportedDay??s.reportedDay;
 if(e&&b&&[b.o,b.h,b.l,b.c,b.v].every(Number.isFinite)&&b.h>=Math.max(b.o,b.c)&&b.l<=Math.min(b.o,b.c)&&b.v>=0){const y=p=>11+60*(b.h-p)/(b.h-b.l||1),col=b.c>=b.o?'#c5efa9':'#ffad9e';
 e.innerHTML='<svg viewBox="0 0 56 81" role="img" aria-label="单日 K 线"><path d="M28 '+y(b.h)+'V'+y(b.l)+'" stroke="'+col+'" stroke-width="2"/><rect fill="'+col+'" x="15" width="26" y="'+Math.min(y(b.o),y(b.c))+'" height="'+Math.max(2,Math.abs(y(b.o)-y(b.c)))+'"/></svg><div><h3>本期单日 K 线 · '+esc(s.asOf)+'</h3><p class="mono">开 '+fmt(b.o)+' · 高 '+fmt(b.h)+' · 低 '+fmt(b.l)+' · 收 '+fmt(b.c)+'</p><p class="caption">成交 '+Number(b.v).toLocaleString('zh-CN')+' 股 · '+esc(s.ccy)+'</p></div>';
 }
 const widget=document.querySelector('#embedded-market');
 if(widget&&s.code==='688256'){
  const wrap=document.createElement('div');wrap.className='tradingview-widget-container';wrap.style.height='475px';wrap.style.width='100%';const chart=document.createElement('div');chart.className='tradingview-widget-container__widget';chart.style.height='calc(100% - 27px)';const credit=document.createElement('div');credit.className='tradingview-widget-copyright';credit.innerHTML='<a href="https://www.tradingview.com/symbols/SSE-688256/" rel="noopener" target="_blank">TradingView · 上交所日线</a>';wrap.append(chart,credit);
  const embed=document.createElement('script');embed.type='text/javascript';embed.src='https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';embed.async=true;embed.text=JSON.stringify({autosize:true,symbol:'SSE:688256',interval:'D',timezone:'Asia/Shanghai',theme:'dark',style:'1',locale:'zh_CN',allow_symbol_change:false,hide_volume:false,support_host:'https://www.tradingview.com'});widget.append(wrap);wrap.append(embed);
 }
}


function dayMarkup(p,c){
const s=p?.stocks?.[c];if(!s)return '';
const actionable=Array.isArray(s.entry)&&s.entry.length===2&&[...s.entry,s.stop,s.target,s.netRR].every(Number.isFinite)&&s.stop<s.entry[0]&&s.entry[0]<=s.entry[1]&&s.entry[1]<s.target;
const t=(k,v)=>'<div class="scenario"><h3>'+k+'</h3><p>'+esc(v)+'</p></div>';
const vals=actionable?'<div class="metrics"><div><small>考虑入场 / HKD</small><b>'+fmt(s.entry[0])+'–'+fmt(s.entry[1])+'</b></div><div><small>止损参考 / HKD</small><b>'+fmt(s.stop)+'</b></div><div><small>止盈参考 / HKD</small><b>'+fmt(s.target)+'</b></div><div><small>费用后收益风险估算</small><b>'+fmt(s.netRR,2,'×')+'</b></div></div>':'';
const cls=s.bias==='偏多'?'pos':s.bias==='偏空'?'neg':'dim';
return '<h2>日内交易计划</h2><p class="caption">'+esc(p.date)+' 香港时间 · '+esc(p.status)+'</p><p><strong class="'+cls+'">'+esc(s.bias)+' / '+esc(s.action)+'</strong></p>'+vals+t('为什么',s.reason)+t('什么时候才考虑',s.trigger)+(c==='688256'?'':t('当天结束',p.timeRule))+(actionable?'<p class="caption">'+esc(p.rrRule)+'</p>':'')+'<p><a href="daytrade.html">七股日内计划与适用条件 →</a></p>';
}
async function fillDay(c, archiveDate){
const el=document.querySelector('#daytrade');if(!el)return;
if(archiveDate){
 const say=body=>{el.innerHTML='<h2>日内交易计划</h2><p class="caption">'+esc(archiveDate)+' · 历史档案</p><p>'+esc(body)+'</p>';};
 try{
  const response=await fetch('data/daytrade/'+archiveDate+'-review.json',{cache:'no-cache'});
  if(response.status===404){say('本期尚无可核验的冻结计划，不引用其他日期的计划。');return;}
  if(!response.ok)throw Error('review');
  const v=await response.json();
  if(v?.date!==archiveDate)throw Error('date');
  if(v.status==='no_plan'){say('本期无冻结日内计划，不补算模拟盈亏。');return;}
  if(v.status==='closed_market'){say('本期休市，不适用日内计划。');return;}
  if(!['complete','partial'].includes(v.status)||v.planSnapshot?.date!==archiveDate||v.planRef?.date!==archiveDate||!/^[0-9a-f]{40}$/i.test(v.planRef?.sha??'')){say('本期尚无可核验的冻结计划，不用预案替代原版。');return;}
  const markup=dayMarkup(v.planSnapshot,c);
  if(markup)el.innerHTML='<p class="caption">历史冻结原案 · 仅供复盘</p>'+markup;
  else say('本期冻结原案未列此股。');
 }catch{say('本期复盘档案暂不可用，不引用其他日期的计划。');}
 return;
}
try{const x=await fetch('data/daytrade/latest.json',{cache:'no-cache'});if(!x.ok)throw Error('plan');const p=await x.json();const now=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Hong_Kong',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());el.innerHTML=(p.date+' '+(p.entryCutoff??'14:45'))<=now?'<h2>日内交易计划</h2><p>此期已过期，不作今日依据。</p><p><a href="daytrade.html">查看日内计划</a></p>':dayMarkup(p,c)||'<p>未发布此股的日内计划。</p>';}catch{el.innerHTML='<h2>日内交易计划</h2><p>本期数据暂不可用，不用旧价作买卖点。</p>';}
}

function stock(r,s,rs,series){
const pinned=q.has('date')||q.has('slot')||r.edition==='mid';
const checkpoint=r.edition==='am'?null:rs.find(x=>x.edition==='mid'&&x.date===r.date)?.stocks.find(x=>x.code===s.code)?.midday;
const cut=r.edition==='mid'?([s.dailyAsOf,...rs.filter(x=>x.date<=r.date&&x.edition!=='mid').flatMap(x=>x.stocks.filter(p=>p.code===s.code).map(p=>p.asOf))].filter(d=>/^\d{4}-\d{2}-\d{2}$/.test(d??'')&&d<r.date).sort().at(-1)):s.asOf;
const middle=checkpoint?'<section class="panel section" id="midday"><h2>午报：回看早上的决定</h2><p class="caption">'+esc(checkpoint.asOf)+' · '+esc(checkpoint.status)+'</p>'+sc('早报原判断',checkpoint.original)+sc('上午验证',checkpoint.feedback)+sc('下午怎么处理',checkpoint.afternoon)+'</section>':'';
const m=s.metrics??{}, periods=rs.filter(t=>t.stocks.some(z=>z.code===s.code));
const l=periods.map(t=>'<a href="'+href(s.code,t)+'"'+(rank(t)===rank(r)?' aria-current="page"':'')+'><span>'+scope(t)+'</span><small>'+esc(t.stocks.find(z=>z.code===s.code).headline)+'</small></a>').join('');
const tiles=[['近五日',signed(m.r5)],['成交量比',fmt(m.rvol,2,'×')],['RSI 14',fmt(m.rsi,1)],['ATR / 收盘',fmt(m.atrp,2,'%')]];
document.title=s.name+'｜盘镜';
app.innerHTML=hero(esc(s.code+' / '+s.sector+' / '+s.ccy),esc(s.name),esc(s.headline),scope(r))+
'<section class="panel" id="daytrade" aria-live="polite"><h2>日内交易计划</h2><p>正在读取计划…</p></section>'+middle+'<div class="grid section"><section class="panel"><h2>价格在哪里</h2>'+ladder(s)+'<div class="metrics">'+tiles.map(([l,v])=>'<div><small>'+l+'</small><b>'+v+'</b></div>').join('')+'</div><p class="caption">上图是研究价位，不是历史价格曲线。</p></section>'+
'<section class="panel"><h2>判断怎么验证</h2>'+sc('现在看到什么',s.evidence)+sc('出现什么才确认',s.confirm,'good')+sc('怎样算看错',s.invalid,'bad')+'</section></div>'+
'<section class="panel section"><h2>K 线与成交量</h2>'+(s.code==='688256'?(pinned?'<p class="caption">历史档案只显示本期截点的指标与已有快照。上交所日线组件不能固定历史截点，因此这里不显示滚动行情。</p><p><a href="stock.html?code=688256">查看最新行情页 →</a></p>':'<p class="caption">站内日线组件独立更新，下方 KDJ 固定到最近一期报告日期。</p><div id="embedded-market"></div>'):'<div id="tencent-market"><p class="caption">正在请求腾讯日线行情…</p></div>')+'<div class="daybar" id="daycandle"></div></section><section class="panel section" id="oscillator"><h2>KDJ 与相对成交量</h2><p class="caption">本期尚无可显示的指标序列。</p></section><div class="grid section"><section class="panel"><h2>下一次核对什么</h2>'+sc('基本面验证点',s.nextCheck)+sc('当期事件',s.event)+sc('事后核对', (s.review?.status||'待复核')+'。'+(s.review?.rule||''))+'</section></div>'+
'<div class="grid section"><section class="panel"><h2>未来 6–12 个月：三套假设</h2>'+sc('基准',s.base)+sc('偏强',s.bull,'good')+sc('偏弱',s.bear,'bad')+'<p class="caption">不把短线价位当作估值目标。'+(s.sources??[]).map((u,i)=>'<a href="'+url(u)+'">公司／政策来源 '+(i+1)+'</a>').join(' · ')+' · <a href="'+url(s.source)+'">行情来源</a></p></section><section class="panel"><h2>翻这只股票的旧判断</h2><div class="list">'+l+'</div><p><a href="'+path(r)+'">当期 JSON</a> · '+(r.edition!=='mid'||r.hasCsv===true?'<a href="'+path(r,'csv')+'" download>下载指标 CSV</a> · ':'')+'<a href="archive.html">全站档案</a></p></section></div>';
chartPanel(s,series);
if(window.PanjingTencent&&(!pinned||/^\d{4}-\d{2}-\d{2}$/.test(cut??''))) window.PanjingTencent.load({code:s.code,asOf:cut,pinned});
else if(pinned){const c=document.querySelector('#tencent-market');if(c)c.textContent='本期没有可安全对齐的已收盘日线，不用后续行情回填。';}
fillDay(s.code,pinned?r.date:null);
}
function eveningLedger(r,rs,codeFilter,settled){
const am=rs.find(x=>x.date===r.date&&x.edition==='am');
const mid=rs.find(x=>x.date===r.date&&x.edition==='mid');
const dated=settled?.date===r.date?settled:null;
const plan=dated?.planSnapshot?.date===r.date&&dated.planRef?.date===r.date&&dated.planRef?.sha&&dated.planSnapshot.release==='am_frozen'?dated.planSnapshot:null;
const fmtCell=s=>'<td>'+esc(s)+'</td>';
const rows=watch.filter(([c])=>!codeFilter||c===codeFilter).map(([c,name])=>{
  const a=am?.stocks.find(s=>s.code===c),m=mid?.stocks.find(s=>s.code===c),e=r.stocks.find(s=>s.code===c);
  const p=plan?.stocks?.[c],v=dated?.records?.[c],f=e?.middayFollowup;
  const rules=p?[p.action,p.trigger].filter(Boolean).join('。'):a?[a.headline,a.confirm].filter(Boolean).join('。')+'（早报研究，未在此确认冻结原案）':'未见当日早报记录';
  const lunch=m?.midday?[m.midday.feedback,f?.asOf,f?.original??m.midday.afternoon].filter(Boolean).join(' '):f?[f.asOf,f.original??f.status].filter(Boolean).join(' '):'未见可对照的当日午报记录';
  const outcome=e?.evidence??'未见本期个股收盘证据';
  const result=typeof e?.review==='string'?e.review:[e?.review?.status,e?.review?.rule].filter(Boolean).join('。')||v?.note||(dated?.status==='closed_market'?'休市，不适用':'未见可核验的结果');
  return '<tr><th scope="row">'+(e?'<a href="'+href(c,r)+'">'+esc(name)+'</a>':esc(name))+'</th>'+fmtCell(rules)+fmtCell(lunch)+fmtCell(outcome)+fmtCell(result)+'</tr>';
}).join('');
return '<section aria-label="逐股策略对账"><h4>逐股策略对账</h4><p class="caption">只比较同日早报、午报与收盘证据。观察价不是模拟成交。</p><div class="scroll" tabindex="0" aria-label="七股对账表，可横向滚动"><table style="min-width:850px"><thead><tr><th scope="col">标的</th><th scope="col">早报原判断</th><th scope="col">午报核对与调整</th><th scope="col">收盘验证</th><th scope="col">模拟结果</th></tr></thead><tbody>'+rows+'</tbody></table></div><p><a href="review.html?date='+esc(r.date)+'">查看当日模拟明细</a></p></section>';
}
function history(rs,settled,entries){
const requested=q.get('date');
const pinnedDate=/^\d{4}-\d{2}-\d{2}$/.test(requested??'')?requested:'';
const dates=[...new Set([...rs.map(r=>r.date),...entries.map(r=>r.date),...(pinnedDate?[pinnedDate]:[])])].sort().reverse();
function empty(d,t){
  if(!d)return t==='mid'&&!rs.some(r=>r.edition==='mid')?'<p>首份午报尚未发布。午报会在这里单独归档，不覆盖早报。</p>':'<p>没有符合条件的档案。</p>';
  const label={am:'早报',mid:'午报',pm:'晚报'}[t]??'报告';
  const indexed=entries.some(x=>x.date===d&&(!t||x.edition===t));
  const readable=rs.some(x=>x.date===d&&(!t||x.edition===t));
  const retry='archive.html?date='+d+(t?'&amp;slot='+t:'');
  const git='https://github.com/cyl-logan/panjing-market-desk/tree/main/data/'+d;
  const text=!indexed?d+' '+label+'尚未列入档案索引。':!readable?d+' '+label+'已列入索引，但目前无法读取。':d+' '+label+'没有符合所选股票的档案。';
  return '<p>'+esc(text)+'</p><p>'+(indexed&&!readable?'<a href="'+retry+'">重试本期</a> · <a href="'+git+'">查看同日 GitHub 档案</a> · ':'')+'<a href="archive.html">查看其他日期</a></p>';
}
const reviews=new Map(settled?.date?[[settled.date,settled]]:[]);
app.innerHTML=hero('按期保存 / EDITION ARCHIVE','把旧判断留在现场。','每份早报、午报和晚报独立存档，报告日期和行情日期分开。复核时看旧阈值，不用新结论盖掉原判断。')+'<section class="panel"><div class="ledger"><label>日期 <select id="date"><option value="">全部日期</option>'+dates.map(d=>'<option>'+d+'</option>').join('')+'</select></label><label>时段 <select id="slot"><option value="">全部时段</option><option value="am">早报</option><option value="mid">午报</option><option value="pm">晚报</option></select></label><label>股票 <select id="name"><option value="">全部标的</option>'+watch.map(([c,n])=>'<option value="'+c+'">'+n+'</option>').join('')+'</select></label></div><div id="entries" class="section"></div></section>';
const get=id=>document.querySelector('#'+id);
function draw(){const d=get('date').value,t=get('slot').value,n=get('name').value;get('entries').innerHTML=rs.filter(r=>(!d||r.date===d)&&(!t||r.edition===t)&&(!n||r.stocks.some(s=>s.code===n))).map(r=>'<article class="entry"><small>'+scope(r)+'</small><h3>'+esc(r.title)+'</h3>'+(r.edition==='pm'?(d?eveningLedger(r,rs,n,reviews.get(r.date)):'<p><a href="archive.html?date='+r.date+'&amp;slot=pm'+(n?'&amp;code='+n:'')+'">查看逐股策略对账 →</a></p>'):'')+'<p>'+esc(r.text)+'</p><p class="caption">'+esc(r.coverage)+'</p><p><a href="'+path(r)+'">JSON</a>'+(r.stocks.length&&(r.edition!=='mid'||r.hasCsv===true)?'<a href="'+path(r,'csv')+'" download>下载指标 CSV</a>':'')+(n?'<a href="'+href(n,r)+'">查看该股原判断 →</a>':'')+'</p></article>').join('')||empty(d,t);
if(d&&(!t||t==='pm')&&rs.some(r=>r.date===d&&r.edition==='pm')&&!reviews.has(d)){
reviews.set(d,null);
fetch('data/daytrade/'+d+'-review.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null).then(record=>{
if(record?.date===d){reviews.set(d,record);if(get('date').value===d)draw();}
});
}
}
if(['am','mid','pm'].includes(q.get('slot')))get('slot').value=q.get('slot');
if(pinnedDate)get('date').value=pinnedDate;
if(watch.some(([c])=>c===q.get('code')))get('name').value=q.get('code');
['date','slot','name'].forEach(id=>get(id).addEventListener('change',draw));draw();
}
async function start(){
const index=await fetch('data/index.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('index');return r.json()});
const entries=index.editions.filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&['am','mid','pm'].includes(x.edition)).sort((a,b)=>rank(b).localeCompare(rank(a)));
const rs=(await Promise.all(entries.map(x=>fetch(path(x),{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(y=>valid(y)&&y.date===x.date&&y.edition===x.edition?y:null).catch(()=>null)))).filter(Boolean);
if(page==='archive'){
const date=q.get('date'),slot=q.get('slot');
const settled=/^\d{4}-\d{2}-\d{2}$/.test(date??'')&&(!slot||slot==='pm')?await fetch('data/daytrade/'+date+'-review.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null):null;
return history(rs,settled,entries);
}
if(!rs.length)throw Error('editions');
if(page==='stock'){
if(!watch.some(x=>x[0]===code)){app.innerHTML=hero('选择标的','未找到股票','请从上方七个股票标签进入。');return}
const r=rs.find(x=>(!q.has('date')||x.date===q.get('date'))&&(!q.has('slot')||x.edition===q.get('slot'))&&x.stocks.some(s=>s.code===code));
if(!r){app.innerHTML=hero('历史档案','没有对应的逐股数据','本期可能只有摘要。请从上方标签查看该股最近一期，或打开历史档案。');return}
const s=r.stocks.find(s=>s.code===code);let extra=null;if(s.asOf==='2026-12-23'){const pack=await fetch('data/research/2026-12-23.json',{cache:'no-cache'}).then(x=>x.ok?x.json():null).catch(()=>null);extra=pack?.stocks?.[code]??null;}return stock(r,s,rs,extra)
}
const r=rs.find(x=>x.edition!=='mid'&&x.stocks.some(s=>Number.isFinite(s.metrics?.r5)))??rs.find(x=>x.stocks.length);if(!r){app.innerHTML=hero('历史档案','暂缺逐股指标','可先在历史档案查看简报。');return}
return home(r,rs)
}
start().catch(()=>{app.innerHTML='<section class="hero"><h1>数据暂时不可用</h1><p>可在 <a href="https://github.com/cyl-logan/panjing-market-desk/tree/main/data">GitHub 档案目录</a>查看已提交版本。</p></section>'});
