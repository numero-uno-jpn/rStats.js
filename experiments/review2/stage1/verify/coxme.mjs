import * as m from "../../stage1/lib/rstats.mjs";
const t=(k,f)=>{try{console.log(k,JSON.stringify(f()).slice(0,300))}catch(e){console.log(k,"E",e.message.slice(0,150))}};
const d={time:[5,3,8,1,9,4,7,2,6,10,11,12],status:[1,1,0,1,1,1,1,0,1,1,1,1],x:[1.2,.3,-.5,2,.7,.1,-1,.4,.9,-.2,.5,.6],g:[..."aaabbbcccddd"],o:[1,2,0,1,3,0,1,2,0,1,2,0],z:[1,null,3,1,2,null,1,2,3,1,2,3]};
for(const f of ["x","x + offset(o)","x + offset(10*o)"])t("F1 "+f,()=>{const r=m.coxme(`Surv(time,status) ~ ${f} + (1|g)`,d,{vfixed:[.5]});return [r.coefficients,r.loglik]});
t("F1 coxph",()=>[m.coxph("Surv(time,status) ~ x",d).coefficients,m.coxph("Surv(time,status) ~ x + offset(o)",d).coefficients]);
t("F2",()=>m.coxmeAnova(m.coxme("Surv(time,status) ~ x + z + (1|g)",d,{vfixed:[.5]})));
let s=4;const u=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return(s+.5)/2**32},n=120,X=Array.from({length:n},()=>[m.qnorm(u()),m.qnorm(u())]),y=X.map(r=>u()<1/(1+Math.exp(-2*r[0]))?1:0),foldid=X.map((_,i)=>1+i%4);
const c=m.cvGlmnet(X,y,{family:"binomial",foldid,typeMeasure:"auc"});console.log("F3",c.name,Math.min(...c.cvm),Math.max(...c.cvm));
const yp=X.map(r=>Math.round(Math.exp(.5+.4*r[0])*(.5+u()))),f=m.glmnet(X,yp,{family:"poisson",offset:X.map(()=>2),lambda:[.05]});t("F5 none",()=>m.glmnetPredict(f,X.slice(0,2),{type:"response"}));t("F5 given",()=>m.glmnetPredict(f,X.slice(0,2),{type:"response",offset:[2,2]}));
