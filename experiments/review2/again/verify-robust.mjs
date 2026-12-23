import * as m from "../stage1/lib/rstats.mjs";
let q=5;const u=()=>{q=(Math.imul(q,1664525)+1013904223)>>>0;return(q+.5)/2**32};
const x=Array.from({length:30},()=>10*u()),y=x.map(v=>1+1.1*v+(u()-.5)*(1+v*.3));
for(const k of [1,1e-8,1e-9,1e-10,1e-12]){try{const r=m.rqSummary(m.rq("y~x",{x,y:y.map(v=>v*k)},{tau:.25}),{se:"rank"});const s=Array.isArray(r)?r[0]:r;console.log("3 y*",k,JSON.stringify((s.coefficients??s.table??s)).slice(0,260))}catch(e){console.log("3 y*",k,e.message)}}
const t=[1,2,3,5,8,12,16,20,30,40],Y=t.map(v=>500*Math.exp(-.08*v)+20+6*(u()-.5));
for(const p of [[1,1,1],[1000,1e-4,1]]){const f=m.mle(({a,k,c})=>t.reduce((s,v,i)=>s+.5*((Y[i]-a*Math.exp(-k*v)-c)/3)**2,0),{start:{a:480,k:.07,c:15},control:{parscale:p,maxit:1000}});console.log("4 parscale",p,"min",f.min,JSON.stringify(m.mleConfint(f)).slice(0,300))}
