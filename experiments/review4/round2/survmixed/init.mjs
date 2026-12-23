import {make} from "./cox1.mjs";import {cmp,attempt,rng} from "./h.mjs";
const m=await import("../lib/new.mjs");m.setWarningHandler?.(()=>{});
let c=0;for(let s=7000;s<7120;s++){const d=make(s),r=rng(s);const rhs=r.pick(["x+I(x^2)","x*z","(x+I(x^2))*f","x*z+x"]);const it=r.pick([0,0,1,2,3]);const fo=(d.cp?"Surv(t0,t,st)~":"Surv(t,st)~")+rhs;const ties=d.ties==="exact"?"efron":d.ties;
const D=A=>({x:d.x0.map(v=>v+A),z:d.z,f:d.f,t:d.t,t0:d.t0,st:d.st,c:d.c});
const run=(A,rob)=>{const f0=m.coxph(fo,D(A),{ties});const f=m.coxph(fo,D(A),{ties,...(it===0?{init:f0.coefficients}:{}),control:{iterMax:it},...(rob?{robust:true}:{})});const o={ll:f.loglik,sc:f.score,w:f.wald,c:f.coefficients.at(-1),se:f.se.at(-1),it:f.iter,lp:f.linearPredictors.map(v=>v-f.linearPredictors[0]),wn:f.warnings};if(it===0){delete o.sc;delete o.w;delete o.wn;o.ll0=f0.loglik[1]-f.loglik[0]}return o};
for(const A of [d.sd*9,60,2000,45000]){const rob=r.u()<.5;const a=attempt(()=>run(0,rob)),b=attempt(()=>run(A,rob));const q=cmp(a,b,1e-4);if(q.length&&c++<25)console.log(s,fo,ties,"it"+it,A,rob,JSON.stringify(q.slice(0,4)).slice(0,300))}}
console.log(c);
