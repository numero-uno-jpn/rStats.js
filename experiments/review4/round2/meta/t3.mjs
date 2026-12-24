import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';import{u,z,seed,llt,rel}from'./util.mjs';
seed(7);const T0=Date.now();let n=0,cnt={};const ex={};
const note=(k,o)=>{cnt[k]=(cnt[k]||0)+1;(ex[k]??=[]).length<2&&ex[k].push(o)};
while(Date.now()-T0<40000){n++;const k=3+Math.floor(u()*8);const v=Array.from({length:k},()=>+(10**(1.3*z()*.8-1)).toPrecision(3));const y=v.map(a=>+(Math.sqrt(a)*z()+.5*z()).toFixed(3));const X=y.map(()=>[1]);
for(const reml of[true,false]){const o={method:reml?'REML':'ML'};
const base=N.rma(y,v,o),l0=llt(y,v,X,base.tau2,reml);
for(const s of[1e-6,1e-3,1e3,1e4,1e5,1e6,1e7])for(const[nm,L]of[['new',N],['old',O]]){const f=L.rma(y.map(a=>a*s),v.map(a=>a*s*s),o);const t=f.tau2/s/s;const d=l0-llt(y,v,X,t,reml);if(d>1e-4)note(nm+' '+s,{y,v,o,t,base:base.tau2,d})}
const g=N.metagen(y.map(a=>a*1e6),v.map(a=>Math.sqrt(a)*1e6),{methodTau:o.method});
const t=(g.tau2)/1e12;const d=l0-llt(y,v,X,t,reml);if(d>1e-4)note('metagen 1e6',{y,v,o,t,base:base.tau2,d})
}}
console.log(n,cnt);for(const k in ex)console.log(k,JSON.stringify(ex[k][0]));
