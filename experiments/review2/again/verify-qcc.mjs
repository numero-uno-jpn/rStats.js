import * as m from "../stage1/lib/rstats.mjs";
m.setSeed(1);for(const k of [24,25,26]){const M=Array.from({length:8},()=>m.rnorm(k));const q=m.qcc(M,{type:"xbar"}),r=m.qcc(M,{type:"R"});console.log(k,"xbar sd",q.stdDev,JSON.stringify(q.limits),"R",JSON.stringify(r.limits),"warnings",q.warnings)}
