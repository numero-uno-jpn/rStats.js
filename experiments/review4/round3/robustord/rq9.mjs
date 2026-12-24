import {N,M,O,rng,run} from "./h.mjs";
const lim=(m,f,d,o)=>{const q=run(()=>m.rqSummary(m.rq(f,d,o),{se:"rank"}));return q.e?q:q.v.coefficients.flatMap(c=>[c.lower,c.upper])};
const near=(a,b,t=1e-6)=>a===b||Math.abs(a-b)<=t*(1+Math.abs(a));
let cnt={},t0=Date.now();const c=k=>cnt[k]=(cnt[k]??0)+1;let sh={};const show=(k,...a)=>{if((sh[k]=(sh[k]??0)+1)<=4)console.log(k,...a)};
for(let s=1;s<=700&&Date.now()-t0<55000;s++){const r=rng(s+5000),n=r.int(7,40),lev=r.pick([1,2,4,9]);const tied=r.u()<.7;
const x=Array.from({length:n},()=>r.int(0,lev)),z=Array.from({length:n},()=>r.int(1,5)),g=Array.from({length:n},()=>r.pick(["a","b","c"])),w=Array.from({length:n},()=>r.pick([1,2,.5,3]));
const y=x.map((v,i)=>{const t=3+v+.3*z[i]+2*r.z();return tied?Math.round(t):t});const f=r.pick(["y ~ x","y ~ x + z","y ~ x + g","y ~ x * z"]);const o={tau:r.pick([.5,.25,.75,.1,.37]),...(r.u()<.35?{weights:w}:{})};
const d={y,x,z,g};const lab=`${s} ${f} tau${o.tau} n${n}${o.weights?" w":""}${tied?" tied":""}`;
const L=lim(N,f,d,o);if(L.e){c("err "+L.e);const q=lim(O,f,d,o);if(!q.e)show("NEWERR",lab,L.e);continue}c(tied?"nT":"nU");
const coef=Object.values(N.rq(f,d,o).coefficients);
const T={yscale:[{...d,y:y.map(v=>v*1000)},v=>v.map(q=>q/1000)],ysmall:[{...d,y:y.map(v=>v/1024)},v=>v.map(q=>q*1024)],xscale:[{...d,x:x.map(v=>v*365)},(v)=>v.map((q,i)=>(i>>1)==1||(f.includes("*")&&(i>>1)==3)?q*365:q)],yshift:[{...d,y:y.map(v=>v+2000)},v=>v.map((q,i)=>i<2?q-2000:q)],
xshift:[{...d,x:x.map(v=>v+2000)},v=>f.includes("*")?v.map((q,i)=>i<2||i==4||i==5?L[i]:q):v.map((q,i)=>i<2?L[i]:q)],relevel:f.includes("g")?[{...d,g:g.map(v=>({a:"c",b:"a",c:"b"})[v])},v=>[...L.slice(0,2),...v.slice(2,4),...L.slice(4)]]:null,xneg:[{...d,x:x.map(v=>-v)},v=>v.map((q,i)=>(i>>1)==1||(f.includes("*")&&(i>>1)==3)?-v[i^1]:q)]};
for(const k in T){if(!T[k])continue;const v=lim(N,f,T[k][0],o);if(v.e){c(k+" ERR");show(k+"E",lab,v.e);continue}
const cf=Object.values(N.rq(f,T[k][0],o).coefficients);const q=T[k][1](v);const bad=q.findIndex((u,i)=>!near(L[i],u,k=="yshift"||k=="xshift"?1e-5:1e-6));if(bad>=0){c(k+(tied?" T":" U"));show(k+tied,lab,"i",bad,L[bad],q[bad],"est",coef.join(),"|",cf.join())}}
}
console.log(cnt,Date.now()-t0)
