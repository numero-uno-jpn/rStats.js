import * as O from './or.mjs';
const lib=await import('../lib/new.mjs');const T=Date.now();
const mods=[[0,1,1,0,1,1,4],[0,2,1,0,0,0,1],[0,2,2,0,0,0,1],[1,1,1,0,1,1,4],[0,2,1,0,1,1,4],[2,1,0,0,1,0,4],[0,1,1,0,1,1,12],[1,2,1,0,1,0,4],[0,1,2,0,2,1,4]];
const res=[];
for(let s=1;Date.now()-T<50000;s++){const m=mods[s%mods.length];const u=O.rng(s*31+7),g=O.gauss(u);const[p,d,q,P,D,Q,S]=m;const dl=O.deltaOf(d,D,S),nd=dl.length,n=nd+(S===12?48:36);
 const th=-0.3-0.6*u(),TH=-0.3-0.6*u();const e=Array.from({length:n+30},g);const y=[];for(let t=0;t<n;t++){if(t<nd){y.push(g()*2);continue}let v=e[t+30]+(q?th*e[t+29]:0)+(Q?TH*e[t+30-S]+(q?th*TH*e[t+29-S]:0):0);for(let k=0;k<nd;k++)v+=dl[k]*y[t-k-1];y.push(v)}
 const fit=L=>{const f=lib.arima(y.map(v=>v+L),{order:[p,d,q],seasonal:{order:[P,D,Q],period:S}});const r=lib.predictArima(f,8);return{f,r,L}};
 let ref;try{ref=fit(1e6)}catch(e){console.log(s,m,'ref',e.message);continue}
 const rs=ref.f.varCoef.map((r,i)=>Math.sqrt(r[i]));let w={x:0};
 for(const L of[0,100,300,1000,3000,8000,20000,60000]){let a;try{a=fit(L)}catch(e){console.log(s,m.join(),L,'ERR',e.message);continue}
  const dc=Math.max(...a.f.coef.map((v,i)=>Math.abs(v-ref.f.coef[i])/rs[i])),dse=Math.max(...a.f.varCoef.map((r,i)=>Math.abs(Math.log(Math.sqrt(r[i])/rs[i])))),df=Math.max(...a.r.pred.map((v,i)=>Math.abs(v-L-ref.r.pred[i]+1e6)/ref.r.se[i])),dfs=Math.max(...a.r.se.map((v,i)=>Math.abs(v/ref.r.se[i]-1))),ds=Math.abs(a.f.sigma2/ref.f.sigma2-1);
  const x=Math.max(dc,dse,df,dfs,ds);if(!(x<=w.x))w={x,L,dc,dse,df,dfs,ds,ll:a.f.loglik-ref.f.loglik}}
 res.push({s,m:m.join(),...w})}
res.sort((a,b)=>b.x-a.x);console.log(res.length);for(const r of res.slice(0,22))console.log(r.s,r.m,'L',r.L,'dcoef',r.dc?.toFixed(3),'dlogSE',r.dse?.toFixed(3),'dfc',r.df?.toFixed(3),'dfse',r.dfs?.toFixed(3),'ds2',r.ds?.toFixed(4),'dll',r.ll?.toFixed(4));
