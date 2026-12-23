import {readFileSync} from "node:fs";
const L=await import("/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/lib/now.mjs");const cnt={};let ok=0,cl=0;const ex=[];
for(const e of JSON.parse(readFileSync("be.json"))){const c=e.c,a=c.args,er=Object.values(e.now)[0].error.slice(0,70)+" || "+Object.values(e.r)[0].error.slice(0,50);const k=a.family+" "+a.link+": "+er;cnt[k]=(cnt[k]??0)+1;
 if(a.link!=="inverse")continue;const d={...c.frames.d};const f="y ~ "+a.terms.join(" + ");const o={family:"Gamma",link:"inverse",...(a.weights?{weights:"w"}:{})};
 try{const m=L.lm(f,d,a.weights?{weights:"w"}:{});const y=d.y.filter(v=>v!==null),mu=y.reduce((p,q)=>p+q)/y.length;const fit=L.glm(f,d,{...o,start:m.coefNames.map((n,i)=>i?0:1/mu),maxit:200});ok++;if(fit.converged){cl++;ex.push([c.id,c.quirks.join("/"),(fit.deviance).toPrecision(6),fit.warnings.length])}}catch(q){cnt["start failed: "+q.message.slice(0,60)]=(cnt["start failed: "+q.message.slice(0,60)]??0)+1}}
console.log(cnt,"with start = intercept only: fits",ok,"converged",cl,ex.slice(0,12));
