// clmConfint, ms per call: base and now (median of 7)
const B=await import(process.env.BASE),N=await import(process.env.NEW);[B,N].forEach(m=>m.setWarningHandler(()=>{}));
let s=5;const u=()=>(s=(s*48271)%2147483647)/2147483647;
for(const n of [40,300,2000])for(const link of ["logit","probit","cauchit"])for(const o of [{},{nominal:"~ h"},{scale:"~ g"}]){const x=Array.from({length:n},()=>2*u()-1),g=x.map((_,i)=>i%2),h=x.map(()=>+(u()<.5)),y=x.map((v,i)=>`L${[-1,.5,1.8].filter(c=>.5*v+.4*g[i]+Math.exp(.3*g[i])*Math.log(1/u()-1)>c).length}`);
 const out=[],val=[];for(const m of [B,N]){const f=m.clm("y ~ x + g",{x,g,h,y},{link,...o});const T=[];let c;for(let k=0;k<7;k++){const t=performance.now();c=m.clmConfint(f);T.push(performance.now()-t)}T.sort((a,b)=>a-b);out.push(T[3].toFixed(1));val.push(c.values.flat())}
 console.log(n,link,JSON.stringify(o),out.join(" -> "),"max diff",Math.max(...val[0].map((v,i)=>Object.is(v,val[1][i])?0:Math.abs(v-val[1][i]))).toExponential(1))}
