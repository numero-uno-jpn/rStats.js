// prof0.mjs lib s0 s1 kinds: the profile of a standard deviation near 0 is near that at 0
import {set} from "./sets.mjs";const [lib,s0,s1,kinds="0,1",mul="13"]=process.argv.slice(2);const L=await import("./"+lib+".mjs");let n=0,bad=0;const t0=Date.now();
for(let s=+s0;s<+s1&&Date.now()-t0<50000;s++){const {F,d,what,opt}=set(s,kinds.split(",").map(Number),+mul);let f;try{f=L.lmer(F,d,{REML:false})}catch{continue}
 const st=L.S.mixedModelStructure(F,d);const sig=f.sigma;let row=[];st.terms.forEach((t,k)=>t.columns.forEach((_,c)=>row.push([k,c])));const sds=f.varCorr.flatMap(v=>v.sd);
 row.forEach(([term,r],i)=>{const unit=L.P.sizeOf(st,term,r,sig);const scale=sds[i]>1e-6*unit?sds[i]:unit;const p=L.P.lmerProfile(st,f.theta,sig,{kind:"sd",term,row:r},scale);const v=[0,1e-5,1e-4,1e-3,1e-2,.05,.2].map(c=>p(c*scale,false));n++;
  if(v.slice(1,4).some(x=>Math.abs(x-v[0])>0.01)||v.slice(4).some((x,i)=>x>Math.max(v[0],f.deviance)+.5+3*i)){bad++;console.log(s,F,what,"row",r,"sd",sds[i].toPrecision(3),"unit",unit.toPrecision(3),"dev",f.deviance.toFixed(3),v.map(x=>(x-v[0]).toFixed(3)).join(" "));}});}
console.log(lib,"profiles",n,"bad",bad,Date.now()-t0);
