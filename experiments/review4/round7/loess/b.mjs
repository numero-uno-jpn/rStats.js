import {old,mid,nw,seed,u,z,gens,ref,dot} from "./lib.mjs";
seed(+process.argv[2]||7);const t0=Date.now();const cat={};let N=0;
while(Date.now()-t0<48000){for(const g in gens)for(const n of [8,12,20,40,100]){N++;const span=[.2,.3,.5,.667,.75,1,1.5][Math.floor(7*u())],degree=Math.floor(3*u()),family=u()<.5?"gaussian":"symmetric";
const x=gens[g](n),y=x.map(v=>50+Math.sin(v)+z()),o={span,degree,family};if(new Set(x).size<2)continue;
let a,b,m;try{a=old.loess(x,y,o);b=nw.loess(x,y,o)}catch(e){continue}
const R=Math.max(...y)-Math.min(...y);const nan=b.fitted.some(v=>v!==v);const sw=b.surface==="direct",unc=b.warnings.some(s=>/uncertain/.test(s));
const d=Math.max(...a.fitted.map((v,i)=>Math.abs(v-b.fitted[i])))/R;
if(d<1e-6&&!sw&&!unc&&!nan)continue;m=mid.loess(x,y,o);
// error against own local fit with own final weights
const w=b.loessState.robust,wo=a.loessState.robust;
const err=(f,W)=>Math.max(...x.map((v,i)=>Math.abs(f.fitted[i]-dot(ref(x,v,span,degree,W),y))))/R;
const eo=err(a,wo),en=err(b,w);
const k=[family,nan?"nan":"",sw?"sw":"",unc?"unc":"",d<1e-6?"same":en<=eo?"closer":"farther",n].join("|");
(cat[k]??=[]).push({g,n,span,degree,d:+d.toFixed(3),eo:+eo.toFixed(3),en:+en.toFixed(3),x,y});
}}
console.log(N);import {writeFileSync} from "fs";writeFileSync("b.json",JSON.stringify(cat));
for(const k of Object.keys(cat).sort()){const c=cat[k];console.log(k,c.length,c.slice(0,3).map(e=>`${e.g} s${e.span} d${e.degree} d=${e.d} eo=${e.eo} en=${e.en}`).join("; "))}
