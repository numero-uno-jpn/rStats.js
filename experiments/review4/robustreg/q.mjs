import * as N from '../lib/new.mjs';import * as O from '../lib/old.mjs';import{rng,norm}from'./lib.mjs';
const c={};let eg;
for(let s=1;s<=3000;s++){const r=rng(s*6997);const n=10+Math.floor(r()*8);const x=Array.from({length:n},(_,i)=>.2+i*.6);const y=x.map(a=>2+5*Math.exp(-.6*a)+.3*norm(r));const st=[r()*8-2,r()*12-4,.05+r()*4];
const run=(L,u,v)=>{try{const f=L.nls('y~a+b*exp(-k*x)',{x:x.map(a=>a*v),y:y.map(a=>a*u)},{start:{a:st[0]*u,b:st[1]*u,k:st[2]/v}});return{S:f.deviance/u/u,k:'conv',f}}catch(e){return{k:e.message.slice(0,45)}}};
let best;try{best=N.nls('y~a+b*exp(-k*x)',{x,y},{start:{a:2,b:5,k:.6}}).deviance}catch{continue}
for(const[l,L]of[['new',N],['old',O]])for(const[u,v]of[[1,1],[1e-6,1],[1e-9,1e6],[1,1e6],[1e6,1]]){const q=run(L,u,v);const k=q.k==='conv'?(q.S>best*1.0001?'CONV-NOTMIN':'ok'):q.k;const key=l+' y*'+u+' x*'+v+' '+k;c[key]=(c[key]??0)+1;if(k==='CONV-NOTMIN'&&l==='new'&&u===1e-9&&!eg&&run(N,1,1).k!=='conv')eg={s,st,S:q.S,best,x,y,co:q.f.coefficients,w:q.f.warnings,unit1:run(N,1,1).k}}}
for(const k of Object.keys(c).sort())console.log(k,c[k]);console.log(JSON.stringify(eg));
