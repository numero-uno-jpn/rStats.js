import * as m from "../../stage1/lib/rstats.mjs";
const y=[0.75,2.22,2.58,2.48,3.35,0.8,-0.06,4.18,3.29,2.67,2.77,1.74,3.43,5.46,4.62,2.77,3.63,3.29,3.7,1.13,1.1,0.39,2.13,0.74,3.37,6.31,3.63,4.6,4.98,5.74,0.77,1.73,1.23,0.84,3.76,1.77,3.04,2.1,1.02,2.81],x=y.map((_,i)=>i%5),g=y.map((_,i)=>"g"+Math.floor(i/5)),d={y,x,g};
const dev=f=>{const l=m.logLik?.(f)??f.logLik;return -2*(typeof l==="number"?l:l.value??l.logLik)};
const c=m.confintLmer(m.lmer("y ~ x + (x|g)",d));console.log(JSON.stringify(c).slice(0,600));
const ml=m.lmer("y ~ x + (x|g)",d,{REML:false});for(const b of [.06778,.0543]){const f=m.lmer("y ~ 1 + (x|g)",d,{REML:false,offset:x.map(v=>b*v)});console.log("slope",b,"deviance rise",dev(f)-dev(ml),"needs",m.qchisq(.95,1))}
