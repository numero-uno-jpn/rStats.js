import {N,M,O,rng,cmp3} from "./h.mjs";const T={};const t0=Date.now();
for(let s=1;s<=400&&Date.now()-t0<50000;s++){const r=rng(s+60),n=r.int(30,150);const x=Array.from({length:n},()=>r.z()),z=x.map(()=>r.u()*4),g=x.map(()=>r.pick(["a","b","c"])),w=x.map(()=>r.pick([1,2,3])),of=x.map(()=>r.z()*.4);
const y=x.map((v,i)=>{const u=r.u();const e=.8*v+.3*z[i]+(g[i]=="b"?.6:0)+Math.log(u/(1-u));return "L"+(1+[-1,.4,1.8].filter(c=>e>c).length)});const d={y,x,z,g,w,of,x2:x.map(v=>2*v)};
const f=r.pick(["y ~ x","y ~ x + z","y ~ x * g","y ~ g","y ~ x + I(x^2)","y ~ x + x2 + z","y ~ x + offset(of)","y ~ x * z","y ~ 0 + x"]);const o={method:r.pick(["logistic","probit","cloglog","loglog","cauchit"]),...(r.u()<.3?{weights:"w"}:{})};const F=new Map();const fit=m=>{if(!F.has(m))F.set(m,m.polr(f,d,o));return F.get(m)};const lab=`${s} ${f} ${JSON.stringify(o)} n${n}`;
const go=(k,fn,tol=1e-4)=>{T[k]??={show:3};cmp3(k+" "+lab,m=>fn(m,fit(m)),tol,1e-3,T[k])};
go("fit",(m,F)=>[F.coefficients,F.zeta,F.deviance]);go("vcov",(m,F)=>m.polrVcov(F).values);go("conf",(m,F)=>m.polrConfint(F),1e-3);go("wald",(m,F)=>m.polrConfint(F,{method:"wald"}));
const nd={x:[0,1,-1],z:[1,2,3],g:["a","b","c"],of:[0,.1,.2],x2:[0,2,-2]};go("pred",(m,F)=>m.polrPredict(F,{newdata:nd,type:"probs"}));go("an",(m,F)=>m.polrAnova(m.polr("y ~ 1",d,o),F));
if(/g/.test(f))for(const mode of ["latent","linear.predictor","cum.prob","prob","mean.class"])go("emm "+mode,(m,F)=>{const e=m.emmeans(F,"g",{mode});return [e,m.contrast(e,"pairwise")]});
}for(const k in T)delete T[k].show;console.log(T,Date.now()-t0)
