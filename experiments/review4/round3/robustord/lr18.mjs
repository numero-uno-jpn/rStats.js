import {N,O,M,run} from "./h.mjs";import {gen} from "./prof2.mjs";
for(const [s,bs] of [[18,[-.2,.0078,.1,.2,.3,.42367,.6]],[46,[.1177,.3,.38709]],[38,[.03,.3,.6759]]]){const {d,o,terms}=gen(s);const F=N.clm("y ~ "+terms.join(" + "),d,o);for(const b of bs){const dd={...d,o9:d.x.map(v=>v*b)};const a=[N,O].map(m=>run(()=>2*(F.logLik-m.clm("y ~ "+[...terms.slice(1),"offset(o9)"].join(" + "),dd,o).logLik))).map(q=>q.e??q.v).join(" ");
// second starts: from the fit with b nearby
let best=Infinity;const nm=N.clm("y ~ "+[...terms.slice(1),"offset(o9)"].join(" + "),dd,o);for(let k=0;k<25;k++){const st=nm.coefficients.map((v,i)=>v+(k?Math.sin(k*7+i*13):0)*.8);const q=run(()=>N.clm(nm.formula,dd,{...o,start:st}));if(!q.e)best=Math.min(best,2*(F.logLik-q.v.logLik))}
console.log(s,b,a,"multistart",best)}}
