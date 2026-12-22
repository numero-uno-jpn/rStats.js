import {pathToFileURL} from "node:url"; const m=await import(pathToFileURL(process.argv[2]));
const med=(f,rep)=>{for(let i=0;i<rep;i++)f();const t=[];for(let k=0;k<11;k++){const a=performance.now();for(let i=0;i<rep;i++)f();t.push((performance.now()-a)/rep)}return t.sort((a,b)=>a-b)[5]*1000};
for(const n of [100,1000,100000]){let s=1;const u=()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/2**32;const x=Array.from({length:n},()=>10+6*u()),y=x.map(()=>11+6*u()),rep=Math.max(5,Math.round(2e5/n));
const z=x.map(v=>v/16),z2=y.map(v=>v/20);console.log(n,"µs Welch k≠0",med(()=>m.tTest(x,y),rep).toFixed(1),"Welch k=0 に近い",med(()=>m.tTest(z.map(v=>v+1),z2.map(v=>v+1)),rep).toFixed(1),"variance",med(()=>m.variance(x),rep).toFixed(1))}
