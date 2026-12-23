import * as m from "../stage1/lib/rstats.mjs";
const T=[2,5,3,7],s=[0,1,1,0],start=[0,2,0,0],id=[1,1,2,3],w=[.5,3.5,1.5,1.2],F=w=>m.survfit(T,s,{start,id,weights:w});
const f=F(w),h=1e-5,n=f.surv.length;const V=Array(n).fill(0);
for(const k of [1,2,3]){const a=F(w.map((v,i)=>id[i]===k?v*(1+h):v)).surv,b=F(w.map((v,i)=>id[i]===k?v*(1-h):v)).surv;for(let i=0;i<n;i++)V[i]+=((a[i]-b[i])/(2*h))**2}
const c=[2,2,1.5,1.2],g=F(c),U=Array(n).fill(0);for(const k of [1,2,3]){const a=F(c.map((v,i)=>id[i]===k?v*(1+h):v)).surv,b=F(c.map((v,i)=>id[i]===k?v*(1-h):v)).surv;for(let i=0;i<n;i++)U[i]+=((a[i]-b[i])/(2*h))**2}
console.log("S1 varying",f.stdErr,"numeric",V.map(Math.sqrt),"surv",f.surv);console.log("S1 constant",g.stdErr,"numeric",U.map(Math.sqrt));
const t0=m.tmerge({id:[1],f:[20]},{id:[1],f:[20]},{id:"id",tstop:"f"});console.log("S3",JSON.stringify(m.tmerge(t0,{id:[1,1,1],day:[5,10,15],s:[1,1,0]},{id:"id",ops:{c:{type:"cumevent",time:"day",value:"s"},e:{type:"event",time:"day",value:"s"}}})));
