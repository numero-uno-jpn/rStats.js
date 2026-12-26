import * as R from "../n6/fixed.mjs"; import { readFileSync } from "node:fs";
let u=11;const r=()=>(u=(Math.imul(u,1664525)+1013904223)>>>0)/2**32,z=()=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r());
const names=(p)=>Array.from({length:p},(_,j)=>"x"+j);
for (const round of [false,true]) for (const n of [100,400,1500,5000]) for (const p of [2,5,12]) {
  let err=0,uncert=0,itMax=0,ms=0,N=0; const T=Date.now(), msg=new Set();
  while (N<20 && Date.now()-T<2000) { N++;
    const d={}; for(const k of names(p)) d[k]=Array.from({length:n},()=>round?Math.round(z()*10)/10:z());
    d.y=Array.from({length:n},(_,i)=>{const v=names(p).reduce((s,k)=>s+d[k][i],0)+z();return round?Math.round(v*10)/10:v;});
    try { const f=R.rq("y ~ "+names(p).join(" + "),d,{tau:[0.1,0.5,0.9][N%3]}); itMax=Math.max(itMax,...[f.iterations].flat().filter(Number.isFinite)); if (f.warnings?.length) uncert++; } catch(e){err++;msg.add(e.message)} }
  console.log(round?"rounded":"normal ",n,p,`runs ${N} errors ${err} warned ${uncert} iterations ${itMax} ms/run ${((Date.now()-T)/N).toFixed(0)}`,[...msg].join());
}
const d=JSON.parse(readFileSync(new URL("rq877.json",import.meta.url))).frames.d;
for (const maxit of [100,200,1000]) { try { const f=R.rq("y ~ x1 + x2 + factor(g)",d,{tau:.5,maxit}); console.log(maxit,JSON.stringify(f.coefficients),f.iterations,f.rho);}catch(e){console.log(maxit,e.message)} }
const f=R.rq("y ~ x1 + x2 + factor(g)",d,{tau:.5,method:"fn"}); console.log("fn",JSON.stringify(f.coefficients),f.rho);
