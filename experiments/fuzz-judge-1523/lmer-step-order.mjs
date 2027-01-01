// node lmer-step-order.mjs (edit the paths of the two bundles: 1.52.2 and the version to check, and the seed)
// 1. full rank: identical to before; 2. aliased: invariant to the order of the terms, and equal to the refit with the other parametrisation
const A=await import("./b7/fixed.mjs"),B=await import("./b10/fixed.mjs");[A,B].forEach(R=>R.setWarningHandler?.(()=>{}));
let s=7;const r=()=>(s=(s*48271)%2147483647)/2147483647,g=()=>Math.sqrt(-2*Math.log(r()))*Math.cos(2*Math.PI*r());const end=Date.now()+40000;const o={full:0,diff:0,al:0,order:0,merge:0,worst:0,err:[]};
while(Date.now()<end){const n=36,id=Array.from({length:n},(_,i)=>"s"+(i%9)),site=id.map(()=>"abcde"[Math.floor(5*r())]),region=site.map(v=>"ab".includes(v)?"N":"S"),h=id.map(()=>"uvw"[Math.floor(3*r())]),x=id.map(()=>+(g()*10).toFixed(1)),u=Array.from({length:9},g),y=id.map((v,i)=>+(u[i%9]+.03*x[i]+(site[i]==="a"?.8:0)+g()).toFixed(3)),w=id.map(()=>1+Math.floor(3*r()));const d={id,site,region,h,x,y};
const run=(R,rhs)=>R.lmerStep(R.lmer(`y ~ ${rhs} + (1 | id)`,d,{weights:w}),{reduceRandom:false,alphaFixed:1}).fixed;
try{for(const f of ["x + site + h","x + site * h"]){const a=JSON.stringify(run(A,f)),b=JSON.stringify(run(B,f));const full=f!=="x + site * h"||new Set(site.map((v,i)=>v+h[i])).size===15;if(full){o.full++;if(a!==b)o.diff++}else{o.empty=(o.empty??0)+1;if(a!==b)o.emptyDiff=(o.emptyDiff??0)+1}}
const t1=run(B,"x + region + site + h"),t2=run(B,"h + site + region + x"),t3=run(B,"region + x + h + site");o.al++;
for(const m of ["x","site","h"]){const v=[t1,t2,t3].map(t=>t.F[t.terms.indexOf(m)]);const e=Math.max(...v)/Math.min(...v)-1;o.worst=Math.max(o.worst,e);if(e>1e-5)o.order++;const w=[t1,t2,t3].map(t=>t.denDF[t.terms.indexOf(m)]),z=Math.max(...w)/Math.min(...w)-1;o.dfWorst=Math.max(o.dfWorst??0,z);if(z>1e-5)o.dfOrder=(o.dfOrder??0)+1}
if(![t1,t2,t3].every(t=>Number.isNaN(t.pValue[t.terms.indexOf("region")])))o.merge++}catch(e){o.err.push(e.message)}}
console.log(JSON.stringify(o).slice(0,500));
