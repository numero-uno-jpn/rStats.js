import {make} from "./cox1.mjs";
for(const L of ["new","mid","old"]){const m=await import("../lib/"+L+".mjs");m.setWarningHandler?.(()=>{});
const d=make(134);for(const A of [0,45000]){const f=m.coxph("Surv(t0,t,st)~"+d.rhs,{x:d.x0.map(v=>v+A),f:d.f,t:d.t,t0:d.t0,st:d.st},{ties:d.ties});
console.log(L,A,d.tr,f.nevent,f.loglik,f.coefficients,f.se,f.warnings);try{const z=m.coxZph(f,{transform:d.tr});console.log(z.chisq,z.df,z.pValue)}catch(e){console.log(e.message)}}}
