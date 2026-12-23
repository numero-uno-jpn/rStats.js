import fs from "fs";import {N,M,O,rng,run} from "./h.mjs";
let src=fs.readFileSync("far2.mjs","utf8");const a=src.indexOf("const r=rng(s+300)"),b=src.indexOf("const lab=");export const gen=new Function("rng","s",src.slice(a,b)+";return {X,z,g,h,w,y,f,o}");
const s=+(process.argv[2]??33);const {f,o,...d}=gen(rng,s);console.log(f,JSON.stringify(o));
for(const o0 of [-1.5,0,3,10,100,1990])for(const [nm,m] of [["new",N],["old",O]]){const q=run(()=>m.clm(f,{...d,x:d.X.map(v=>v+o0)},o));console.log(o0,nm,q.e??[q.v.logLik,q.v.convergence.code,q.v.convergence.message,q.v.warnings.join(),q.v.coefficients.map(v=>+v.toPrecision(4)).join()].join(" | "))}
