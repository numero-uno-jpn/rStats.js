import{N,O,U,G,T,f6,seed}from'./h.mjs';
// how often is arima with regressors & missing worse than a nested / restarted fit?
const lim=Date.now()+50000;seed(77);const S={};
while(Date.now()<lim){const mi=[0,1,3][Math.floor(U()*3)],sea=U()<.5;const n=20+Math.floor(U()*30);let l=50;const y=Array.from({length:n},(_,t)=>{l=l*.0+50+.7*(l-50)+G();return +(l+.1*t).toFixed(2)});for(let k=0;k<mi;k++)y[1+Math.floor(U()*(n-2))]=NaN;
 const x=y.map(()=>+G().toFixed(3)),q=y.map((_,t)=>(t-Math.floor(n/2))**2);const o={order:[1,0,0],seasonal:{order:[0,sea?1:0,0],period:4}};
 const key='miss'+mi+(sea?' D1':' D0');S[key]??={n:0,newBad:0,oldBad:0,max:0};const s=S[key];s.n++;
 const f1=T(()=>N.arima(y,{...o,xreg:[x]})),f2=T(()=>N.arima(y,{...o,xreg:[q,x]})),g2=T(()=>O.arima(y,{...o,xreg:[q,x]}));if(f1.err||f2.err)continue;const d=f1.loglik-f2.loglik;if(d>.01||f2.varCoef.some((r,i)=>!(r[i]>0))){s.newBad++;if(d>s.max){s.max=d;s.ex=JSON.stringify({y,n,x,ll:[f1.loglik,f2.loglik],code:f2.code,se:f2.varCoef.map((r,i)=>r[i]),w:f2.warnings})}}if(!g2.err&&f1.loglik-g2.loglik>.01)s.oldBad++}
for(const k in S)console.log(k,JSON.stringify(S[k]).slice(0,900))
