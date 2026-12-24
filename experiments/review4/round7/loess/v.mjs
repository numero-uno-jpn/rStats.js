import {old,mid,nw,seed,u,z,gens} from "./lib.mjs";
seed(77);const t0=Date.now();const S={};const worst=[];
gens.hour=n=>Array.from({length:n},()=>[8,12,18,24][Math.floor(4*u())]);gens.likert=n=>Array.from({length:n},()=>1+Math.floor(7*u()));
while(Date.now()-t0<45000)for(const g of ["int10","int5","agerep","age","dose","logdose","pois","hour","likert"])for(const n of [20,40,100])for(const degree of [1,2]){const span=[.3,.5,.667,.75,1][Math.floor(5*u())],o={span,degree,statistics:"none"};
const x=gens[g](n),lo=Math.min(...x),hi=Math.max(...x);if(lo===hi)continue;const tr=v=>50+3*(v-lo)/(hi-lo),y=x.map(v=>tr(v)+z());
const nd=[...new Set(x)].flatMap(v=>[v,v+.3*(hi-lo)/10]).filter(v=>v<=hi);const F=[old,mid,nw].map(m=>{const f=m.loess(x,y,o);return[f,m.predictLoess(f,nd).fit]});
const d=Math.max(...nd.map((_,i)=>Math.abs(F[0][1][i]-F[2][1][i])));if(!(d>.02))continue;const s=S[g+" "+degree]??={c:0,se:[0,0,0],w:[0,0,0],worse:0};s.c++;const e=F.map(f=>Math.max(...nd.map((v,i)=>Math.abs(f[1][i]-tr(v)))));e.forEach((v,i)=>{s.se[i]+=v;s.w[i]=Math.max(s.w[i],v)});if(e[2]>e[0]+.3){s.worse++;worst.push([e[2]-e[0],g,n,span,degree,e.map(v=>v.toFixed(2)).join("/"),F[2][0].surface].join(" "))}}
for(const k in S)console.log(k,S[k].c,"mean max err",S[k].se.map(v=>(v/S[k].c).toFixed(2)).join(" / "),"worst",S[k].w.map(v=>v.toFixed(1)).join(" / "),"new worse by .3sd:",S[k].worse);console.log(worst.sort((a,b)=>parseFloat(b)-parseFloat(a)).slice(0,12));
let cnt=0;nw.setWarningHandler?.(w=>{cnt++;console.log("H",String(w?.message??w).slice(0,90))});console.log(Object.keys(nw).filter(k=>/warn/i.test(k)));
const jx=Array.from({length:30},(_,i)=>[0,1,2,5,10][i%5]+1e-5*i),jy=jx.map(v=>v+z());const fj=nw.loess(jx,jy);console.log(fj.surface,cnt);nw.predictLoess(fj,[3]);nw.loessSmooth(jx,jy);console.log(cnt);const an=nw.anovaLoess(fj,nw.loess(jx,jy,{span:.5}));console.log(cnt,an);
