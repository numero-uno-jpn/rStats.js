import {N,M,O,rng,run} from "./h.mjs";
const gen=s=>{const r=rng(s+300),n=r.int(60,150);const X=Array.from({length:n},()=>r.int(0,30)/10),z=X.map(()=>r.z()),g=X.map(()=>r.pick(["a","b","c"])),h=X.map(()=>r.pick(["u","v"])),w=X.map(()=>r.pick([1,2,3]));
const y=X.map((v,i)=>{const u=r.u();const e=1.5*v-.35*v*v+.4*z[i]*v+(g[i]=="b"?.5:0)+(h[i]=="v"?1:.7)*Math.log(u/(1-u));return "L"+(1+[0,1.3,2.5].filter(c=>e>c).length)});return {X,z,g,h,w,y}};
const J=[[29,"y ~ x * g",{link:"probit",threshold:"equidistant"},1.7e9,86400],[6,"y ~ g * x + I(x^2)",{link:"probit"},1.7e9,86400],[22,"y ~ g * x + I(x^2)",{link:"cloglog",scale:"~ x"},1990,1]];
const [s,f,o,o0,u]=J[+process.argv[2]];const {X,...d}=gen(s);d.x=X.map(v=>o0+u*v);const m={o:O,m:M,n:N}[process.argv[3]];const F=run(()=>m.clm(f,d,o));if(F.e){console.log(s,process.argv[3],"FIT",F.e);process.exit()}
let tot=0;for(const p of ["x","gb","gc",f.includes("^")?"I(x^2)":"x:gb",...(o.scale?["sca.x"]:[])]){const t=performance.now();const q=run(()=>m.clmConfint(F.v,{parm:[p]}));console.log(s,process.argv[3],p,q.e??JSON.stringify(q.v.values),q.v?.warnings.join()??"",(performance.now()-t)|0,"ms")}
