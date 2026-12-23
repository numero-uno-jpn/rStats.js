import fs from "node:fs";const {F,o,d}=JSON.parse(fs.readFileSync(new URL("./clm57.json",import.meta.url)));
for(const k of ["old","mid","new"]){const l=await import("../lib/"+k+".mjs");l.setWarningHandler?.(()=>{});const f=l.clm(F,d,o);let r;try{const c=l.clmConfint(f);r=[c.rows[0],c.values[0],c.warnings]}catch(e){r=e.message}console.log(k,f.logLik,r);
if(k==="new")for(const b of [-1000,-100,-10,-1,-.1,-.001,0,1e-6,.001,.01]){const g=l.clm("y ~ g + offset(q)",{...d,q:d.x.map(v=>b*v)},o);console.log("slope of x held at",b,"LR",2*(f.logLik-g.logLik))}}
