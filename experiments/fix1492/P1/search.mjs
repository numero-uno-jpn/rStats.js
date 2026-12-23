// node search.mjs <lib> <clm|clmm|polr|all> [seeds]: worst relative differences from the fit at the origin
import {data,tr} from './h.mjs';
const [,,lib,which='all',ns='4']=process.argv; const L=await import(`./${lib}.mjs`); L.setWarningHandler?.(()=>{});
// per model: formula, opts, and which coefs are invariant (index from the summary: names) 
const C={clm:[
 ['y ~ z*g',{},['z:gb','z:gc','z']],['y ~ x*z',{},['x:z','z']],['y ~ z + I(z^2)',{},['I(z^2)']],['y ~ z*g + z*h',{},['z:gb','z:hv']],
 ['y ~ x + z + offset(o)',{},['x','z']],['y ~ x + g',{scale:'~ z'},['z#s']],['y ~ x + g',{scale:'~ z*h'},['z:hv#s','z#s']],['y ~ x + z',{scale:'~ z + g'},['gb#s','z#s']],
 ['y ~ x',{nominal:'~ z'},['x']],['y ~ x',{nominal:'~ z*h'},['x']],['y ~ g + x',{nominal:'~ z',scale:'~ z'},['z#s']],['y ~ z*g',{scale:'~ z'},['z#s']],
 ['y ~ z*g',{nominal:'~ h'},['z:gb','z']],['y ~ z:g + g',{nominal:'~ h',link:'probit'},['z:gb']],['y ~ z*g',{threshold:'symmetric'},['z:gb']],['y ~ z*g',{threshold:'equidistant',link:'cloglog'},['z:gb']],
 ['y ~ z*g',{link:'cauchit'},['z:gb']]],
clmm:[['y ~ z*g + (1|s)',{},['z:gb','z']],['y ~ x*z + (1|s)',{},['x:z','z']],['y ~ z + I(z^2) + (1|s)',{},['I(z^2)']],['y ~ x + z + offset(o) + (1|s)',{},['x','z']],['y ~ z*h + (z|s)',{},['z:hv']],['y ~ z*g + (1|s)',{nAGQ:5,link:'probit'},['z:gb']]],
polr:[['y ~ z*g',{},['z:gb','z']],['y ~ x*z',{},['x:z','z']],['y ~ z + I(z^2)',{},['I(z^2)']],['y ~ x + z + offset(o)',{},['x','z']],['y ~ z*g + z*h',{method:'probit'},['z:gb','z:hv']],['y ~ z*g',{method:'cauchit'},['z:gb']]]};
const run=(k,f,o,d,unit)=>tr(()=>{const m=L[k](f,d,o);const s=L[k+'Summary'](m);const n=s.rows??s.names??m.coefNames;const T=s.values??s.table;
 const nAl=m.alpha?Object.keys(m.alpha).length:0,nB=m.beta?Object.keys(m.beta).length:0;
 const get=(nm)=>{const sc=nm.endsWith('#s');const b=nm.replace('#s','');let i=-1;const names=m.coefNames??n;for(let j=sc?nAl+nB:0;j<names.length;j++)if(names[j]===b&&(sc||k==='polr'||j>=nAl)){i=j;break}
  if(i<0)throw Error('no '+nm+' in '+names);return i};
 return {ll:m.logLik,code:m.convergence?.code??m.convergence??0,get,T,m}});
const kinds=which==='all'?Object.keys(C):which.split(',');const rel=(a,b)=>Math.abs(a-b)/Math.max(Math.abs(b),1e-3);
for(const k of kinds)for(const [f,o,inv] of C[k]){const row={};
 for(const [lab,c,u,off] of [['0+off3',0,1,3],['0+off1000',0,1,1000],['100',100,1,0],['100+off3',100,1,3],['2000',2000,1,0],['2000+off3',2000,1,3],['45000',45000,1,0],['45000+off3',45000,1,3],['2.46e6',2.46e6,1,0],['100u-3',100,1e-3,0],['2000u4',2000,1e4,0]]){
  if((off!==0)&&!f.includes('offset')&&!(c===0))continue; if(off!==0&&!f.includes('offset'))continue;
  let w=0,ws=0,wp=0,codes='',err='';
  for(let s=1;s<=+ns;s++){const d=data(s);const a=run(k,f,o,d);const dd={...d,z:d.z.map(v=>(v+c)*u),o:d.o.map(v=>v+off)};const b=run(k,f,o,dd);
   if(typeof a==='string'){err='base '+a;continue} if(typeof b==='string'){err=b.slice(0,60);continue}
   if(a.code!==b.code)codes+=`${a.code}>${b.code} `;
   w=Math.max(w,Math.abs(a.ll-b.ll));
   for(const nm of inv){const i=a.get(nm);if(!b.T[i]||!a.T[i]){ws=NaN;continue}const p=/I\(z\^2\)/.test(nm)?2:/z/.test(nm)?1:0;const q=u**p;const ea=a.T[i][0],eb=b.T[i][0]*q,sa=a.T[i][1],sb=b.T[i][1]*q;ws=Math.max(ws,Math.abs(ea-eb)/sa);const e=rel(sb/sa,1);ws=Math.max(ws,Number.isNaN(e)?Infinity:e)}
   // predictions
   if(k!=='clmm'){const nd={x:[.3,-1],z:[(5+c)*u,(17+c)*u],g:['b','a'],h:['u','v'],o:[.2+off,-.4+off]};const nd0={...nd,z:[5,17],o:[.2,-.4]};
    const pr=(m,x)=>{const r=tr(()=>k==='clm'?L.clmPredict(m,{newdata:x,seFit:true}):L.polrPredict(m,{newdata:x,type:'probs'}));return typeof r==='string'?[NaN]:k==='clm'?[r.fit,r.seFit].flat(9):[r.values??r.fit??r].flat(9)};
    const A=pr(a.m,nd0),B=pr(b.m,nd);A.forEach((v,i)=>{const e=Math.abs(v-B[i]);if(!Number.isNaN(v))wp=Math.max(wp,Number.isNaN(e)?Infinity:e)})}
  }
  row[lab]=`${w.toExponential(0)}/${ws.toExponential(0)}/${wp.toExponential(0)}${codes?' ['+codes.trim()+']':''}${err?' '+err:''}`}
 console.log(k,f,JSON.stringify(o),'\n   ',Object.entries(row).map(([a,b])=>a+': '+b).join(' | '))}
