import * as R from "../n5/fixed.mjs";
const base={h:["p","p","p","d","d","d"],status:[1,1,1,0,0,1],time:[1.4,3.4,38,70,32,140]};
for(const x of [[0,0,0,0,0,-.1],[0,0,0,0,0,.2-.3],[0,0,0,0,0,-1.6],[0,0,0,0,0,(.2-.3)*8],[0,0,0,0,0,-1],[0,0,0,0,0,-3],[0,0,0,0,0,1/3],[5,5,5,5,5,5.1],[0,0,0,2,2,.1]]){const f=R.coxph("Surv(time, status) ~ x1 + strata(h)",{...base,x1:x});console.log(x.at(-1),f.coefficients,f.se,f.var,f.warnings)}
// unstratified: the covariate differs only in a row that is never at risk with another at an event
for(const v of [.1,.2-.3,1/3,1,7.3]){const f=R.coxph("Surv(time, status) ~ x1",{time:[1,2,3,4],status:[0,1,1,1],x1:[v,0,0,0]});console.log("early",v,f.coefficients,f.se);const g=R.coxph("Surv(time, status) ~ x1",{time:[1,2,3,4],status:[1,1,1,1],x1:[0,0,0,v]});console.log("last",v,g.coefficients,g.se)}
