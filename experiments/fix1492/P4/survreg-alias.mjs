// exact aliases must be dropped at every origin, in every order
import {N,rng,data} from './h.mjs';
const c={};for(let s=0;s<60;s++){const r=rng(s+5),n=20+Math.floor(r()*200),d=data(r,n);const hw=[.5,3,60][s%3];const X=d.x.map(()=>Math.round((2*r()-1)*hw*100)/100);
 for(const o of [0,2000,45000,2.46e6])for(const u of [1,86400,1/365.25]){const x=X.map(v=>(v+o)*u);const D={...d,x,y:x.map((v,i)=>v*0.3+7*d.z[i]),w1:x.map(v=>(v/u-o)*1.7),v:x.map(v=>v+0.1),q:x.map((v,i)=>v/3-d.x2?.[i]??0)};
 for(const [f,k] of [['x+z+y',1],['x+w1',1],['x+v+z',1],['x*z+y',1],['x+I(x^2)+I((x+1)^2)',1],['x*z+I(x*(1-z))',1],['x+I(x^2)+w1+I(w1^2)',2],['x*g+I(x*(g=="b"))',1]]){
  const m=N.survreg('Surv(time,status)~'+f,D);const nn=m.coefficients.filter(Number.isNaN).length;const e=c[f+' '+o]??={ok:0,less:0,more:0};e[nn===k?'ok':nn<k?'less':'more']++}}}
for(const k in c)if(c[k].less||c[k].more)console.log(k,JSON.stringify(c[k]));console.log('done');
