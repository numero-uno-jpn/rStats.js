import {N,O,M,rng,nor,kinds as K} from "./u.mjs";
const kinds={...K,agesp:r=>r()<.6?40:20+Math.floor(r()*50),zero7n:r=>r()<.7?0:Math.floor(-Math.log(1-r())*20),spike5:r=>r()<.5?5:r()*10};delete kinds.logspace;delete kinds.lnorm2;
const r=rng(3),T=Date.now(),ks=Object.keys(kinds),st={},ex=[];let c=0;
while(Date.now()-T<52000){const k=ks[c++%ks.length];const n=[15,20,30,50][Math.floor(r()*4)];const x=Array.from({length:n},()=>+kinds[k](r).toFixed(3));if(new Set(x).size<3)continue;
 const lo=Math.min(...x),hi=Math.max(...x);const y=x.map(v=>+(10+5*Math.sin(3*(v-lo)/(hi-lo))+nor(r)).toFixed(2));const g=Array.from({length:801},(_,i)=>lo+(hi-lo)*i/800);
 const J=[N,M,O].map(L=>{const p=L.predictLoess(L.loess(x,y),g).fit;let j=0,at=0;for(let i=1;i<p.length;i++){const d=Math.abs(p[i]-p[i-1]);if(d>j){j=d;at=i}}return[j,g[at],p[at-1],p[at]]});
 const q=st[k]??={fits:0,j1N:0,j1M:0,j1O:0,maxN:0,maxM:0,maxO:0};q.fits++;['N','M','O'].forEach((L,i)=>{if(J[i][0]>1)q['j1'+L]++;q['max'+L]=Math.max(q['max'+L],J[i][0])});if(J[0][0]>1&&J[2][0]<.3)ex.push({k,n,J:J[0].map(v=>+v.toFixed(3)),x:x.slice().sort((a,b)=>a-b).join()})}
console.table(st);const by={};for(const e of ex)(by[e.k]??=[]).push(e);for(const k in by)console.log(by[k].length,JSON.stringify(by[k].sort((a,b)=>a.n-b.n)[0]));
