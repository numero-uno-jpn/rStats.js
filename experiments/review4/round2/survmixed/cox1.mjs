import {rng,cmp,attempt} from "./h.mjs";
const lib=process.argv[2]||"new",S0=+process.argv[3]||1,N=+process.argv[4]||60;
const m=await import("../lib/"+lib+".mjs");m.setWarningHandler?.(()=>{});
const forms=["x + I(x^2)","x*z","(x + I(x^2))*z","x*f","(x+I(x^2))*f","x + z","x*z + strata(s)","(x + I(x^2))*strata(s)","x+I(x^2)+strata(s)+cluster(c)","x*f + offset(o)","x + I(x^2) + I(x^3)","x*f*z"];
export function make(seed){const r=rng(seed);const n=r.pick([40,80,150]);const cp=r.u()<.35;const tied=r.u()<.5;const sd=r.pick([.5,3,10]);const x0=Array.from({length:n},()=>tied?Math.round(r.z()*sd*2)/2:Math.round(r.z()*sd*64)/64);const z=x0.map(()=>r.z()),f=x0.map(()=>r.pick(["a","b","c"])),s=x0.map(()=>r.pick(["p","q"])),c=x0.map((_,i)=>Math.floor(i/3)),o=x0.map(()=>r.z()*.3);
 const h=x0.map((v,i)=>Math.exp(.4*v/sd+.3*z[i]+(f[i]==="b"?.3:0)));
 let t=h.map(v=>-Math.log(r.u())/v);if(tied)t=t.map(v=>Math.ceil(v*6)/6);const st=x0.map(()=>r.u()<.7?1:0);const t0=t.map(v=>cp?(tied?Math.floor(r.u()*v*6*.8)/6:r.u()*v*.7):0);
 const w=x0.map(()=>r.pick([1,2,.5,1,3]));
 return {n,cp,sd,x0,z,f,s,c,o,t,t0,st,w,rhs:r.pick(forms),ties:r.pick(["efron","breslow",tied?"efron":"exact"]),useW:r.u()<+(process.env.PW||.3),robust:r.u()<.25,tr:r.pick(["km","rank","identity"])}}
export function summ(d,A,B,only){ // x = B*(x0)+A
 const x=d.x0.map(v=>B*v+A);const data={x,z:d.z,f:d.f,s:d.s,c:d.c,o:d.o,t:d.t,t0:d.t0,st:d.st,w:d.w};const opt={ties:d.ties};if(d.useW&&d.ties!=="exact")opt.weights="w";if(d.robust&&d.ties!=="exact"&&!/cluster/.test(d.rhs))opt.robust=true;
 const fo=(d.cp?"Surv(t0,t,st) ~ ":"Surv(t,st) ~ ")+d.rhs;
 const w=[];const fit=attempt(()=>m.coxph(fo,data,opt));if(typeof fit==="string")return {fit};
 const out={};out.ll=fit.loglik;out.sc=fit.score;out.wald=fit.wald;out.rob=fit.robscore?.statistic;out.warn=fit.warnings.map(v=>v.replace(/[\d,. ]+/g,"#"));out.iter=fit.iter;
 out.nan=fit.coefficients.map(Number.isNaN);
 const lp=fit.linearPredictors;out.lp=/\*strata/.test(d.rhs)?lp.map((v,i)=>v-lp[d.s.indexOf(d.s[i])]):lp.map(v=>v-lp[0]);
 out.top=[fit.coefficients.at(-1),fit.se.at(-1),fit.z.at(-1)];
 const sq=/x\^3/.test(d.rhs)?3:/x\^2/.test(d.rhs)?2:1;const pw=d.rhs==="x + z"?0:sq;out.top[0]*=B**pw;out.top[1]*=B**pw;
 for(const ty of ["martingale","deviance"])out[ty]=attempt(()=>m.coxphResiduals(fit,{type:ty}));
 for(const ty of ["score","schoenfeld"])out[ty]=attempt(()=>m.coxphResiduals(fit,{type:ty}).map(r=>r[0]/B));
 for(const ty of ["dfbeta","dfbetas","scaledsch"])out[ty]=attempt(()=>m.coxphResiduals(fit,{type:ty}).map(r=>r.at(-1)*(ty==="dfbetas"?1:B**pw)));
 const zp=attempt(()=>m.coxZph(fit,{transform:d.tr}));out.zph=typeof zp==="string"?zp:{chisq:zp.chisq.slice(-1),p:zp.pValue.slice(-1),df:zp.df};
 out.conc=attempt(()=>{const c=m.concordance(fit);return [c.concordance,c.var]});
 const nd={x:[-1,0,2].map(v=>B*v*d.sd+A),z:[0,1,-1],f:["a","b","c"],s:["p","q","p"],o:[0,0,0],c:[0,1,2]};
 out.sf=attempt(()=>{const s=m.survfitCoxph(fit,{newdata:nd});return {surv:s.surv,se:s.stdErr,up:s.upper,time:s.time}});
 const at={x:[-1,0,2].map(v=>B*v*d.sd+A)};
 out.emm=attempt(()=>{const e=m.emmeans(fit,/f/.test(d.rhs)?"x|f":{var:"x",at});const s=m.emmSummary(e);const q=m.emmSummary(m.contrast(e,"pairwise"));return {cse:q.data.SE,cest:q.data.estimate,cp:q.data["p.value"]}});
 out.trend=attempt(()=>{const e=m.emmSummary(m.emtrends(fit,/f/.test(d.rhs)?"f":"x",{var:"x",at}));return [e.data["x.trend"].map(v=>v*B),e.data.SE.map(v=>v*B)]});
 return out}
if(process.argv[1].endsWith("cox1.mjs")){const T=Date.now();let bad={};
for(let s=S0;s<S0+N&&Date.now()-T<45000;s++){const d=make(s);const ref=summ(d,0,1);
 for(const [A,B] of [[60,1],[2000,1],[45000,1],[0,1000],[45,.001]]){if(lib!=="new"&&A===45000)continue;const g=summ(d,A,B);const diff=cmp(ref,g,1e-5);if(diff.length){const key=diff.map(v=>v[0].replace(/\[.*/,"")).filter((v,i,a)=>a.indexOf(v)===i).join(" ");console.log(s,A,B,d.rhs,d.ties,"n"+d.n,"sd"+d.sd,d.cp?"cp":"",d.useW?"w":"",d.robust?"rob":"",key,"|",JSON.stringify(diff.slice(0,3)).slice(0,260))}}}}
