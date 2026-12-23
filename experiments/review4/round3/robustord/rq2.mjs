import {N,M,O,rng,run} from "./h.mjs";
const lim=(m,f,d,o,lv)=>{const q=run(()=>m.rqSummary(m.rq(f,d,o),{se:"rank"}));return q.e?q:q.v.coefficients.flatMap(c=>[c.lower,c.upper])};
const near=(a,b,t=1e-4)=>a===b||Math.abs(a-b)<=t*(1+Math.abs(a));
let cnt={},t0=Date.now();const c=k=>cnt[k]=(cnt[k]??0)+1;let shown=0;
for(let s=1;s<=400&&Date.now()-t0<55000;s++){const r=rng(s+1000),n=r.int(10,40),lev=r.pick([4,7,12]);
const x=Array.from({length:n},()=>r.int(0,lev)),z=Array.from({length:n},()=>r.int(1,5)),g=Array.from({length:n},()=>r.pick(["a","b","c"])),w=Array.from({length:n},()=>r.pick([1,2,.5,3]));
const y=x.map((v,i)=>Math.round(3+v+.3*z[i]+2*r.z()));const d={y,x,z,g,w};const f=r.pick(["y ~ x","y ~ x + z","y ~ g","y ~ x + g","y ~ 0 + x","y ~ x * z"]);const o={tau:r.pick([.5,.25,.75,.1,.37]),...(r.u()<.35?{weights:w}:{})};
const lab=`${s} ${f} tau${o.tau} n${n}${o.weights?" w":""}`;
const L=lim(N,f,d,o);if(L.e){c("err");if(shown++<20)console.log("ERR",lab,L.e,"old",JSON.stringify(lim(O,f,d,o)).slice(0,100));continue}
c("n");
// permutation
const p=y.map((_,i)=>i).sort(()=>r.u()-.5),pd={};for(const k in d)pd[k]=p.map(i=>d[k][i]);const op={...o,...(o.weights?{weights:pd.w}:{})};
const fit=N.rq(f,d,o),fitp=N.rq(f,pd,op);const same=Object.values(fit.coefficients).every((v,i)=>near(v,Object.values(fitp.coefficients)[i],1e-8));
const P=lim(N,f,pd,op);if(P.e){c("permErr");console.log("PERMERR",lab,P.e)}else if(!L.every((v,i)=>near(v,P[i],1e-7))){c(same?"permDiffSame":"permDiffNonuniq");if(same&&shown++<20)console.log("PERM",lab,L,P)}
// noise
const D=[];for(let k=0;k<25;k++){const q=lim(N,f,{...d,y:y.map(v=>v+1e-6*(r.u()-.5))},o);if(!q.e)D.push(q)}
if(!D.length)continue;
L.forEach((v,i)=>{const a=D.map(q=>q[i]).sort((a,b)=>a-b);c("lims");const q=a.filter(b=>near(b,v)).length/a.length;if(q===0){c("never");if(shown++<20)console.log("NEVER",lab,"lim",i,v,"noise",a[0],a[a.length>>1],a.at(-1),"uniq",same)}else if(!near(v,a[a.length>>1]))c("notmedian")});
}
console.log(cnt,Date.now()-t0)
