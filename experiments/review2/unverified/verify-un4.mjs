import * as m from "../stage1/lib/rstats.mjs";
const t=[2,3,5,6,7,9],s=[1,1,0,1,1,0],w=[1.5,.7,1.2,.9,1.1,.6];
for(const ctype of [1,2]){const r=m.survfit(t,s,{weights:w,ctype});console.log("N2 ctype",ctype,"surv",r.surv.map(v=>+v.toFixed(4)).join(),"se",r.stdErr.map(v=>+v.toFixed(4)).join(),"lower",r.lower.map(v=>+v.toFixed(4)).join())}
const S0=m.survfit(t,s,{weights:w}).surv;let v=S0.map(()=>0);for(let i=0;i<6;i++){const h=1e-5,q=w.slice();q[i]+=h;const a=m.survfit(t,s,{weights:q}).surv;v=v.map((x,k)=>x+(w[i]*(a[k]-S0[k])/h)**2)}console.log("numeric IJ se of S",v.map(x=>+Math.sqrt(x).toFixed(4)).join());
