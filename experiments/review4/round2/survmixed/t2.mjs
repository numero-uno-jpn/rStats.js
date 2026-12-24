import {make} from "./cox1.mjs";import {rng} from "./h.mjs";
const M={};for(const L of ["new","mid","old"]){M[L]=await import("../lib/"+L+".mjs");M[L].setWarningHandler?.(()=>{})}
const S=v=>JSON.stringify(v,(k,x)=>typeof x==="number"?(Number.isFinite(x)?+x.toPrecision(7):String(x)):x);
for(const [s,rhs] of [[4096,"x*f+I(2*x)"],[4097,"x + I(x^2) + I((x-3)^2)"],[4092,"f + x + I(x^2) + I(x^2-x)"]]){const d=make(s);
for(const L of ["new","mid","old"])for(const A of [0,60,2000,45000]){const m=M[L];const f=m.coxph("Surv(t,st)~"+rhs,{x:d.x0.map(v=>v+A),f:d.f,t:d.t,st:d.st},{ties:d.ties});
let e;try{const g=m.emmeans(f,"x",{at:{x:[-1,0,2].map(v=>v*d.sd+A)}});const q=m.emmSummary(m.contrast(g,"pairwise"));e=[q.data.estimate,q.data.SE]}catch(x){e=x.message}
console.log(s,L,A,rhs,S(f.coefficients),S(e))}}
{const s=3070,d=make(s);const r=rng(s+5);const f=r.pick(["f","s","x"]);d.st=d.st.map((v,i)=>f==="f"?(d.f[i]==="a"?0:v):f==="s"?(d.s[i]==="p"?0:v):(d.x0[i]>0?v:0));
for(const L of ["new","mid","old"])for(const A of [0,60,2000,45000]){const m=M[L];const q=m.coxph("Surv(t,st)~"+d.rhs,{x:d.x0.map(v=>v+A),f:d.f,t:d.t,st:d.st},{ties:d.ties});console.log(L,A,f,q.iter,S(q.loglik),S(q.coefficients),S(q.se),q.wald,q.warnings)}}
