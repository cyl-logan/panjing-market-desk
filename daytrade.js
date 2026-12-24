
'use strict';
const watch=[['02899','紫金矿业'],['00981','中芯国际'],['00100','MiniMax'],['02513','智谱'],['01801','信达生物'],['09868','小鹏集团'],['688256','寒武纪']];
const q=new URLSearchParams(location.search),app=document.querySelector('#dayapp'),page=document.body.dataset.page,code=q.get('code');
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

function dayMarkup(p,c){
const s=p?.stocks?.[c];if(!s)return '';
const actionable=Array.isArray(s.entry)&&s.entry.length===2&&[...s.entry,s.stop,s.target,s.netRR].every(Number.isFinite)&&s.stop<s.entry[0]&&s.entry[0]<=s.entry[1]&&s.entry[1]<s.target;
const t=(k,v)=>'<div class="scenario"><h3>'+k+'</h3><p>'+esc(v)+'</p></div>';
const vals=actionable?'<div class="metrics"><div><small>考虑入场 / HKD</small><b>'+fmt(s.entry[0])+'–'+fmt(s.entry[1])+'</b></div><div><small>止损参考 / HKD</small><b>'+fmt(s.stop)+'</b></div><div><small>止盈参考 / HKD</small><b>'+fmt(s.target)+'</b></div><div><small>费用后收益风险估算</small><b>'+fmt(s.netRR,2,'×')+'</b></div></div>':'';
const cls=s.bias==='偏多'?'pos':s.bias==='偏空'?'neg':'dim';
return '<h2>日内交易计划</h2><p class="caption">'+esc(p.date)+' 香港时间 · '+esc(p.status)+'</p><p><strong class="'+cls+'">'+esc(s.bias)+' / '+esc(s.action)+'</strong></p>'+vals+t('为什么',s.reason)+t('什么时候才考虑',s.trigger)+(c==='688256'?'':t('当天结束',p.timeRule))+(actionable?'<p class="caption">'+esc(p.rrRule)+'</p>':'')+'<p><a href="daytrade.html">七股日内计划与适用条件 →</a></p>';
}
async function fillDay(c){
const el=document.querySelector('#daytrade');if(!el)return;try{const x=await fetch('data/daytrade/latest.json',{cache:'no-cache'});if(!x.ok)throw Error('plan');const p=await x.json();const now=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Hong_Kong',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());el.innerHTML=(p.date+' '+(p.entryCutoff??'14:45'))<=now?'<h2>日内交易计划</h2><p>此期已过期，不作今日依据。</p><p><a href="daytrade.html">查看日内计划</a></p>':dayMarkup(p,c)||'<p>未发布此股的日内计划。</p>';}catch{el.innerHTML='<h2>日内交易计划</h2><p>本期数据暂不可用，不用旧价作买卖点。</p>';}
}

(async()=>{
 const qd=q.get('date'),path=qd&&/^\d{4}-\d{2}-\d{2}$/.test(qd)?qd:'latest';
 const r=await fetch('data/daytrade/'+path+'.json',{cache:'no-cache'});if(!r.ok)throw Error('no plan');const p=await r.json();
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Hong_Kong',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());
 const expiry=(p.date+' '+(p.entryCutoff??'14:45'))<=today?'已过期，仅用于复盘，不作今日依据':'只适用 '+esc(p.date)+'；未触发不做';
 app.innerHTML=hero('日内交易 / 买入当天平仓','先决定该不该做。',esc(p.basis),expiry)+'<section class="panel"><h2>交易规则</h2><p>'+esc(p.timeRule)+'</p><p>'+esc(p.rrRule)+'</p><p class="caption">默认只做多，不做空，不留隔夜。'+Object.entries(p.sources??{}).map(([k,u])=>'<a href="'+url(u)+'">'+({calendar:'交易日历',fees:'港交所费率',rules:'市场规则'}[k]??'来源')+'</a>').join(' · ')+'</p></section><div class="grid section">'+watch.map(([c,n])=>p.stocks?.[c]?'<section class="panel" id="d'+c+'"><h2><a href="'+href(c)+'">'+esc(n)+'</a></h2>'+dayMarkup(p,c).replace('<h2>日内交易计划</h2>','').replace('<p><a href="daytrade.html">七股日内计划与适用条件 →</a></p>','')+'</section>':'').join('')+'</div><p><a href="data/daytrade/'+esc(p.date)+'.json">当期原始日内计划 JSON</a> · <a href="https://github.com/cyl-logan/panjing-market-desk/tree/main/data/daytrade">历次日内计划档案</a></p>';
})().catch(()=>{app.innerHTML='<section class="hero"><h1>没有可用的日内计划</h1><p>不拿过期价补空白。</p></section>'});
