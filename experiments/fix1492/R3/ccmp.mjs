// ccmp.mjs s0 s1: fits and limits of confintLmer before (base) and now, and where they differ
import {set} from "./sets.mjs";const [s0,s1]=process.argv.slice(2);const A=await import("./base.mjs"),B=await import("./b5.mjs");const t0=Date.now();let n=0,ta=0,tb=0;
for(let s=+s0;s<+s1&&Date.now()-t0<55000;s++){const {F,d,opt,what}=set(s,undefined,19);if(F.includes("(1 | h)")&&s%3)continue;let a,b,fa,fb;try{fa=A.lmer(F,d,opt);fb=B.lmer(F,d,opt);}catch{continue}
 let t=Date.now();a=A.confintLmer(fa);ta+=Date.now()-t;t=Date.now();b=B.confintLmer(fb);const ms=Date.now()-t;tb+=ms;n++;const same=(u,v)=>Object.is(u,v)||Math.abs(u-v)<=2e-4*Math.max(Math.abs(u),Math.abs(v),1e-3);
 const out=a.names.flatMap((m,i)=>[["lo",a.lower[i],b.lower[i]],["up",a.upper[i],b.upper[i]]].filter(([,u,v])=>!same(u,v)).map(([k,u,v])=>m+k+" "+u.toPrecision(5)+">"+v.toPrecision(5)));if(out.length||ms>15000)console.log(s,F,what,"dev",(A.logLik?.(fa)??fa.logLik).toString().slice(0,9),fb.logLik.toString().slice(0,9),ms+"ms",a.warnings.length,b.warnings.length,out.join(" "));}
console.log(n,"sets; ms before",ta,"now",tb);
