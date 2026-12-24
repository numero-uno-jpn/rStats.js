import * as m from "../lib/rstats.mjs";
const t=(k,f)=>{try{console.log(k,JSON.stringify(f()).slice(0,260))}catch(e){console.log(k,"E",e.message.slice(0,120))}};
const pick=r=>({cluster:r.cluster,centers:r.centers,w:r.warnings});
t("kmeans null",()=>pick(m.kmeans([10,11,null,12,30,31],2)));t("kmeans NaN",()=>pick(m.kmeans([10,11,NaN,12,30,31],2)));t("kmeans undefined",()=>pick(m.kmeans([10,11,undefined,12,30,31],2)));t("kmeans ''",()=>pick(m.kmeans([10,11,"",12,30,31],2)));
t("kmeans df null",()=>pick(m.kmeans({a:[10,null,30,31],b:[1,2,3,4]},2)));
const s=["axu","axv","byu","byv","cxw","cyw","ayu","bxw","axu"],d={q1:s.map(v=>v[0]),q2:s.map(v=>v[1]),q3:s.map(v=>v[2])};
for(const lambda of ["indicator","Burt","adjusted"])t("mjca "+lambda,()=>{const r=m.mjca(d,{lambda});return {rowdist0:r.rowdist?.[0],norm:Math.hypot(...(r.rowpcoord?.[0]??[])),sumInertia:r.rowinertia?.reduce((a,b)=>a+b,0),T:r.inertiaT}});
t("dpih",()=>m.classIntervals([1,1,1,1,1,1,1,1,2],3,{style:"dpih"}));
