import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {R,Z,A,pick,T,near} from './lib.mjs';
for(const n of [30,34,36,40,60,200,1000]){const q={groups:3,n,betweenVar:1e-6,withinVar:null,power:.9};const w=N.powerAnovaTest(q).withinVar;const w1=N.powerAnovaTest({...q,betweenVar:1}).withinVar;console.log(n,w/1e-6,w1,N.powerAnovaTest({...q,withinVar:w,power:undefined}).power)}
for(const n of [500,700,1000,5000]){const q={n,delta:1e-5,sd:null,power:.9};const w=N.powerTTest(q).sd;console.log(n,w/1e-5,N.powerTTest({...q,delta:1}).sd,N.powerTTest({...q,sd:w,power:undefined}).power)}
// at what betweenVar does it start
for(const b of [1e-3,1e-4,3e-5,1e-5,5e-6,1e-6]){const q={groups:3,n:100,betweenVar:b,withinVar:null,power:.9};console.log(b,N.powerAnovaTest(q).withinVar/b)}
// epi family: MC-free normal power check
const ph=x=>N.pnorm(x),zq=p=>N.qnorm(p);
let bad={},cnt={};const B=(k,o)=>{(bad[k]??=[]).push(o)};
for(let k=0;k<4000;k++){const f=pick(['epiSsequb','epiSsequc','epiSsninfb','epiSsninfc','epiSssupb','epiSssupc']);const bin=f.endsWith('b');
 const t=bin?+(0.05+.9*R()).toFixed(2):Math.round(10+20*R()),c=bin?+(0.05+.9*R()).toFixed(2):Math.round(10+20*R()),d=bin?+(R()*.3).toFixed(2):Math.round(R()*8),sg=10;if(!(d>0))continue;
 const o={r:pick([1,1.4,2,.5,1.1,3]),power:.8,sidedTest:pick([1,2]),nfractional:R()<.3,alpha:.05};
 const call=(L,oo)=>T(()=>bin?L[f](t,c,d,oo):L[f](t,c,sg,d,oo));
 const r=call(N,o),q=call(O,o);const D=t-c;const dir=f.includes('ninf')?D+d:f.includes('sup')?D-d:d-Math.abs(D);
 if(r.err){if(dir>1e-9)B('err '+r.err,[f,t,c,d,o]);continue} if(dir<-1e-9){B('noerr',[f,t,c,d,o,r]);continue}
 if(Math.abs(dir)<1e-9){if(r.nTotal!==Infinity)B('margin',[f,t,c,d,o,r]);continue}
 if(!q.err&&(q.nTreat!==r.nTreat||q.nControl!==r.nControl))B('changed '+f,[t,c,d,o,q.nTreat,q.nControl,r.nTreat,r.nControl]);
 const p=call(N,{...o,power:undefined,n:r.nTotal});if(p.err){B('back '+p.err,[f,t,c,d,o]);continue}
 if(p.power<.795||(o.nfractional&&Math.abs(p.power-.8)>1e-6))B('power '+f+o.nfractional,[t,c,d,o,r.nTreat,r.nControl,p.power,p.nTreat,p.nControl]);
}
for(const k in bad)console.log(k,bad[k].length,JSON.stringify(bad[k].slice(0,2)));
