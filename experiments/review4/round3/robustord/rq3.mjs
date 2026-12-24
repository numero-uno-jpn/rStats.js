import {N,M,O,rng,run} from "./h.mjs";
const s=178;const r=rng(s+1000),n=r.int(10,40),lev=r.pick([4,7,12]);
const x=Array.from({length:n},()=>r.int(0,lev)),z=Array.from({length:n},()=>r.int(1,5)),g=Array.from({length:n},()=>r.pick(["a","b","c"])),w=Array.from({length:n},()=>r.pick([1,2,.5,3]));
const y=x.map((v,i)=>Math.round(3+v+.3*z[i]+2*r.z()));const d={y,x,g};console.log(JSON.stringify(d));
for(const m of [N,M]){const q=m.rqSummary(m.rq("y ~ x + g",d,{tau:.25}),{se:"rank"});console.log(q.coefficients.map(c=>[c.term,c.estimate,c.lower,c.upper].join(" ")))}
const h={};for(const m of [N])for(const e of [1e-3,1e-6,1e-9]){const h={};for(let k=0;k<2000;k++){const q=run(()=>m.rqSummary(m.rq("y ~ x + g",{...d,y:y.map(v=>v+e*(r.u()-.5))},{tau:.25}),{se:"rank"}).coefficients[3]);const K=q.e??q.v.lower.toFixed(4)+" est "+q.v.estimate.toFixed(3);h[K]=(h[K]??0)+1}console.log(m===N?"new":"old",e,JSON.stringify(h))}
