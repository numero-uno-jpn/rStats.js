import * as m from "../../stage1/lib/rstats.mjs";
const e=(n,c)=>{let s=0;for(let i=1;i<n;i++)s+=Math.log1p(-i/c);return -Math.expm1(s)};
for(const [n,c] of [[100000,1e12],[100002,1e12],[100002,1e15],[1e6,1e18]])console.log("pbirthday",n,c,m.pbirthday(n,{classes:c}),"exact",e(n,c));
let s=3;const g=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return m.qnorm((s+.5)/2**32)};
for(const n of [3000,300000,1000000]){const A=Array.from({length:n},(_,i)=>"abc"[i%3]),z=A.map(v=>g()+(v==="b"?1.5:v==="c"?2.7:0)/Math.sqrt(n/3)*1);
const f=m.lm("z ~ A",{z,A}),c=m.contrast(m.emmeans(f,"A"),"trt.vs.ctrl");for(const adjust of ["dunnettx","mvt"]){const r=m.emmSummary(c,{infer:[true,true],adjust});const d=r.data??r;console.log(n,adjust,JSON.stringify(d["p.value"]),"crit",(d["upper.CL"][0]-d.estimate[0])/d.SE[0])}}
