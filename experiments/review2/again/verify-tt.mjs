import * as m from "../stage1/lib/rstats.mjs";
const y=Array.from({length:40},(_,i)=>10+i*.5+3*Math.sin(i*Math.PI/2)+((i*7919)%13)/10);
console.log("last",y.slice(-4));console.log("T1 arima0",m.forecast(m.arima0(y,{order:[1,1,0]}),{h:3}).mean,"arima",m.forecast(m.arima(y,{order:[1,1,0]}),{h:3}).mean);
const X=Array.from({length:12},(_,i)=>[i+1,(i*37)%11]),yy=X.map((r,i)=>2+r[0]+.5*r[1]+((i*7919)%13)/10);
for(const s of [0,2000,45000,1e6,1e7,1e8])console.log("T3 shift",s,m.cvLm(X.map(r=>[r[0]+s,r[1]]),yy).CV);
