import * as m from "../stage1/lib/rstats.mjs";
const p=(k,r)=>console.log(k,JSON.stringify({par:r.par,objective:r.objective,convergence:r.convergence,message:r.message}));
const t=[1,2,3,4,5,6];for(const s of [1,1e-3,1e-5,1e-7]){const y=t.map(v=>2*s*Math.exp(-.3*v));p("N1 y unit "+s,m.nlminb([s,.1],q=>t.reduce((a,v,i)=>a+(y[i]-q[0]*Math.exp(-q[1]*v))**2,0)))}
p("N2 wrong gradient",m.nlminb([3,3],x=>(x[0]-1)**2+(x[1]-2)**2,{gradient:x=>[-2*(x[0]-1),-2*(x[1]-2)]}));
