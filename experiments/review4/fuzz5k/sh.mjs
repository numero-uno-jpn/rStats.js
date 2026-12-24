import {readFileSync} from "node:fs";
const L=await import("/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/lib/now.mjs"),Q=await import("/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/lib/released.mjs");
const {makeCase}=await import("/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/cases.mjs");let g=0;for(let s=601;s<=5600;s++){const a=makeCase("glm",s).args;if(a.link==="inverse")g++}console.log("Gamma inverse cases",g);
const e=JSON.parse(readFileSync("be.json")).find(e=>e.c.id==="glm#1746");let d=e.c.frames.d;console.log(e.c.args,d.y.length);
const bad=(M,d,f)=>{try{M.glm(f,d,{family:"Gamma",link:"inverse"});return false}catch(q){return /no valid set/.test(q.message)}};
for(const f of ["y ~ x1","y ~ x2","y ~ "+e.c.args.terms.join(" + ")]){let v={};for(const k in d)v[k]=[...d[k]];if(!bad(L,v,f)){console.log(f,"fits");continue}
 for(let i=v.y.length-1;i>=0;i--){const t={};for(const k in v)t[k]=v[k].filter((_,j)=>j!==i);if(t.y.length>5&&bad(L,t,f)&&bad(Q,t,f))v=t}
 for(const k of["y","x1","x2"])if(v[k]){const t={...v,[k]:v[k].map(u=>+u.toPrecision(2))};if(bad(L,t,f)&&bad(Q,t,f))v=t}
 const y=v.y,mu=y.reduce((p,q)=>p+q)/y.length,p=L.lm(f,v).coefNames.length;const r=L.glm(f,v,{family:"Gamma",link:"inverse",start:[1/mu,...Array(p-1).fill(0)]});
 console.log(f,JSON.stringify(v),"start fit",r.coefficients,r.deviance,r.converged)}
