import * as m from "../../stage1/lib/rstats.mjs";
const row=(n,k)=>Array.from({length:n},(_,i)=>10+((i*7+k*3)%11));
for(const n of [24,25,26]){const r=m.qcc([row(n,0),row(n,1),row(n,2)],{type:"xbar"});console.log(n,r.stdDev,JSON.stringify(r.limits??[r.lcl,r.ucl]),r.warnings)}
const p=m.qcc([10,12,15,29],{type:"p",sizes:100,limits:[.07,.29]});
console.log("oc",m.ocCurves(p).beta[29],"P(7..29)",m.pbinom(29,100,.29)-m.pbinom(6,100,.29),"P(8..28)",m.pbinom(28,100,.29)-m.pbinom(7,100,.29));
