import fs from "node:fs";
const L={};for(const k of ["old","mid","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
const c=JSON.parse(fs.readFileSync("clmcase2.json"));
for(const k in L)for(const o of [{scale:"~ g",link:"probit"},{scale:"~ g"},{nominal:"~ g"},{nominal:"~ g",scale:"~ w"},{}]){const t0=performance.now();let r;try{const f=L[k].clm("y ~ x + g",c,o);r=JSON.stringify([f.coefNames,f.coefficients,f.logLik,L[k].clmConfint(f)])}catch(e){r=e.message}console.log(k,JSON.stringify(o),r.slice(0,900),(performance.now()-t0).toFixed(0)+"ms")}
