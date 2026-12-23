// S4: minimum of lmer's criterion for x times u; node s4.mjs FROM TO bundle  (sets of 12-24 rows, several terms)
import {make,xmat} from "./lm1s.mjs";import {attempt} from "./h.mjs";
const [,,L,from,to,ms]=process.argv;const m=await import("../lib/"+L+".mjs");m.setWarningHandler?.(()=>{});
const only=process.env.SEEDS?.split(" ").map(Number);
const res=["(x|g)+(x|h)","(x|g)+(1|h)","(x|g)+(1|g:h)","(x+z|g)","(x|g)","(0+x|g)+(1|g)"];let c=0,bad=[],err=0;const T=Date.now();
const nxs={"x":1,"x+z":1,"x*z":2,"x+f":1,"x*f":3,"1":0};
for(let s=+from;s<=+to&&Date.now()-T<+(ms||50000);s++){if(only&&!only.includes(s))continue;const d=make(s);if(!process.env.OWN)d.re=res[s%6];else if(!/[|]/.test(d.re)||/^\(1/.test(d.re))continue;c++;const v=[1,1.4,.7,3,1000].map(u=>attempt(()=>{const x=d.x.map(v=>v*u);const f=m.lmer("y~"+d.fx+"+"+(d.o?"offset(o)+":"")+d.re,{y:d.y,x,z:d.z,g:d.g,h:d.h,f:d.f,...(d.w?{w:d.w}:{}),...(d.o?{o:d.o}:{})},{REML:d.reml,...(d.w?{weights:"w"}:{})});return (d.reml?f.REMLcrit-2*f.fixefNames.filter(n=>/^x|:x|x:/.test(n)).length*Math.log(u):f.deviance)}));
 const k=v.map(a=>typeof a==="string"?-Infinity:a);const lo=Math.min(...k);if(k.some(a=>a>lo+1e-4)){bad.push(s);if(process.env.V)console.log(s,d.fx,d.re,"n"+d.n,v.map(a=>typeof a==="string"?a.slice(0,18):a.toFixed(4)).join(" | "))}}
console.log(L,"sets",c,"differ",bad.length,bad.join(" "),((Date.now()-T)/c).toFixed(1),"ms a set");
