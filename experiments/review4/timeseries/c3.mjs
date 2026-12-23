import{N,O,U,G,T,f6,seed}from'./h.mjs';
seed(11);const lim=Date.now()+45000;let c=0,h={},worst={};
while(Date.now()<lim){const kind=c%3;c++;const n=24+Math.floor(U()*30);let e=0,l=50;const y=Array.from({length:n},()=>{const u=G();l+=u-.6*e;e=u;return +(l).toFixed(2)});
 const x=Array.from({length:n},(_,t)=>kind==0?45000+30*t+Math.floor(U()*7):kind==1?20000+Math.round(G()*300):1013+Math.round(G()*8));const m=kind==0?45000:kind==1?20000:1013;
 const o={order:[0,1,1],seasonal:[0,1,1],frequency:4};const a=T(()=>N.forecastArima(y,{...o,xreg:[x]})),b=T(()=>N.forecastArima(y,{...o,xreg:[x.map(v=>v-m)]})),q=T(()=>O.forecastArima(y,{...o,xreg:[x]}));if(a.err||b.err)continue;
 h[kind]??=[0,0,0,0];h[kind][0]++;const r=a.sigma2/b.sigma2;if(Math.abs(r-1)>.05)h[kind][1]++;if(Math.abs(r-1)>.2)h[kind][2]++;if(Math.abs(q.sigma2/b.sigma2-1)>.05)h[kind][3]++;if(!(worst[kind]?.r>r))worst[kind]={r,n,s:f6([a.sigma2,b.sigma2,q.sigma2,a.sigma2Mle,b.sigma2Mle]),co:f6([a.coef,b.coef]),y,x}}
console.log(h);for(const k in worst)console.log(k,JSON.stringify(worst[k]))
