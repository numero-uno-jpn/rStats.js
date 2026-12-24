import * as O from './or.mjs';
const L={old:await import('../lib/old.mjs'),mid:await import('../lib/mid.mjs'),new:await import('../lib/new.mjs')};
// reference: weighted LS with the documented tricube neighbourhood; min-norm not needed: only where e(x0) is in the row space
function lsval(X,w,y,x0,deg){const p=x0.length;const sc=x0.map((_,j)=>Math.max(...X.map((r,i)=>w[i]>0?Math.abs(r[j]-x0[j]):0))||1);const B=r=>{const u=r.map((v,j)=>(v-x0[j])/sc[j]);const z=[1];if(deg>=1)z.push(...u);if(deg>=2)for(let j=0;j<p;j++)for(let k=j;k<p;k++)z.push(u[j]*u[k]);return z};
 const idx=w.flatMap((v,i)=>v>0?[i]:[]);const R=idx.map(i=>B(X[i]).map(v=>v*Math.sqrt(w[i])));const k=R[0].length;
 // orthonormal basis of row space by MGS on rows with pivoting
 const Q=[];const S=R.map(r=>r.slice());for(let it=0;it<k;it++){let b=0,bi=-1;S.forEach((r,i)=>{const n=O.dot(r,r);if(n>b){b=n;bi=i}});if(b<1e-16)break;const q=S[bi].map(v=>v/Math.sqrt(b));for(let rep=0;rep<2;rep++)for(const o of Q){const f=O.dot(o,q);for(let j=0;j<k;j++)q[j]-=f*o[j]}const n=Math.sqrt(O.dot(q,q));for(let j=0;j<k;j++)q[j]/=n;Q.push(q);for(const r of S){const f=O.dot(r,q);for(let j=0;j<k;j++)r[j]-=f*q[j]}}
 const e=B(x0);const c=Q.map(q=>O.dot(q,e));const rem=Math.sqrt(Math.max(0,O.dot(e,e)-O.dot(c,c)));
 // reduced regression in coordinates Q
 const A=R.map(r=>Q.map(q=>O.dot(q,r)));const M=Q.map((_,a)=>Q.map((_,b)=>A.reduce((s,r)=>s+r[a]*r[b],0)));const t=Q.map((_,a)=>A.reduce((s,r,i)=>s+r[a]*y[idx[i]]*Math.sqrt(w[idx[i]]),0));let Lc;try{Lc=O.chol(M)}catch{return{rem:1}}const u=O.fsol(Lc,t),b=Array(u.length);for(let i=u.length-1;i>=0;i--){let s=u[i];for(let j=i+1;j<u.length;j++)s-=Lc[j][i]*b[j];b[i]=s/Lc[i][i]}return{v:O.dot(b,c),rem,cond:Math.min(...Q.map((_,i)=>Lc[i][i]))/Math.max(...Q.map((_,i)=>Lc[i][i])),rank:Q.length,k}}
const tsd=v=>{const s=[...v].sort((a,b)=>a-b),t=Math.ceil(.1*s.length),k=s.slice(t,s.length-t),m=k.reduce((a,b)=>a+b)/k.length;return Math.sqrt(k.reduce((a,b)=>a+(b-m)**2,0)/(k.length-1))||1};
let st={},ex=[];
for(let sd=0;sd<500;sd++){const u=O.rng(sd+900),g=O.gauss(u),ri=(a,b)=>a+Math.floor(u()*(b-a+1));const n=ri(12,45),p=ri(1,2),kind=ri(0,4);const X=[];for(let i=0;i<n;i++){const a=kind===4?u()*10:ri(0,kind+1);X.push(p===1?[a]:[a,[u()*5,ri(0,1),2*a,ri(0,2),a*a][sd%5]])}
 const y=X.map(r=>r[0]*1.5+(r[1]??0)+g()),deg=ri(0,2),span=[.5,.75,1,1.5][ri(0,3)],wt=u()<.5?X.map(()=>[0,1,1,2,.5][ri(0,4)]):X.map(()=>1);if(!wt.some(v=>v>0))continue;
 const o={degree:deg,span,surface:'direct',weights:wt,family:u()<.4?'symmetric':'gaussian'};const fr=(l,Y,XX=X,oo=o)=>{try{return l.loess(XX,Y,oo).fitted}catch(e){return e.message}};
 const sh=2000,F={};for(const k in L){const a=fr(L[k],y),b=fr(L[k],y.map(v=>v+sh));const xs=X.map(r=>r.map((v,j)=>v*1000+45000));const c=fr(L[k],y,xs);const io={...o,surface:'interpolate'},ia=p===1?fr(L[k],y,X,io):0,ib=p===1?fr(L[k],y.map(v=>v+sh),X,io):0;
  const s=st[k]??={n:0,shift:0,xsc:0,ref:0,refn:0,ish:0};if(typeof a==='string'||typeof b==='string'){s.err=(s.err??0)+1;continue}s.n++;const df=(a,b,h)=>Math.max(...a.map((v,i)=>Number.isNaN(v)&&Number.isNaN(b[i])?0:Number.isNaN(v-b[i])?1e9:Math.abs(b[i]-v-h)));
  if(df(a,b,sh)>1e-6){s.shift++;if(k==='new')ex.push(['shift',sd,p,kind,deg,span,o.family,df(a,b,sh)])}if(typeof c==='string'||df(a,c,0)>1e-6){s.xsc++;if(k==='new')ex.push(['xscale',sd,p,sd%5,kind,deg,span,o.family,typeof c==='string'?c:df(a,c,0)])}
  if(ia&&df(ia,ib,sh)>1e-6){s.ish++;if(k==='new')ex.push(['ishift',sd,kind,deg,span,o.family,df(ia,ib,sh)])}
  if(o.family==='gaussian'){const scl=X[0].map((_,j)=>p>1?tsd(X.map(r=>r[j])):1);for(let i=0;i<n;i++){const d=X.map(r=>Math.hypot(...r.map((v,j)=>(v-X[i][j])/scl[j])));const q=Math.floor(n*span+1e-5);const h=span<=1?[...d].sort((a,b)=>a-b)[Math.min(n,q)-1]:Math.max(...d)*span**(1/p);const w=d.map((v,m)=>wt[m]*(h>0?(v/h<1-1e-12?(1-(v/h)**3)**3:0):+(v===0)));if(!w.some(v=>v>0))continue;const r=lsval(X,w,y,X[i],deg);if(r.rem<1e-7&&r.cond>1e-3){s.refn++;if(!(Math.abs(r.v-a[i])<1e-5)){s.ref++;if(k==='new')ex.push(['ref',sd,i,p,sd%5,kind,deg,span,a[i],r.v,r.rank,r.k,r.rem])}}}}}
}
console.log(st);console.log(ex.length);for(const e of ex.slice(0,40))console.log(e.join(' '));
