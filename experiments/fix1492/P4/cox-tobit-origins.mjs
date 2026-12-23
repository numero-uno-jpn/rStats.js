import {N,rng,data} from './h.mjs';
const rel=(a,b)=>Math.max(0,...a.flat(3).map((v,i)=>{const w=b.flat(3)[i];return Object.is(v,w)?0:Math.abs(v-w)/Math.max(1e-9,Math.abs(w))}).map(v=>Number.isNaN(v)?Infinity:v));
const out={};const put=(k,v)=>{out[k]=Math.max(out[k]??0,v)};
for(let s=1;s<=6;s++)for(const hw of [3,15,60]){const r=rng(s),d=data(r,80),X=d.x.map(()=>Math.round((2*r()-1)*hw*10)/10);const y=X.map((v,i)=>Math.round((v/hw+d.z[i]+2*r()-1)*100)/100);
 for(const o of [0,2000,45000,2.46e6])for(const f of ['x+I(x^2)','x*z','(x+I(x^2))*z']){const D=o=>({...d,y,x:X.map(v=>v+o)});const nd=o=>({x:[-hw/2,hw].map(v=>v+o),z:[0,1]});
 const go=o=>{const c=N.coxph('Surv(time,status)~'+f,D(o)),t=N.tobit('y~'+f,D(o),{});const S=N.survfit(c,{newdata:nd(o)});const g=N.tobitSummary(t);
  let p,pn;try{p=N.predictCoxph?.(c,{type:'lp',seFit:true})}catch(e){pn=e.message}
  let em;try{em=N.emmeans(c,'z',{at:{x:[o,o+hw]}});em=[N.summaryEmm?N.summaryEmm(em).se:em.se??[]]}catch(e){em=[e.message.slice(0,60)]}
  const tp=N.survregPredict(t,{newX:nd(o).x.map((v,i)=>{const z=nd(o).z[i];return f==='x*z'?[v,z,v*z]:f==='x+I(x^2)'?[v,v*v]:[v,v*v,z,v*z,v*v*z]}),type:'lp',seFit:true});
  return {nan:[c.coefficients.filter(Number.isNaN).length],curves:[S.surv],se:[S.stdErr],pfit:p?[p.fit]:[],pse:p?[p.seFit]:[],resid:[N.coxphResiduals(c,{type:'dfbetas'}).map(v=>v.at(-1))],wald:[c.wald],tll:t.loglik,tw:[g.wald.statistic],tse:tp.seFit,tfit:tp.fit,tz:[t.z.at(-2)],em}};
 globalThis.base??={};const key=s+f+hw;if(o===0){base[key]=go(0);continue}const a=base[key],b=go(o);for(const k in a){try{put(o+' '+k+(k[0]==='t'?'':' '+f+' '+hw),k==='em'?0:rel([b[k]],[a[k]]))}catch{put(o+' '+k,-1)}}}}
for(const k in out)if(out[k]>1e-6)console.log(k,out[k].toExponential(1));console.log(Object.keys(N).filter(k=>/predict.*cox|cox.*predict|forest/i.test(k)));
