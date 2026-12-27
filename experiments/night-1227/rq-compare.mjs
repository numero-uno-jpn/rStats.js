import * as A from "../n6/fixed.mjs"; import * as B from "../n7/fixed.mjs"; import { writeFileSync } from "node:fs";
let u=77;const r=()=>(u=(Math.imul(u,1664525)+1013904223)>>>0)/2**32,z=()=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r());
const c={same:0,sameError:0,nowFits:0,DIFFERENT:0,stillError:{}},R=[];const T=Date.now();
while(Date.now()-T<25000){const n=10+Math.floor(r()*300),p=1+Math.floor(r()*12),k=[0,1,2][Math.floor(r()*3)],f=v=>k===2?v:Math.round(v*10**k)/10**k;if(n<p+3)continue;
 const names=Array.from({length:p},(_,j)=>"x"+j),d={};for(const q of names)d[q]=Array.from({length:n},()=>f(z()*3));d.y=Array.from({length:n},(_,i)=>f(names.reduce((s,q)=>s+d[q][i]*.3,0)+z()*2));
 const tau=[.1,.25,.5,.9][Math.floor(r()*4)],go=M=>{try{const g=M.rq("y ~ "+names.join(" + "),d,{tau});return{b:g.coefficients,rho:g.rho}}catch(e){return e.message}};
 const a=go(A),b=go(B);if(typeof b==="string"){if(a===b)c.sameError++;c.stillError[b]=(c.stillError[b]??0)+1}else if(typeof a==="string"){c.nowFits++;if(R.length<30)R.push({d,tau,rho:b.rho,names})}else JSON.stringify(a)===JSON.stringify(b)?c.same++:c.DIFFERENT++}
console.log(c);
const v=a=>"c("+a.join(",")+")";writeFileSync(new URL("rq4.R",import.meta.url),"suppressMessages(library(quantreg))\n"+R.map((q,i)=>`d <- data.frame(${q.names.concat("y").map(k=>`${k}=${v(q.d[k])}`).join(",\n")})\ncat(${i}, format(suppressWarnings(rq(y ~ ., data = d, tau = ${q.tau}))$rho, digits = 15), ${q.rho}, "\\n")`).join("\n")+"\n");
