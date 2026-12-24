// truth.mjs out s0 s1 mul kinds big: the lowest minimum by a wide multistart (criterion of the library), OUT mostly
import {set} from "./sets.mjs";import {writeFileSync} from "fs";
const [out,s0,s1,mul,kinds,big="0"]=process.argv.slice(2);const L=await import("./base.mjs");const t0=Date.now();const res=[];let s;
for(s=+s0;s<+s1&&Date.now()-t0<85000;s++){const {F,d,opt,what,r}=set(s,kinds.split(",").map(Number),+mul,+big);delete opt.weights;if(what==="plain"&&s%4)continue;try{L.lmer(F,d,opt)}catch{continue}
 const st=L.S.mixedModelStructure(F,d);const n=L.G.normalised(st);const c=L.G.criterionOf(n.structure,opt.REML);const k=st.theta.length;let best={f:Infinity};
 for(let j=0;j<40+20*k;j++){const e=10**(r.u()*3.5-.8);const q=L.G.descend(c,Array.from({length:k},()=>e*r.z()*(r.u()<.25?0:1)*Math.exp(r.z())),[],x=>x);if(q&&q.f<best.f&&Math.max(...q.theta.map(Math.abs))<3e3)best=q;}
 res.push({s,mul:+mul,kinds,big:+big,what,best:best.f,th:best.theta.map(v=>+v.toPrecision(3))});}
writeFileSync(out,JSON.stringify(res));console.log(out,res.length,"last",s,Date.now()-t0);
