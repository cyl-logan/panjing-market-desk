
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
const vals=actionable?'<div class="metrics"><div><small>原案入场区 / HKD</small><b>'+fmt(s.entry[0])+'–'+fmt(s.entry[1])+'</b></div><div><small>止损参考 / HKD</small><b>'+fmt(s.stop)+'</b></div><div><small>止盈参考 / HKD</small><b>'+fmt(s.target)+'</b></div><div><small>费用后收益风险估算</small><b>'+fmt(s.netRR,2,'×')+'</b></div></div>':'';
const cls=s.bias==='偏多'?'pos':s.bias==='偏空'?'neg':'dim';
return '<h2>日内交易计划</h2><p class="caption">'+esc(p.date)+' 香港时间 · '+esc(p.status)+'</p><p><strong class="'+cls+'">'+esc(s.bias)+' / '+esc(s.action)+'</strong></p>'+vals+t('为什么',s.reason)+t('什么时候才考虑',s.trigger)+(c==='688256'?'':t('当天结束',p.timeRule))+(actionable?'<p class="caption">'+esc(p.rrRule)+'</p>':'')+'<p><a href="daytrade.html">七股日内计划与适用条件 →</a></p>';
}

const dated=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s);
const same=(a,b)=>a===b||(a&&b&&typeof a==='object'&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)&&Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>Object.hasOwn(b,k)&&same(a[k],b[k])));
const minute=s=>typeof s==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s)?Number(s.slice(0,2))*60+Number(s.slice(3)):NaN;
function phase(p,r,clock){
 const date=clock.slice(0,10),at=minute(clock.slice(11,16));
 if(p.date<date)return '已过期｜仅供复盘，不作今日依据';
 if(p.release!=='am_frozen')return '盘前预览｜不是当日冻结原案，不执行';
 if(p.date>date)return '尚未到适用日期｜不执行';
 const day=new Date(date+'T00:00:00Z').getUTCDay();
 if(day===0||day===6||date==='2027-01-01'||p.hkSession==='closed')return '港股休市｜不执行';
 const stamp=r?.verifiedAt??'';
 if(r?.status!=='am_frozen'||r.date!==p.date||r.planRef?.date!==p.date||!(/^[a-f0-9]{40}$/.test(r.planRef?.sha??''))||!(/^\d{4}-\d{2}-\d{2}T0[0-8]:[0-5][0-9]:[0-5][0-9]\+08:00$/.test(stamp))||!stamp.startsWith(date+'T')||!same(p,r.planSnapshot))return '未核验盘前公开凭证｜不执行';
 const end=minute(p.entryCutoff),half=p.hkSession==='half';
 const knownHalf=['2026-12-31','2027-02-05'].includes(date);
 if(!['full','half'].includes(p.hkSession)||(knownHalf&&!half)||!Number.isFinite(end)||end<=570||end>(half?720:885))return '交易时段或停止入场时间未确认｜不执行';
 if(at>=end)return '已停止新开仓｜'+p.entryCutoff+' 香港时间截止';
 if(at<570)return '盘前已核验｜尚未进入连续交易';
 if(at>=720&&at<780)return '午休｜不新开仓';
 return '当日冻结原案｜仅在全部条件满足时观察';
}
const read=async p=>{const r=await fetch(p,{cache:'no-cache'});return r.ok?r.json():null;};
const hkt=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Hong_Kong',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());
(async()=>{
 const qd=q.get('date'),path=qd&&/^\d{4}-\d{2}-\d{2}$/.test(qd)?qd:'latest';
 const p=await read('data/daytrade/'+path+'.json');if(!p||!dated(p.date)||(path!=='latest'&&path!==p.date))throw Error('no plan');
 let receipt=null;
 if(p.release==='am_frozen')try{receipt=await read('data/daytrade/'+p.date+'-publication.json');}catch{}
 const expiry=esc(phase(p,receipt,hkt()));
 app.innerHTML=hero('日内交易 / 买入当天平仓','先决定该不该做。',esc(p.basis),expiry)+'<section class="panel"><h2>交易规则</h2><p>'+esc(p.timeRule)+'</p><p>'+esc(p.rrRule)+'</p><p class="caption">默认只做多，不做空，不留隔夜。'+Object.entries(p.sources??{}).map(([k,u])=>'<a href="'+url(u)+'">'+({calendar:'交易日历',fees:'港交所费率',rules:'市场规则'}[k]??'来源')+'</a>').join(' · ')+'</p></section><div class="grid section">'+watch.map(([c,n])=>p.stocks?.[c]?'<section class="panel" id="d'+c+'"><h2><a href="'+href(c)+'">'+esc(n)+'</a></h2>'+dayMarkup(p,c).replace('<h2>日内交易计划</h2>','').replace('<p><a href="daytrade.html">七股日内计划与适用条件 →</a></p>','')+'</section>':'').join('')+'</div><p><a href="data/daytrade/'+esc(p.date)+'.json">当期原始日内计划 JSON</a> · <a href="https://github.com/cyl-logan/panjing-market-desk/tree/main/data/daytrade">历次日内计划档案</a></p>';
 const badge=app.querySelector('.hero .pill');
 if(badge)setInterval(()=>{badge.textContent=phase(p,receipt,hkt());},15000);
})().catch(()=>{app.innerHTML='<section class="hero"><h1>没有可用的日内计划</h1><p>不拿过期价补空白。</p></section>'});
