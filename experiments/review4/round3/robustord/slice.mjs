import {N,O,rng,run,flat,diff} from "./h.mjs";let bad=0,n0=0;
for(let s=1;s<60;s++){const r=rng(s),n=120,X=Array.from({length:n},()=>r.int(0,20)),z=X.map(()=>r.z());const y=X.map((v,i)=>{const u=r.u();return "L"+(1+[0,1.3].filter(c=>.3*v-.012*v*v+.4*z[i]+Math.log(u/(1-u))>c).length)});const f=r.pick(["y ~ x + I(x^2)","y ~ x * z","y ~ x"]),p=f.includes("^")?"I(x^2)":f.includes("*")?"x:z":"x";const o={link:r.pick(["logit","cloglog","probit"])};
const S=(m,o0)=>{const F=m.clm(f,{y,z,x:X.map(v=>v+o0)},o);return m.clmSlice(F,{parm:p,grid:9})};const a=S(N,-10);for(const o0 of [1990,45000]){n0++;const q=run(()=>S(N,o0));if(q.e){console.log(s,f,q.e);continue}const d=diff(a,q.v,1e-4);if(d.w>1e-3){bad++;if(bad<5)console.log(s,f,o0,d.w,d.at)}}}
console.log(n0,bad);
