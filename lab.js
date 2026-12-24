"use strict";
const $=id=>document.getElementById(id);
const nn=(n,d=2)=>Number.isFinite(n)?n.toLocaleString("en-US",{minimumFractionDigits:d,maximumFractionDigits:d}):"样本不足";
const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function parse(text){
 const lines=text.replace(/^\uFEFF/,"").trim().split(/\r?\n/).filter(s=>s.trim());
 const fields=s=>{const a=[];let v="",q=false;for(let i=0;i<s.length;i++){const c=s[i];if(c==='"'){if(q&&s[i+1]==='"'){v+='"';i++}else q=!q;}else if(c===","&&!q){a.push(v.trim());v="";}else v+=c;}if(q)throw Error("CSV 中有未闭合的引号。");a.push(v.trim());return a;};
 const header=fields(lines.shift()||"").map(v=>v.toLowerCase());const keys=["date","open","high","low","close","volume"],ids=keys.map(k=>header.indexOf(k));if(ids.some(i=>i<0))throw Error("列名至少包含 date,open,high,low,close,volume。");
 let seen=new Set(); const bars=lines.map((line,i)=>{const a=fields(line),[date,...f]=ids.map(j=>a[j]??"");const [o,h,l,c,v]=f.map(x=>/^\d+(\.\d+)?$/.test(x)?Number(x):NaN);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||Number.isNaN(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||seen.has(date)||![o,h,l,c,v].every(Number.isFinite)||Math.min(o,h,l,c)<=0||v<0||l>Math.min(o,c)||h<Math.max(o,c)||l>h)throw Error("第 "+(i+2)+" 行日期重复或 OHLCV 不有效。请用不带千分位的原始数值。");seen.add(date);return {date,o,h,l,c,v};});
 if(bars.length<2||bars.length>12000)throw Error("请导入 2 至 12,000 根日线。"); return bars.sort((a,b)=>a.date.localeCompare(b.date));
}
function calc(a){
 let seedT=0,seedG=0,seedL=0,atr=null,g=null,l=null;
 return a.map((b,i)=>{const p=a[i-1],base=a.slice(Math.max(0,i-20),i),sma=n=>i+1>=n?avg(a.slice(i+1-n,i+1).map(z=>z.c)):null;
 if(p){const tr=Math.max(b.h-b.l,Math.abs(b.h-p.c),Math.abs(b.l-p.c)),d=b.c-p.c,up=Math.max(d,0),dn=Math.max(-d,0);if(i<=14){seedT+=tr;seedG+=up;seedL+=dn;if(i===14){atr=seedT/14;g=seedG/14;l=seedL/14;}}else{atr=(13*atr+tr)/14;g=(13*g+up)/14;l=(13*l+dn)/14;}}
 const mean=base.length===20?avg(base.map(z=>z.v)):null;
 return {...b,s20:sma(20),s60:sma(60),rsi:g===null?null:l===0?(g===0?50:100):100-100/(1+g/l),atr,mean,rvol:mean>0?b.v/mean:null,lo:base.length===20?Math.min(...base.map(z=>z.l)):null,hi:base.length===20?Math.max(...base.map(z=>z.h)):null};});
}
const metric=(k,v)=>'<div><span class="metricLabel">'+esc(k)+'</span><span class="metricVal">'+esc(v)+'</span></div>';
let model=[];
function draw(){
 if(!model.length)return;
 const data=model.slice(-Number($("period").value)),t=data.at(-1),n=data.length;
 $("metrics").innerHTML=metric("收盘",nn(t.c))+metric("SMA20",nn(t.s20))+metric("SMA60",nn(t.s60))+metric("RVOL20",Number.isFinite(t.rvol)?nn(t.rvol)+"×":"样本不足")+metric("ATR14 / ATR%",t.atr===null?"样本不足":nn(t.atr)+" / "+nn(t.atr/t.c*100,1)+"%")+metric("RSI14",nn(t.rsi,1));
 $("legend").hidden=false;
 const W=900,H=520,L=72,R=884,pt=23,pb=249,vt=274,vb=374,rt=399,rb=493,step=(R-L)/n,x=i=>L+(i+.5)*step,body=Math.max(2,Math.min(10,step*.58));
 const px=data.flatMap(d=>[d.h,d.l,d.s20,d.s60,d.hi,d.lo]).filter(Number.isFinite);let lo=Math.min(...px),hi=Math.max(...px);const pad=(hi-lo||Math.max(hi*.01,.1))*.08;lo-=pad;hi+=pad;
 const y=v=>pb-(v-lo)*(pb-pt)/(hi-lo),maxV=Math.max(1,...data.flatMap(d=>[d.v,d.mean||0])),vy=v=>vb-v*(vb-vt)/maxV,ry=v=>rb-v*(rb-rt)/100;
 const paths=(k,fn,color,dash="")=>{let pending=true,d="";data.forEach((r,i)=>{const v=r[k];if(!Number.isFinite(v)){pending=true;return;}d+=(pending?"M":"L")+x(i).toFixed(1)+" "+fn(v).toFixed(1)+" ";pending=false});return '<path d="'+d+'" fill="none" stroke="'+color+'" stroke-width="1.6" stroke-dasharray="'+dash+'"/>';};
 const grid=(Y,label)=>'<line x1="'+L+'" x2="'+R+'" y1="'+Y+'" y2="'+Y+'" stroke="#2d4259"/><text x="'+(L-7)+'" y="'+(Y+4)+'" text-anchor="end">'+esc(label)+'</text>';
 const gridPx=Array.from({length:5},(_,i)=>{const k=lo+(hi-lo)*i/4;return grid(y(k),nn(k,hi>300?0:2));}).join("");
 const bars=data.map((d,i)=>{const col=d.c>=d.o?"#4be4b0":"#ff8194",top=Math.min(y(d.o),y(d.c));return '<line x1="'+x(i)+'" x2="'+x(i)+'" y1="'+y(d.h)+'" y2="'+y(d.l)+'" stroke="'+col+'"/><rect x="'+(x(i)-body/2)+'" y="'+top+'" width="'+body+'" height="'+Math.max(1.5,Math.abs(y(d.o)-y(d.c)))+'" fill="'+col+'"/><rect x="'+(x(i)-body/2)+'" y="'+vy(d.v)+'" width="'+body+'" height="'+(vb-vy(d.v))+'" fill="'+col+'" opacity=".55"/>';}).join("");
 const txts=[0,Math.floor(n/2),n-1].filter((x,i,a)=>a.indexOf(x)===i).map(i=>'<text x="'+x(i)+'" y="514" text-anchor="'+(i===0?"start":i===n-1?"end":"middle")+'">'+esc(data[i].date.slice(5))+'</text>').join("");
 $("drawing").innerHTML='<svg class="chartSvg" viewBox="0 0 '+W+' '+H+'" role="img" tabindex="0" aria-label="日线指标图，左右箭头切换日期"><g fill="#a9bbd1" font-size="14">'+gridPx+grid(vb,"量")+grid(ry(70),"70")+grid(ry(30),"30")+bars+paths("s20",y,"#7bd5ff")+paths("s60",y,"#cc9bf3")+paths("hi",y,"#a9bbd1","5 4")+paths("lo",y,"#a9bbd1","5 4")+paths("mean",vy,"#f5c574")+paths("rsi",ry,"#7bd5ff")+txts+'<line id="guide" y1="15" y2="493" stroke="#f5c574" opacity=".63" stroke-dasharray="4 4"/></g></svg>';
 const svg=$("drawing").querySelector("svg");let k=n-1;
 const inspect=i=>{k=Math.max(0,Math.min(n-1,i));const d=data[k];$("chartRead").textContent=d.date+" ｜开 "+nn(d.o)+" 高 "+nn(d.h)+" 低 "+nn(d.l)+" 收 "+nn(d.c)+" ｜量 "+nn(d.v,0)+" 股｜量比 "+nn(d.rvol)+"｜RSI "+nn(d.rsi,1);for(const key of ["x1","x2"])$("guide").setAttribute(key,x(k));};inspect(k);
 svg.onpointermove=e=>{const r=svg.getBoundingClientRect();inspect(Math.floor(((e.clientX-r.left)*W/r.width-L)/step));};
 svg.onkeydown=e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();inspect(k+(e.key==="ArrowLeft"?-1:1));}};
}
$("data").onchange=async e=>{const f=e.currentTarget.files[0];if(!f)return;try{if(f.size>3e6)throw Error("CSV 超过 3 MB。");model=calc(parse(await f.text()));$("status").textContent="已导入 "+model.length+" 根日线，末日 "+model.at(-1).date+"。日期、市场与复权口径由文件提供。";draw();}catch(ex){model=[];for(const id of ["metrics","drawing","chartRead"])$(id).textContent="";$("legend").hidden=true;$("status").textContent=ex.message;}};
$("period").onchange=draw;