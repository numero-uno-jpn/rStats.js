import {N,O,rng,tr,rel,ll,bestTau} from './h.mjs';
// rmaMv "~1|id" == rma. compare to the true maximum
const R=rng(21);let c={};const note=(k,s)=>{c[k]=(c[k]||0)+1;if(c[k]<=3)console.log(k,s)};
let t0=Date.now(),n=0;
while(Date.now()-t0<25000){n++;const k=R.i(3,10);const se=Array.from({length:k},()=>Math.max(.03,Math.round(100*Math.exp(R.n()*.9-1.6))/100));const tt=[0,.01,.1][R.i(0,2)];const y=se.map(s=>Math.round(100*(.3+R.n()*Math.sqrt(s*s+tt)))/100);const v=se.map(s=>s*s);const X=y.map(()=>[1]);const id=y.map((_,i)=>'s'+i);
 for(const m of ['REML','ML']){const b=bestTau(y,v,X,m==='REML');const g=tr(()=>N.rmaMv(y,v,{random:'~ 1 | id',data:{id},method:m}));if(typeof g==='string'){note(g,JSON.stringify({y,v}));continue}
  const go=N.rma(y,v,{method:m}).tau2;const d=b.l-ll(y,v,X,g.sigma2[0],m==='REML');if(d>1e-4)note('rmaMv short',JSON.stringify({m,y,se,d,sig:g.sigma2[0],best:b.t,rma:go,old:O.rmaMv(y,v,{random:'~ 1 | id',data:{id},method:m}).sigma2[0],b:g.beta}));}}
console.log(n,c);
