import * as O from './or.mjs';import{writeFileSync}from'fs';
const lib=await import('../lib/new.mjs');
const sd=501;{const u=O.rng(sd*101+3),g=O.gauss(u);const m=[1,4,4,12][sd%4],n=m===12?72:44;const d=u()<.5?1:(u()<.3?2:0),D=m>1&&u()<.6?1:0;const dl=O.deltaOf(d,D,m),nd=dl.length;const y=[];let w=0,e0=0;for(let t=0;t<n;t++){const e=g();w=.5*w+e-.4*e0+.15;e0=e;if(t<nd)y.push(3*g());else{let v=w;for(let k=0;k<nd;k++)v+=dl[k]*y[t-k-1];y.push(v)}}
 if(u()<.4)for(const t of[0,9,20,n-3])if(u()<.6)y[t]=NaN;
 const X=[Array.from({length:n+6},(_,t)=>t*30+Math.floor(3*u()))];
 console.log(d,D,n,y.map((v,i)=>v!==v?i:-1).filter(v=>v>=0));const tr={};const Ls=[[0,0],[800,2000],[7000,45000]];
 for(const[L,o]of Ls){const f=lib.autoArima(y.map(v=>v+L),{frequency:m,xreg:X.map(c=>c.slice(0,n).map(v=>v+o))});console.log(L,'aicc',f.aicc);f.trace.forEach((t,i)=>{const k=t.order.join('')+'/'+t.seasonal.join('')+t.constant;(tr[k]??={})[L]=i+':'+t.ic?.toFixed(3)})}
 for(const k in tr)console.log(k,JSON.stringify(tr[k]));
 const S=O.setup(y,2,0,4,0);
 for(const M of [[2,2,1,2],[2,2,0,0],[2,2,1,1]])for(const[L,o]of Ls){try{const x=X[0].slice(0,n);const f=lib.arima(y.map(v=>v+L),{order:[M[0],2,M[1]],seasonal:{order:[M[2],0,M[3]],period:4},xreg:[x.map(v=>v+o)]});const b=f.coef.at(-1);const{phi,theta}=O.expand(f.coef,[...M,4]);const r=O.evalAt(S,phi,theta,y.map((v,t)=>v-b*x[t]));console.log(M.join(),L,f.coef.map(v=>v.toFixed(4)).join(' '),'ll',f.loglik.toFixed(4),'oracle',r.ll.toFixed(4),'code',f.code,f.nobs,r.nu,lib.minRootModulus(theta),lib.minRootModulus(phi.map(v=>-v)))}catch(e){console.log(M.join(),L,e.message)}}}
