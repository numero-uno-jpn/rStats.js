import {readFileSync} from "node:fs";
const F="/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/";const L=await import(F+"lib/now.mjs");
const g=id=>JSON.parse(readFileSync("meta.json")).find(e=>e.c.id===id).c.frames.d;
let d=g("glm#2164");console.log("2164 max|x3-x1-x2|",Math.max(...d.x3.map((v,i)=>Math.abs(v-d.x1[i]-d.x2[i]))));
const t=(d,l)=>{const f=L.glm("y ~ x1 + x2 + x3",d,{family:L.binomial?.("probit")??"binomial"});console.log(l,f.coefNames.map((n,i)=>n+" "+f.coefficients[i]).join(", "),f.dfResidual,f.deviance)};
try{t(d,"raw");t({...d,x2:d.x2.map(v=>v-1e6),x3:d.x3.map(v=>v-1e6)},"x2,x3 - 1e6");}catch(e){console.log(e.message)}
d=g("glm#3086");console.log(Object.keys(d),d.x3.slice(0,4),d.y.slice(0,5));
for(const o of [0,1e6-10,1e6,1000005]){for(const terms of ["x1 + x2 + x3 + g","x1 + x2 + g","x1"]) try{const f=L.glm("y ~ "+terms,{...d,x1:d.x1.map(v=>v-o),x3:d.x3.map(v=>v-o*(d.x3[0]>1e5?1:0))},{family:"Gamma",link:"inverse"});console.log(o,terms,f.coefficients.map(v=>+v.toPrecision(5)).join(" "),f.deviance,f.warnings)}catch(e){console.log(o,terms,e.message)}}
