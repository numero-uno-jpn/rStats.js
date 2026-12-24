import * as O from './or.mjs';
const L={old:await import('../lib/old.mjs'),mid:await import('../lib/mid.mjs'),new:await import('../lib/new.mjs')};
let cnt={old:0,mid:0,new:0},tot=0,hits=[];
for(let sd=0;sd<1500;sd++){const u=O.rng(sd+5),g=O.gauss(u),ri=(a,b)=>a+Math.floor(u()*(b-a+1));const n=ri(20,60);const lv=[[0,1],[.1,.3,.7],[1,2,3],[10,20.5,33.3],[0,.2,1.7]][ri(0,4)];const deg=ri(1,2),span=[.2,.3,.4,.5,.75][ri(0,4)];
 const X=Array.from({length:n},()=>[+(u()*10).toFixed(1),lv[ri(0,lv.length-1)]]);const y=X.map(r=>20+r[0]+3*r[1]+g());const fam=u()<.3?'symmetric':'gaussian';const w=u()<.5?X.map(()=>[0,1,2,1][ri(0,3)]):X.map(()=>1);
 const lo=Math.min(...y),hi=Math.max(...y),R=hi-lo;const N=X.slice(0,12).map(r=>[r[0],lv[ri(0,lv.length-1)]]);tot++;const res={};
 for(const k in L){try{const f=L[k].loess(X,y,{degree:deg,span,family:fam,weights:w});const p=L[k].predictLoess(f,N);const P=p.fit??p;const m=Math.max(...f.fitted.map(v=>Math.max(v-hi,lo-v,0)/R)),m2=Math.max(...P.map(v=>Math.max(v-hi,lo-v,0)/R));res[k]=[m,m2];if(m>5||m2>5)cnt[k]++}catch(e){res[k]=e.message}}
 if(res.new[0]>5||res.new[1]>5)hits.push([sd,n,deg,span,fam,lv.join('/'),JSON.stringify(res,(q,v)=>typeof v==='number'?+v.toPrecision(3):v)]);}
console.log(tot,cnt);for(const h of hits.slice(0,25))console.log(h.join(' '));
