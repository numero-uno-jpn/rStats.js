import{N,O,G,U,T,f6,seed}from'./h.mjs';
seed(3);let a=0,b=0,l=0;const y=Array.from({length:36},(_,t)=>{l+=G()*.5;return l+2*Math.sin(t*Math.PI/2)+G()});
for(const c of[0,5000,20000,1e6])for(const L of[N,O]){const f=L.arima(y.map(v=>v+c),{order:[1,2,0],seasonal:{order:[0,1,0],period:4}});console.log('TS6',c,L===N?'new':'old',f6([f.loglik,f.sigma2]))}
const d=y.map(()=>+(U()<.5)),z=y.map((v,i)=>v+50+d[i]);for(const L of[N,O])console.log('TS12',f6(T(()=>L.autoArima(z,{xreg:[d,d.map(v=>1-v)]}).coef)));
const w=[0];for(let i=1;i<12;i++)w.push(w[i-1]+G());const st=Math.sqrt(w.slice(1).reduce((s,v,i)=>s+(v-w[i])**2,0)/11);for(const k of[990,1010])for(const L of[N,O])console.log('TS11',k,L===N?'new':'old',L.forecastArima(w.map(v=>v+k*st),{order:[0,1,0]}).sigma2);
