import {N,O,rng,tr,rel,ll,bestTau} from './h.mjs';
const R=rng(11);let c={},ex={};const note=(k,s)=>{c[k]=(c[k]||0)+1;if(c[k]<=3)console.log(k,s)};
const t0=Date.now();let n=0;
while(Date.now()-t0<45000){n++;const k=R.i(2,R.u()<.1?60:9);const spread=[0.5,2,5][R.i(0,2)];const mods=R.u()<.35&&k>4;
 const v0=Array.from({length:k},()=>Math.exp(spread*R.n()-2));const tt=[0,.05,1][R.i(0,2)];const x=v0.map(()=>R.n());const y0=v0.map((z,i)=>R.n()*Math.sqrt(z+tt)+(mods?x[i]*.5:0)+.3);
 const u=[1e-6,1e-3,1,1,1e3,1e6][R.i(0,5)];const y=y0.map(z=>z*u),v=v0.map(z=>z*u*u);const X=x.map(z=>mods?[1,z]:[1]);
 for(const m of ['REML','ML']){const b=bestTau(y,v,X,m==='REML');
  const a=tr(()=>N.rma(y,v,{method:m,...(mods?{mods:x}:{})}));const o=tr(()=>O.rma(y,v,{method:m,...(mods?{mods:x}:{})}));
  if(typeof a==='string'){note('err '+a.slice(0,60),JSON.stringify({m,u,y,v,x:mods?x:0}).slice(0,600));}
  else{const d=b.l-ll(y,v,X,a.tau2,m==='REML');const dO=typeof o==='string'?NaN:b.l-ll(y,v,X,o.tau2,m==='REML');if(d>1e-4)note(`rma short u=${u} ${dO>1e-4?'old too':'OLD OK'}`,JSON.stringify({m,k,d,dO,tau:a.tau2/u/u,best:b.t/u/u,old:o.tau2/u/u}));}
  if(!mods){const g=tr(()=>N.metagen(y,v.map(Math.sqrt),{methodTau:m}));const go=tr(()=>O.metagen(y,v.map(Math.sqrt),{methodTau:m}));
   if(typeof g==='string'){note('metagen err '+g,'')}else{const d=b.l-ll(y,v,X,g.tau2,m==='REML');const dO=typeof go==='string'?NaN:b.l-ll(y,v,X,go.tau2,m==='REML');if(d>1e-6)note(`metagen short u=${u} ${dO>1e-6?'old too':'OLD OK'}`,JSON.stringify({m,k,d,dO,tau:g.tau2/u/u,best:b.t/u/u,yy:y0,v0}))}}
 }}
console.log(n,c);
