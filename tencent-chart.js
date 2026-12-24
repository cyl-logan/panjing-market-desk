
(function(){
'use strict';
const stocks=new Set(['02899','00981','00100','02513','01801','09868']);
const dateOK=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x);
const f=(n,d=2)=>Number.isFinite(n)?n.toFixed(d):'—';
const n=x=>typeof x==='number'||(typeof x==='string'&&x.trim()!=='')?Number(x):NaN;
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function parse(text,code){
 const body=text.trim();
 const raw=body[0]==='{'?body:body.replace(/^kline_dayqfq\s*=\s*/,'').replace(/;\s*$/,'');
 const json=JSON.parse(raw);
 if(json.code!==0)throw new Error('行情源返回失败');
 const x=json.data?.['hk'+code];
 const adjusted=Array.isArray(x?.qfqday)&&x.qfqday.length>0;
 const rows=adjusted?x.qfqday:x?.day;
 if(!Array.isArray(rows)||rows.length<9)throw new Error('没有足够有效日线');
 const by=new Map();
 for(const r of rows){
  if(!Array.isArray(r)||!dateOK(r[0]))continue;
  const [o,c,hi,lo,v]=r.slice(1,6).map(n);
  if(![o,c,hi,lo,v].every(Number.isFinite)||lo<=0||lo>Math.min(o,c)||hi<Math.max(o,c)||v<0)continue;
  const x=[r[0],o,c,hi,lo,v];const old=by.get(r[0]);
  if(old&&old.some((t,i)=>t!==x[i]))throw new Error('同一天有冲突的日线');
  by.set(r[0],x);
 }
 return {rows:[...by.values()].sort((a,b)=>a[0].localeCompare(b[0])),adjusted};
}
function enrich(raw){
 let k=50,d=50;return raw.map((r,i)=>{
  if(i<8)return {r,a:null};
  const w=raw.slice(i-8,i+1),lo=Math.min(...w.map(p=>p[4])),hi=Math.max(...w.map(p=>p[3]));
  const rsv=hi===lo?50:100*(r[2]-lo)/(hi-lo);
  k=(2*k+rsv)/3;d=(2*d+k)/3;
  return {r,a:[k,d,3*k-2*d]};
 });
}
function minusMonths(date,months){
 const dt=new Date(date+'T00:00:00Z');const day=dt.getUTCDate();
 dt.setUTCDate(1);dt.setUTCMonth(dt.getUTCMonth()-months);
 dt.setUTCDate(Math.min(day,new Date(Date.UTC(dt.getUTCFullYear(),dt.getUTCMonth()+1,0)).getUTCDate()));
 return dt.toISOString().slice(0,10);
}
function view(el, enriched, adjusted, label, partial){
 let span=3;
 function draw(){
 const last=enriched.at(-1).r[0],from=minusMonths(last,span);
 const rows=enriched.filter(x=>x.r[0]>=from),warm=enriched.length-rows.length;
 const total=rows.length, date0=rows[0].r[0];
 if(total<2)throw new Error('不足以画历史图');
 const l=Math.min(...rows.map(x=>x.r[4])),u=Math.max(...rows.map(x=>x.r[3])),gap=Math.max(u-l,u*.002),lo=l-gap*.07,hi=u+gap*.07;
 const vMax=Math.max(1,...rows.map(x=>x.r[5])),jz=rows.flatMap(x=>x.a??[]),aLo=Math.min(0,...jz),aHi=Math.max(100,...jz);
 const X=i=>66+((i+.5)/total)*752,P=n=>204-178*(n-lo)/(hi-lo),K=n=>340-94*(n-aLo)/(aHi-aLo),V=n=>467-76*n/vMax;
 const mark=[...new Set([0,Math.round((total-1)/3),Math.round(2*(total-1)/3),total-1])];
 const colors=['#c5efa9','#ffd29b','#c8aaf8'];
 const w=Math.min(13,620/total);
 const grid=(y,t)=>'<path d="M66 '+y+' H818" stroke="#516157" stroke-dasharray="3 6"/><text x="59" y="'+(y+4)+'" text-anchor="end" font-size="11">'+h(t)+'</text>';
 const c=rows.map(({r},i)=>{const col=r[2]>=r[1]?'#c5efa9':'#ffad9e',x=X(i);return '<path d="M'+x+' '+P(r[3])+' V'+P(r[4])+'" stroke="'+col+'" stroke-width="1.3"/><rect x="'+(x-w/2)+'" y="'+Math.min(P(r[1]),P(r[2]))+'" width="'+w+'" height="'+Math.max(1,Math.abs(P(r[1])-P(r[2])))+'" fill="'+col+'"/>'}).join('');
 const kd=colors.map((color,j)=>'<polyline fill="none" stroke="'+color+'" stroke-width="'+(j===2?1.5:2.2)+'" points="'+rows.map((x,i)=>x.a?X(i)+','+K(x.a[j]):'').filter(Boolean).join(' ')+'"/>').join('');
 const volume=rows.map(({r},i)=>'<rect x="'+(X(i)-w/2)+'" y="'+V(r[5])+'" width="'+w+'" height="'+(467-V(r[5]))+'" fill="'+(r[2]>=r[1]?'#79a282':'#b97770')+'"/>').join('');
 const svg='<svg viewBox="0 0 842 506" id="txplot" role="img" aria-label="同一日期轴上的日K线、KDJ与成交量">'+
 '<text x="66" y="15" font-size="13">日 K（港元）</text>'+[0,1,2,3].map(i=>lo+(hi-lo)*i/3).map(v=>grid(P(v),f(v))).join('')+c+
 '<text x="66" y="237" font-size="13">KDJ（9, 3, 3）</text>'+[20,80].map(n=>grid(K(n),n)).join('')+kd+
 '<text x="66" y="379" font-size="13">日成交量</text>'+grid(V(vMax/2),new Intl.NumberFormat('zh-CN',{notation:'compact',maximumFractionDigits:1}).format(vMax/2))+volume+
 '<path id="txcursor" fill="none" stroke="#e5eedd" opacity=".55" d="M'+X(total-1)+' 23 V471"/>'+
 mark.map((j,i)=>'<text x="'+X(j)+'" y="492" text-anchor="'+(i===0?'start':i===mark.length-1?'end':'middle')+'" font-size="12">'+h(rows[j].r[0].slice(5))+'</text>').join('')+'</svg>';
 el.innerHTML='<div class="chart-head"><h3>日 K、KDJ、成交量</h3><div><button type="button" data-txspan="1" aria-pressed="'+(span===1)+'">1 个月</button> <button type="button" data-txspan="3" aria-pressed="'+(span===3)+'">3 个月</button></div></div>'+
 '<p class="caption">腾讯行情 · '+(adjusted?'前复权价格':'接口日线口径')+' · '+h(label)+' · '+h(date0)+' 至 '+h(last)+' · '+total+' 个交易日 · '+warm+' 根日线预热'+(partial?' · 末根为当日数据，盘中可能变化':'')+'</p>'+
 '<div id="txvalues" class="mono"></div><div class="chart-svg">'+svg+'</div><label class="chart-head" for="txrange">查看某日 <input id="txrange" type="range" min="0" max="'+(total-1)+'" value="'+(total-1)+'"></label><p class="caption">数据仅在打开此页时请求，不保存原始行情或图表。K（绿）、D（黄）、J（紫）。技术图不替代下方归档研究，也不视为成交信号。</p>';
 const values=el.querySelector('#txvalues'),cursor=el.querySelector('#txcursor'),range=el.querySelector('#txrange'),plot=el.querySelector('#txplot');
 function pick(i){i=Math.max(0,Math.min(total-1,i));const {r,a}=rows[i];range.value=String(i);cursor.setAttribute('d','M'+X(i)+' 23 V471');values.textContent=r[0]+'　开 '+f(r[1])+'　高 '+f(r[3])+'　低 '+f(r[4])+'　收 '+f(r[2])+'　量 '+Number(r[5]).toLocaleString('zh-CN')+'　K '+f(a?.[0])+'　D '+f(a?.[1])+'　J '+f(a?.[2]);}
 range.addEventListener('input',()=>pick(Number(range.value)));
 plot.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const b=plot.getBoundingClientRect();pick(Math.round(((e.clientX-b.left)/b.width*842-66)/752*total-.5));});
 el.querySelectorAll('[data-txspan]').forEach(btn=>btn.addEventListener('click',()=>{span=Number(btn.dataset.txspan);draw();el.querySelector('[data-txspan="'+span+'"]').focus();}));
 pick(total-1);
 }
 draw();
}
async function load({code,asOf,pinned}){
 if(!stocks.has(code))return;
 const el=document.querySelector('#tencent-market');
 if(!el)return;
 const addr=new URL('https://web.ifzq.gtimg.cn/appstock/app/hkfqkline/get');
 addr.searchParams.set('_var','kline_dayqfq');
 addr.searchParams.set('param','hk'+code+',day,,'+(pinned&&dateOK(asOf)?asOf:'')+',180,qfq');
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),11000);
 try {
   const res=await fetch(addr,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:ctl.signal});
   if(!res.ok)throw new Error('行情暂不可用');
   const data=parse(await res.text(),code);
   const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Hong_Kong',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
   const limit=pinned&&dateOK(asOf)?asOf:today;
   const rows=data.rows.filter(r=>r[0]<=limit);
   if(rows.length<9)throw new Error('报告日期无足够日线');
   const last=rows.at(-1)[0],label=pinned?'对齐所选历史报告':'打开时请求';
   view(el,enrich(rows),data.adjusted,label,last===today);
   const snap=document.querySelector('#daycandle');if(snap)snap.hidden=true;
 }catch{el.innerHTML='<p class="caption">腾讯行情暂未加载，仍可看下方归档指标和本期单日快照。不以旧数据冒充最新行情。</p>';}
 finally{clearTimeout(timer);}
}
window.PanjingTencent={load};
})();
