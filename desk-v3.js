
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
const rank=r=>r.date+(r.edition==='pm'?'1':'0');
const valid=r=>r&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&['am','pm'].includes(r.edition)&&Array.isArray(r.stocks);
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
const shortlist=records.map(s=>'<a href="'+href(s.code,latest)+'"><div><span>'+esc(s.name)+'</span><small>'+esc(s.headline)+'</small></div><strong class="'+shade(s.metrics?.r5)+' mono">'+signed(s.metrics?.r5)+'</strong></a>').join('');
const heads=['标的','5 日涨跌','量比','距 MA20','RSI','ATR%'];
const rows=records.map(s=>'<tr><td><a href="'+href(s.code,latest)+'">'+esc(s.name)+'</a></td><td class="'+shade(s.metrics?.r5)+'">'+signed(s.metrics?.r5)+'</td><td>'+fmt(s.metrics?.rvol,2,'×')+'</td><td>'+signed(s.metrics?.dist,2,' ATR')+'</td><td>'+fmt(s.metrics?.rsi,1)+'</td><td>'+fmt(s.metrics?.atrp,2,'%')+'</td></tr>').join('');
app.innerHTML=hero('七股观察 / RESEARCH &amp; REVIEW','先看分化，再看证据。',esc(pub.title)+'。逐只看价格走到了哪、成交有没有确认，以及哪条线会推翻判断。','所示量价：'+scope(latest))+
'<div class="grid"><section class="panel"><h2>七股位置图</h2><p class="caption">纵轴看方向，横轴看离均线多远。高位不等于见顶，低位也不是止跌。点标的进复盘。</p>'+map(records)+'</section><section class="panel"><h2>这期在看什么</h2><div class="list">'+shortlist+'</div></section></div><section class="panel section"><h2>量价对照</h2><div class="scroll"><table class="table"><thead><tr>'+heads.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div><p class="caption">量比 = 当日成交量 ÷ 此前 20 个可比完整交易日平均成交量。5 日涨跌不是相对指数收益。</p><p><a href="archive.html">翻历史报告与下载数据 →</a></p></section>';
}
function stock(r,s,rs){
const m=s.metrics??{}, periods=rs.filter(t=>t.stocks.some(z=>z.code===s.code));
const l=periods.map(t=>'<a href="'+href(s.code,t)+'"'+(rank(t)===rank(r)?' aria-current="page"':'')+'><span>'+scope(t)+'</span><small>'+esc(t.stocks.find(z=>z.code===s.code).headline)+'</small></a>').join('');
const tiles=[['近五日',signed(m.r5)],['成交量比',fmt(m.rvol,2,'×')],['RSI 14',fmt(m.rsi,1)],['ATR / 收盘',fmt(m.atrp,2,'%')]];
document.title=s.name+'｜盘镜';
app.innerHTML=hero(esc(s.code+' / '+s.sector+' / '+s.ccy),esc(s.name),esc(s.headline),scope(r))+
'<div class="grid"><section class="panel"><h2>价格在哪里</h2>'+ladder(s)+'<div class="metrics">'+tiles.map(([l,v])=>'<div><small>'+l+'</small><b>'+v+'</b></div>').join('')+'</div><p class="caption">价位示意，不是K线；<a target="_blank" rel="noopener" href="'+url(s.chartUrl)+'">查看来源站完整K线及成交量 ↗</a></p></section>'+
'<section class="panel"><h2>判断怎么验证</h2>'+sc('现在看到什么',s.evidence)+sc('出现什么才确认',s.confirm,'good')+sc('怎样算看错',s.invalid,'bad')+'</section></div>'+
'<div class="grid section"><section class="panel"><h2>动能 / KDJ</h2><p class="caption">K（青）'+fmt(m.k,1)+' · D（黄）'+fmt(m.d,1)+' · J（紫）'+fmt(m.j,1)+'。虚线是 20、80 参考，不作自动买卖信号。</p>'+kdj(s.kdj)+'</section><section class="panel"><h2>下一次核对什么</h2>'+sc('基本面验证点',s.nextCheck)+sc('当期事件',s.event)+sc('事后核对', (s.review?.status||'待复核')+'。'+(s.review?.rule||''))+'</section></div>'+
'<div class="grid section"><section class="panel"><h2>未来 6–12 个月：三套假设</h2>'+sc('基准',s.base)+sc('偏强',s.bull,'good')+sc('偏弱',s.bear,'bad')+'<p class="caption">不把短线价位当作估值目标。'+(s.sources??[]).map((u,i)=>'<a href="'+url(u)+'">公司／政策来源 '+(i+1)+'</a>').join(' · ')+' · <a href="'+url(s.source)+'">行情来源</a></p></section><section class="panel"><h2>翻这只股票的旧判断</h2><div class="list">'+l+'</div><p><a href="'+path(r)+'">当期 JSON</a> · <a href="'+path(r,'csv')+'" download>下载指标 CSV</a> · <a href="archive.html">全站档案</a></p></section></div>';
}
function history(rs){
app.innerHTML=hero('按期保存 / EDITION ARCHIVE','把旧判断留在现场。','每份早晚报独立存档，报告日期和行情日期分开。复核时看旧阈值，不用新结论盖掉原判断。')+'<section class="panel"><div class="ledger"><label>日期 <select id="date"><option value="">全部日期</option>'+[...new Set(rs.map(r=>r.date))].map(d=>'<option>'+d+'</option>').join('')+'</select></label><label>时段 <select id="slot"><option value="">早报与晚报</option><option value="am">早报</option><option value="pm">晚报</option></select></label><label>股票 <select id="name"><option value="">全部标的</option>'+watch.map(([c,n])=>'<option value="'+c+'">'+n+'</option>').join('')+'</select></label></div><div id="entries" class="section"></div></section>';
const get=id=>document.querySelector('#'+id);
function draw(){const d=get('date').value,t=get('slot').value,n=get('name').value;get('entries').innerHTML=rs.filter(r=>(!d||r.date===d)&&(!t||r.edition===t)&&(!n||r.stocks.some(s=>s.code===n))).map(r=>'<article class="entry"><small>'+scope(r)+'</small><h3>'+esc(r.title)+'</h3><p>'+esc(r.text)+'</p><p class="caption">'+esc(r.coverage)+'</p><p><a href="'+path(r)+'">JSON</a>'+(r.stocks.length?'<a href="'+path(r,'csv')+'" download>下载指标 CSV</a>':'')+(n?'<a href="'+href(n,r)+'">查看该股原判断 →</a>':'')+'</p></article>').join('')||'<p>没有符合条件的档案。</p>'}
['date','slot','name'].forEach(id=>get(id).addEventListener('change',draw));draw();
}
async function start(){
const index=await fetch('data/index.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('index');return r.json()});
const entries=index.editions.filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&['am','pm'].includes(x.edition)).sort((a,b)=>rank(b).localeCompare(rank(a)));
const rs=(await Promise.all(entries.map(x=>fetch(path(x),{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null)))).filter(valid);
if(!rs.length)throw Error('editions');
if(page==='archive')return history(rs);
if(page==='stock'){
if(!watch.some(x=>x[0]===code)){app.innerHTML=hero('选择标的','未找到股票','请从上方七个股票标签进入。');return}
const r=rs.find(x=>(!q.has('date')||x.date===q.get('date'))&&(!q.has('slot')||x.edition===q.get('slot'))&&x.stocks.some(s=>s.code===code));
if(!r){app.innerHTML=hero('历史档案','没有对应的逐股数据','本期可能只有摘要。请从上方标签查看该股最近一期，或打开历史档案。');return}
return stock(r,r.stocks.find(s=>s.code===code),rs)
}
const r=rs.find(x=>x.stocks.length);if(!r){app.innerHTML=hero('历史档案','暂缺逐股指标','可先在历史档案查看简报。');return}
return home(r,rs)
}
start().catch(()=>{app.innerHTML='<section class="hero"><h1>数据暂时不可用</h1><p>可在 <a href="https://github.com/cyl-logan/panjing-market-desk/tree/main/data">GitHub 档案目录</a>查看已提交版本。</p></section>'});
