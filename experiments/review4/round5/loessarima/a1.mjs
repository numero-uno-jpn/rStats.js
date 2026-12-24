import * as A from '../lib/new.mjs';import * as O from '../lib/old.mjs';import * as M from '../lib/mid.mjs';import{mk}from'./u.mjs';
const t0=Date.now();let seed=+process.argv[2]||0;const S={};const ex=[];
while(Date.now()-t0<50000){seed++;const R=mk(seed);const s=R.pick([1,1,4,4,7,12]);const p=R.int(0,2),q=R.int(0,1),d=R.int(0,2),P=s>1?R.int(0,1):0,Q=s>1?R.int(0,1):0,D=s>1?R.int(0,s<12?2:1):0;const n=R.int(30,70)+(d+D*s);const phi=R.pick([.2,.6,.95,.99]);
let e=Array.from({length:n},()=>R.N()),x=[];e.forEach((v,i)=>x.push((x[i-1]??0)*phi+v));for(let k=0;k<d;k++){let a=0;x=x.map(v=>a+=v)}for(let k=0;k<D;k++)x.forEach((v,i)=>{if(i>=s)x[i]=v+x[i-s]});x=x.map(v=>v+R.pick([0,1])*0+R.pick([100]));const gap=R.u()<.3;const y=x.slice();if(gap){const a=R.int(1,n-12);for(let i=a;i<a+R.int(1,6);i++)y[i]=NaN}
const op={order:[p,d,q],...(s>1&&{seasonal:{order:[P,D,Q],period:s}})};const xr=R.u()<.2?[Array.from({length:n},()=>R.N())]:undefined;if(xr)op.xreg=xr;let f=[];try{f=[A,M,O].map(Z=>{try{return Z.arima(y,op)}catch(e){return{err:e.message}}})}catch{continue}
const key=`d+D${d+D}${gap?' gap':''}${xr?' x':''}`;const t=(S[key]??={n:0,errN:0,errO:0,sum:0,sw:0,difR:0,difS:0,wild:0});t.n++;if(f[0].err){t.errN++;if(!f[1].err)ex.push(['ERR',seed,f[0].err]);continue}if(f[2].err)t.errO++;
const r=f[0].residuals;const ss=r.reduce((a,v)=>a+(Number.isNaN(v)?0:v*v),0);const rel=ss/(f[0].nobs*f[0].sigma2);if(!(Math.abs(rel-1)<.015)){t.sum++;ex.push(['sum',seed,JSON.stringify(op.order),JSON.stringify(op.seasonal?.order),s,gap,rel,f[0].coef.map(v=>v.toFixed(3)).join()])}
if(!f[1].err){if(r.some((v,i)=>!(Math.abs(v-f[1].residuals[i])<1e-9*Math.sqrt(f[0].sigma2))&&!Number.isNaN(v)))t.difR++;if(!(Math.abs(f[0].sigma2/f[1].sigma2-1)<1e-12&&Math.abs(f[0].loglik-f[1].loglik)<1e-9))t.difS++}
if(r.some((v,i)=>Number.isNaN(v)!==Number.isNaN(y[i]))){ex.push(['nan',seed]);t.wild++}}
console.log(seed);console.table(S);ex.slice(0,30).forEach(e=>console.log(e.join(' ')));
