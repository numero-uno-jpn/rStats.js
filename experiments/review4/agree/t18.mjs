import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {R,Z,A,pick,T,near,mean,shuffle,cov,sd} from './lib.mjs';
let bad={};const B=(k,o)=>{(bad[k]??=[]).push(o)};let c={},t0=Date.now();
while(Date.now()-t0<35000){const d=pick(['logistic','cauchy','gamma','weibull','normal','lognormal','exponential','poisson','geometric','t','beta']);const n=pick([5,15,60]),m=pick([5,15,60]);const kind=pick(['gam','near','int','heavy','tied']);
 const gen=(sh)=>kind==='gam'?Math.exp(.5*Z()+sh):kind==='near'?1000+sh+.5*Z():kind==='int'?Math.floor(Math.exp(1+sh+.6*Z())):kind==='heavy'?Math.exp(1.8*Z()+sh):Math.max(.1,+(2+sh+Z()).toFixed(0));
 const a=A(n,()=>gen(0)),b=A(m,()=>gen(.8));const f=(a,b,o={},L=N)=>T(()=>{const s=L.smoothRoc(L.roc({controls:a,cases:b},{direction:'<'}),{method:'fitdistr',density:d,...o});return {s,auc:N.auc(s).auc}});
 const r=f(a,b);if(r.err){B('E '+d+' '+r.err.slice(0,70),[kind,a,b]);continue}c[d]=(c[d]??0)+1;if(Number.isNaN(r.auc)){B('nan '+d,[kind,a,b]);continue}
 if(!['poisson','geometric'].includes(d)){for(const u of [1e-6,1e6]){const q=f(a.map(v=>v*u),b.map(v=>v*u));if(q.err||Math.abs(q.auc-r.auc)>1e-6)B('unit '+d,[kind,u,r.auc,q.err??q.auc,a,b])}
  if(['logistic','cauchy','normal'].includes(d)){const q=f(a.map(v=>v+45000),b.map(v=>v+45000));if(q.err||Math.abs(q.auc-r.auc)>1e-6)B('origin '+d,[kind,r.auc,q.err??q.auc,a,b])}
  const q=f(shuffle(a),shuffle(b));if(q.err||Math.abs(q.auc-r.auc)>1e-6)B('order '+d,[r.auc,q.err??q.auc]);}
 else {const q=f(a,b,{n:50});if(q.err||Math.abs(q.auc-r.auc)>1e-12)B('n '+d,[r.auc,q.err??q.auc])}
 if(d==='weibull'){// brute profile in log domain
  const fit=x=>{const l=x.map(Math.log),ml=mean(l),z=l.map(v=>v-ml);let lo=1e-6,hi=1;const g=k=>{const top=Math.max(...z);let s=0,t=0;z.forEach(v=>{const w=Math.exp(k*(v-top));s+=w;t+=w*v});return t/s-1/k};while(g(hi)<0)hi*=2;for(let i=0;i<200;i++){const h=(lo+hi)/2;g(h)<0?lo=h:hi=h}const top=Math.max(...z);return [lo,Math.exp(ml+top+Math.log(mean(z.map(v=>Math.exp(lo*(v-top)))))/lo)]};
  const [k1,s1]=fit(a),[k2,s2]=fit(b);const all=[...a,...b],lo=Math.min(...all),hi=Math.max(...all),M=512;const x=A(M,i=>lo+i*(hi-lo)/(M-1));const p=x.map(v=>N.dweibull(v,k1,{scale:s1})),q=x.map(v=>N.dweibull(v,k2,{scale:s2}));const P=p.reduce((a,b)=>a+b),Q=q.reduce((a,b)=>a+b);let auc=0,cp=0;x.forEach((_,i)=>{auc+=q[i]/Q*(cp+p[i]/P/2);cp+=p[i]/P});if(Math.abs(auc-r.auc)>2e-3)B('weib',[kind,auc,r.auc,a,b])}
}
console.log(c);for(const k in bad)console.log(k,bad[k].length,JSON.stringify(bad[k].slice(0,2)).slice(0,420));
