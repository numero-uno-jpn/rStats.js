import {load,rng,norm} from "./common.mjs";
const M={};for(const f of ["mid","new"])M[f]=await load(f);const m=M.new;const u=rng(31),z=norm(u);const c={},ex={};const add=(k,v)=>{c[k]=(c[k]??0)+1;(ex[k]??=[]).length<3&&ex[k].push(v)};
for(let r=0;r<2500;r++){const s=[2,4,12][Math.floor(u()*3)],d=Math.floor(u()*3),D=u()<.7?0:1,p=Math.floor(u()*3),q=Math.floor(u()*2),P=u()<.15?1:0,n=20+Math.floor(u()*30)+d+D*s+P*s;
const y=Array.from({length:n},(_,t)=>10+z()+.1*t);const k=1+Math.floor(u()*2);const X=[];for(let j=0;j<k;j++){const w=Math.floor(u()*6),at=Math.floor(u()*n);X.push(y.map((_,t)=>w===0?+(t===at):w===1?+(t>=at):w===2?t+45000:w===3?z():w===4?Math.max(0,t-at):(t%s===1?1:0)))}
const g=Math.floor(u()*4);if(g===1)for(let i=0;i<n;i++)if(u()<.2)y[i]=NaN;if(g===2){const a=Math.floor(u()*n);for(let i=a;i<Math.min(n,a+8);i++)y[i]=NaN}if(g===3)for(let i=0;i<5;i++)y[i]=NaN;
const o={order:[p,d,q],seasonal:{order:[P,D,0],period:s},method:"CSS",xreg:X};if(u()<.2)o.nCond=Math.floor(u()*12);const im=d+D===0;const na=p+q+P,nr=k+(im?1:0);
const ar=[.37,.21].slice(0,p),fx=reg=>[...ar,...Array(q).fill(.3),...Array(P).fill(.4),...reg];
let det=null,ratio;try{const e=reg=>m.arima(y,{...o,fixed:fx(reg),transformPars:false}).residuals;const e0=e(Array(nr).fill(0));const nc=Math.max(o.nCond??0,d+D*s+p+P*s);const rows=e0.flatMap((v,t)=>t>=nc&&!Number.isNaN(v)?[t]:[]);
const cols=Array.from({length:nr},(_,j)=>{const e1=e(Array.from({length:nr},(_,i)=>+(i===j)));const b=(im&&j===0)?1:Math.max(...X[j-(im?1:0)].map(Math.abs));return rows.map(t=>(e1[t]-e0[t])/b)});
const Q=[];ratio=1;for(let c of cols){const n0=Math.hypot(...c);for(let pass=0;pass<2;pass++)for(const q of Q){const dd=c.reduce((a,v,i)=>a+v*q[i],0);c=c.map((v,i)=>v-dd*q[i])}const nn=Math.hypot(...c);ratio=Math.min(ratio,n0>1e-9?nn/n0:0);if(nn>0)Q.push(c.map(v=>v/nn))}det=ratio>1e-6}catch(e){add("setup:"+e.message.slice(0,60),r);continue}
if([564,772,873].includes(r)){const f=m.arima(y,o);console.log(r,JSON.stringify(y.map(v=>Number.isNaN(v)?null:+v.toFixed(2))),JSON.stringify(X.map(x=>x[0]===45000?"date":x.join(""))),JSON.stringify([f.coef,f.varCoef.map((v,i)=>v[i]),f.nobs,f.sigma2,f.warnings]))}
let res;try{const f=m.arima(y,o);res="fit"}catch(e){res=/collinear in the/.test(e.message)?"cssErr":/collinear/.test(e.message)?"collErr":e.message.slice(0,60)}
let midr;try{const f=M.mid.arima(y,o);midr=f.varCoef.map((v,i)=>v[i])}catch(e){midr=e.message.slice(0,50)}
add(`det=${det} -> ${res}`,[r,JSON.stringify([p,d,q,P,D,0,s]),"g"+g,"n"+n,"nCond",o.nCond,ratio,X.map(x=>x.filter(v=>v!==0).length),midr])}
