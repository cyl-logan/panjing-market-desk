
(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.PanjingReview=api;})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const prices=n=>Number.isFinite(n)&&n>0;
const timestamp=x=>typeof x==='string'&&/^([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(x);
const exchange=(ts,close='16:00:00')=>timestamp(ts)&&((ts>='09:30:00'&&ts<'12:00:00')||(ts>='13:00:00'&&ts<=close));
const statusLabels={pending:'待复盘',not_triggered:'未触发',triggered_no_fill:'触发未成交',skip:'按计划不做',not_applicable:'不适用',unverified:'无法判定',win:'模拟净盈利',loss:'模拟净亏损',flat:'模拟持平'};
function judge(code,plan,record,opt={}){
 const v=(status,explanation)=>({status,label:statusLabels[status],explanation});
 if(code==='688256')return v('not_applicable','科创板新买入股票不适用于买入当日卖出的计划。');
 if(!plan)return v('unverified','没有早报原计划，不做事后回填。');
 if(!Array.isArray(plan.entry)||plan.entry.length!==2)return v('skip',plan.reason||'早报没有设置买入计划。');
 if(!record)return v('pending','等待当日分时证据，暂不记盈亏。');
 const text=record.note||'';
 const [floor,ceil]=plan.entry;
 if(![floor,ceil,plan.stop,plan.target].every(prices)||!(plan.stop<floor&&floor<=ceil&&ceil<plan.target))return v('unverified','原计划价位不完整或存在冲突。');
 if(record.status==='unverified')return v('unverified',text||'缺可靠分时或成交先后不明。');
 if(record.status==='not_triggered'||record.status==='triggered_no_fill'){
  if(!(record.verified&&record.evidence&&text))return v('unverified','未验证完整观察窗口，不能认定没有触发。');
  return v(record.status,text);
 }
 if(record.status!=='closed'||!record.verified||!record.evidence||record.sequenceClear!==true)return v('unverified','成交或止盈止损先后无法核实。');
 const e=record.entry,x=record.exit,first=opt.earliestEntry??'09:45:00',last=opt.entryCutoff??'14:45:00',end=opt.closeTime??'16:00:00';
 if(!e||!x||![e.price,x.price].every(prices)||!exchange(e.time,end)||!exchange(x.time,end)||e.time<first||e.time>=last||x.time<=e.time||e.price<floor||e.price>ceil)return v('unverified','记录不符合原入场时间、价格或先后顺序。');
 if(!['target','stop','time'].includes(x.type)||(x.type==='stop'&&x.price>plan.stop)||(x.type==='target'&&x.price<plan.target)||(x.type==='time'&&x.time<(opt.timeExit??'15:45:00')))return v('unverified','退出价格或时间不符合原止盈、止损或时间平仓口径。');
 const cost=Number.isFinite(record.costPerShare)&&record.costPerShare>=0?record.costPerShare:null;
 if(cost===null||!record.costBasis)return v('unverified','费用假设未记录，不能判定净盈亏。');
 const gross=x.price-e.price,net=gross-cost,netPct=100*net/e.price,risk=e.price-plan.stop+cost;
 const sign=Math.abs(net)<.0000001?'flat':net>0?'win':'loss';
 return {...v(sign,text),e,x,net,gross,netPct,riskUnits:risk>0?net/risk:null,cost,costBasis:record.costBasis};
}
return {judge};
});
