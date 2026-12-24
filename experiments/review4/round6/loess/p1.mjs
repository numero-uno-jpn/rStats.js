import {N,O,M,rng,nor,direct,dot,kinds as K} from "./u.mjs";
const kinds={...K,agesp:r=>r()<.6?40:20+Math.floor(r()*50),zero7n:r=>r()<.7?0:Math.floor(-Math.log(1-r())*20)};
const r=rng(8),T=Date.now(),ks=Object.keys(kinds);let c=0;const st={},ex=[];
while(Date.now()-T<40000){const k=ks[c++%ks.length];const n=[10,15,20,30,60][Math.floor(r()*5)];const x=Array.from({length:n},()=>+kinds[k](r).toFixed(2));if(new Set(x).size<4)continue;
 const degree=r()<.6?2:1;const lo=Math.min(...x),hi=Math.max(...x),R=hi-lo;const f=degree===2&&r()<.5?v=>10*((v-lo)/R)**2:v=>10*(v-lo)/R;const nm=f(lo+R/2)<4?'parab':'line';
 const y=x.map(f),g=Array.from({length:101},(_,i)=>lo+R*i/100);const E=[N,M,O].map(L=>{const a=L.loess(x,y,{degree});return[Math.max(...a.fitted.map((v,i)=>Math.abs(v-y[i]))),...(()=>{let m=0,at=0;L.predictLoess(a,g).fit.forEach((v,i)=>{const e=Math.abs(v-f(g[i]));if(e>m){m=e;at=g[i]}});return[m,at]})()]});
 const q=st[k+' '+nm+degree]??={fits:0,fitN:0,predN:0,predM:0,predO:0,newBad:0,mN:0,mM:0,mO:0};q.fits++;if(E[0][0]>1e-5)q.fitN++;if(E[0][1]>1e-5)q.predN++;if(E[1][1]>1e-5)q.predM++;if(E[2][1]>1e-5)q.predO++;q.mN=Math.max(q.mN,E[0][1]);q.mM=Math.max(q.mM,E[1][1]);q.mO=Math.max(q.mO,E[2][1]);
 if(E[0][1]>.2&&E[2][1]<1e-6){q.newBad++;ex.push({k,nm,degree,n,E:E.map(e=>e.map(v=>+v.toPrecision(4))),x:x.sort((a,b)=>a-b).join()})}}
console.table(Object.fromEntries(Object.entries(st).filter(([a,q])=>q.predN||q.predO).map(([a,q])=>[a,Object.fromEntries(Object.entries(q).map(([i,v])=>[i,+v.toPrecision(2)]))])));ex.sort((a,b)=>a.n-b.n);const seen={};for(const e of ex)if((seen[e.k+e.nm+e.degree]=(seen[e.k+e.nm+e.degree]??0)+1)<2)console.log(JSON.stringify(e));
