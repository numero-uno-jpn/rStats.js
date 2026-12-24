// The review's data sets (experiments/review4/round3/robustord): prof2.mjs and hang.mjs/clm1.mjs, without its bundles
export const rng=(seed)=>{let s=seed*7919%2147483647||1;const u=()=>(s=(s*48271)%2147483647)/2147483647;for(let i=0;i<5;i++)u();const z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307179586*u());return{u,z,int:(a,b)=>a+Math.floor(u()*(b-a+1)),pick:a=>a[Math.floor(u()*a.length)]}};
export const genProf2=(s)=>{const r=rng(s),n=r.int(40,150);
const x=Array.from({length:n},()=>r.z()),z=x.map(()=>r.u()*4),h=x.map(()=>r.pick([0,1])),w=x.map(()=>r.pick([1,2,3]));
const K=r.pick([3,4,5]);const y=x.map((v,i)=>{const u=r.u();const e=v*.8+.3*z[i]+.5*h[i]+(h[i]?1:.7)*Math.log(u/(1-u));return "L"+(1+[-1.2,0,1.2,2.2].slice(0,K-1).filter(c=>e>c).length)});
const terms=r.pick([["x"],["x","z"]]);const o={link:r.pick(["logit","probit","cloglog","loglog","cauchit"]),threshold:r.pick(["flexible","flexible","symmetric","symmetric2","equidistant"])};
if(r.u()<.3)o.weights="w";let sc=null;{let sc0="h";globalThis.sc0=sc0;sc=sc0;o.scale="~ h";o.nominal="~ h"}
return {d:{y,x,z,h,w},terms,o,sc,r,lab:`${s} y ~ ${terms.join(" + ")} ${JSON.stringify(o)} n${n} K${K}`}};
export const genFar=(s)=>{const r=rng(s+300),n=r.int(60,150);const X=Array.from({length:n},()=>r.int(0,30)/10),z=X.map(()=>r.z()),g=X.map(()=>r.pick(["a","b","c"])),h=X.map(()=>r.pick(["u","v"])),w=X.map(()=>r.pick([1,2,3]));
const y=X.map((v,i)=>{const u=r.u();const e=1.5*v-.35*v*v+.4*z[i]*v+(g[i]=="b"?.5:0)+(h[i]=="v"?1:.7)*Math.log(u/(1-u));return "L"+(1+[0,1.3,2.5].filter(c=>e>c).length)});
let f=r.pick(["y ~ 1","y ~ g","y ~ z","y ~ x","y ~ x + g"]);const o={link:r.pick(["logit","probit","cloglog","loglog"]),threshold:r.pick(["flexible","flexible","symmetric","symmetric2","equidistant"])};
if(r.u()<.3)o.weights="w";const mm=s%3;if(mm===0)o.nominal=r.pick(f.includes("x")?["~ h"]:["~ x","~ x * h","~ x + I(x^2)","~ x + z"]);else if(mm===1)o.scale=r.pick(["~ x + I(x^2)","~ x * h","~ x + z"]);else {o.scale="~ x";if(!f.includes("x"))o.nominal="~ x"}
const kind="clm";if(kind==="polr"){delete o.threshold;delete o.scale;delete o.nominal;o.method=({logit:"logistic",probit:"probit",cloglog:"cloglog",loglog:"loglog"})[o.link];delete o.link}
;return {X,z,g,h,w,y,f,o}};
