import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {rng,rd} from './lib.mjs';
const r=rng(9);const lu=(a,b)=>10**(a+(b-a)*r());
for(let e=16;e<44;e+=1){let w=[0];for(let i=0;i<300;i++){const m=lu(e,e+1),n=lu(0,Math.min(12,e/2-1)); if(e>=32&&n*n+1e6<1e-20*m) continue; const q=Math.exp((r()*6-3)*Math.sqrt(2/n)); const a=N.pf(q,m,n),b=N.pchisq(n/q,n,{lowerTail:false}); const d=Math.abs(a-b); if(d>w[0]) w=[d,q,m,n,a,b,O.pf(q,m,n)];} console.log('1e'+e,...w);}
