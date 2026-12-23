import{N,O,U,G,T,f6,seed}from'./h.mjs';
const y=[49.57,49.92,48.98,50.79,null,50.35,51.45,51.62,50.94,49.24,null,51.15,51.53,51.47,null,51.06,50.89,51.69,54.48,53.62,53.77];const n=21;
let bad=0,tot=0,ob=0;const ex={};
for(let s=1;s<=60;s++){seed(s);const noise=y.map(()=>+(1e-5*G()).toFixed(9));const step=y.map((_,t)=>+(t>=18));
for(const c of[0,2000])for(const m of[1,1e5]){const o={order:[1,0,0],seasonal:{order:[0,1,0],period:4},xreg:[y.map((_,t)=>(1990+t-c)**2),step,noise.map(v=>v*m)]};const f=T(()=>N.arima(y,o)),g=T(()=>O.arima(y,o));if(f.err){console.log(f.err);continue}const nan=f.varCoef.some((r,i)=>!(r[i]>0));const k=c+'/'+m;ex[k]??=[0,0];if(nan)ex[k][0]++;if(!g.err&&g.varCoef.some((r,i)=>!(r[i]>0)))ex[k][1]++;if(s<3)console.log(s,k,f6([f.coef,f.varCoef.map((r,i)=>Math.sqrt(r[i])),f.loglik,f.sigma2]),f.warnings)}}
console.log(ex)
