import {rng} from './gen.mjs';const N=await import(process.argv[2]);N.setWarningHandler(()=>{});const run=f=>{try{return f()}catch(e){return String(e.message)}};
const near=(a,b)=>a===b||Math.abs(a-b)<=1e-6*(1+Math.abs(a));const c={};const C=k=>c[k]=(c[k]??0)+1;const t0=Date.now();
for(let s=1;s<=700&&Date.now()-t0<45000;s++){const r=rng(s+5000),n=r.int(7,40),lev=r.pick([1,2,4,9]);const x=Array.from({length:n},()=>r.int(0,lev)),z=x.map(()=>r.int(1,5)),g=x.map(()=>r.pick(["a","b","c"])),w=x.map(()=>r.pick([1,2,.5,3]));
const y=x.map((v,i)=>Math.round(3+v+.3*z[i]+2*r.z()));const f=r.pick(["y ~ x","y ~ x + z","y ~ x + g"]);const tau=r.pick([.5,.25,.75,.1,.37]);const o=r.u()<.35?{weights:w}:{};
const L=(d,tau)=>run(()=>N.rqSummary(N.rq(f,d,{...o,tau}),{se:"rank"}).coefficients);const A=L({y,x,z,g},tau);if(typeof A==="string"){C("err");continue}C("n");
const cmp=(k,B,sg,swap)=>{if(typeof B==="string"){C(k+" ERR");return}if(!A.every((a,i)=>near(a.estimate,sg(i)*B[i].estimate))){C(k+" other estimate");return}C(k+(A.every((a,i)=>{const m=sg(i)<0;return near(a.lower,sg(i)*(m?B[i].upper:B[i].lower))&&near(a.upper,sg(i)*(m?B[i].lower:B[i].upper))})?" same":" DIFF"))};
cmp("x",L({y,x:x.map(v=>-v),z,g},tau),i=>i===1?-1:1);cmp("y",L({y:y.map(v=>-v),x,z,g},1-tau),()=>-1);
const p=x.map((_,i)=>i).sort((a,b)=>(a*7919)%n-(b*7919)%n);const q=v=>p.map(i=>v[i]);if(!o.weights)cmp("rows",L({y:q(y),x:q(x),z:q(z),g:q(g)},tau),()=>1)}
console.log(c)
