import{N,O,U,G,T,rd,ad,solve,f6,seed}from'./h.mjs';
// level sweep for arima / forecastArima
seed(3);
const lh=[2.4,2.4,2.4,2.2,2.1,1.5,2.3,2.3,2.5,2.0,1.9,1.7,2.2,1.8,3.2,3.2,2.7,2.2,2.2,1.9,1.9,1.8,2.7,3.0,2.3,2.0,2.0,2.9,2.9,2.7,2.7,2.3,2.6,2.4,1.8,1.7,1.5,1.4,2.1,3.3,3.5,3.5,3.1,2.6,2.1,3.4,3.0,2.9];
for(const L of[0,300,1000,2000,3000,4000,4500,5000,6000,10000,45000])for(const ord of[[0,2,2]]){const y=lh.map(v=>v+L);const a=T(()=>N.arima(y,{order:ord})),b=T(()=>O.arima(y,{order:ord})),r=T(()=>N.forecastArima(y,{order:ord})),q=T(()=>O.forecastArima(y,{order:ord}));
console.log(L,ord,'new arima',f6([a.loglik,a.sigma2,...(a.coef||[])]),'old',f6([b.loglik,b.sigma2]),'fcArima',f6([r.loglik,r.sigma2,...r.coef]),'old',f6([q.loglik,q.sigma2]))}
// monthly
const m=Array.from({length:60},(_,t)=>20*Math.sin(t*Math.PI/6)+t*.3+G()*4);
for(const L of[0,500,2000,5000,10000,20000,30000,45000,60000,1e5]){const y=m.map(v=>v+L);const o={order:[0,1,1],seasonal:{order:[0,1,1],period:12}};const a=T(()=>N.arima(y,o)),b=T(()=>O.arima(y,o)),r=T(()=>N.forecastArima(y,{...o,frequency:12})),q=T(()=>O.forecastArima(y,{...o,frequency:12}));
console.log(L,'new arima',f6([a.loglik,a.sigma2,...(a.coef||[a.err])]),'old',f6([b.loglik??b.err,b.sigma2]),'fcA',f6([r.loglik??r.err,r.sigma2,...r.coef||[]]),'old',f6([q.loglik??q.err,q.sigma2]));}
for(const [d,reg] of [[1,0],[1,1]]){// jump at 1e3/sqrt(nd) in forecastArima for small n, d=1
 for(let L of[600,900,950,990,1010,1100,1500]){seed(9);let l=0;const y=Array.from({length:12},()=>{l+=G();return l});const dd=y.slice(1).map((v,i)=>v-y[i]);const sz=Math.sqrt(dd.reduce((a,v)=>a+v*v,0)/dd.length);const z=y.map(v=>v-y[0]+L*sz);const r=N.forecastArima(z,{order:[0,1,0]});const o=O.forecastArima(z,{order:[0,1,0]});console.log(L,f6([r.sigma2,o.sigma2,sz*sz]))}}
