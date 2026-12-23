import{N,O,U,G,T,f6,seed}from'./h.mjs';seed(2);const lim=Date.now()+30000;let c=0,k={},first={};
while(Date.now()<lim){const kd=['temp','date','price','small','q1'][c%5];c++;const n=24+Math.floor(U()*20),br=5+Math.floor(U()*(n-10));let l=20;const y=Array.from({length:n},(_,t)=>{l+=G();return +(l+(t>=br?4:0)+(t==br?3:0)).toFixed(2)});y[br+1]=NaN;
 const z=Array.from({length:n},(_,t)=>kd=='temp'?+(20+5*G()).toFixed(1):kd=='date'?45000+7*t+Math.floor(3*U()):kd=='price'?+(1000+50*G()).toFixed(2):kd=='small'?+(1e-3*G()).toFixed(6):+(t%4==0));
 const X=[z,y.map((_,t)=>+(t>=br)),y.map((_,t)=>+(t==br))];const o={order:[0,1,0]};
 // equivalent parametrisation: "after" = step - pulse (not deficient after differencing: columns pulse & after differ?)
 const f=T(()=>N.arima(y,{...o,xreg:X})),g=T(()=>O.arima(y,{...o,xreg:X}));
 // truth: random walk; GLS via steps between observed values
 k[kd]??={n:0,new:0,old:0};k[kd].n++;const bad=q=>q.err||q.varCoef.some((r,i)=>!(r[i]>0))||q.coef.some(v=>Math.abs(v)>1e6);if(bad(f)){k[kd].new++;first[kd]??={y,X,co:f.err??f6([f.coef,f.loglik,f.varCoef.map((r,i)=>Math.sqrt(r[i]))]),w:f.warnings}}if(bad(g))k[kd].old++}
console.log(k);for(const q in first)console.log(q,JSON.stringify(first[q]))
