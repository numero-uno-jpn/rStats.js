import { writeFileSync } from "node:fs";
const T=process.env.T,A=await import(`${T}/r1521.mjs`),B=await import(`${T}/next.mjs`);let z=12345;const u=()=>{z=(z*1103515245+12345)%2147483648;return z/2147483648};const r1=(v,d)=>+v.toFixed(d);
const links=[["poisson","log"],["binomial","logit"],["binomial","probit"],["binomial","cloglog"]];const rows=[];const sum={};
for(let k=0;k<800;k++){const sep=k%2===0,[fam,link]=links[(k>>1)%4],n=sep?8+Math.floor(u()*8):15+Math.floor(u()*25);const g=Array.from({length:n},()=>"abc"[Math.floor(u()*3)]);
const x1=g.map(()=>r1((sep?1:1e5)+(u()-.5)*(sep?1:8),sep?2:1)),x2=g.map(()=>sep?1+Math.floor(u()*3):r1(1e5+(u()-.5)*8,1));if(sep&&k%4===0)x1[0]+=1e4;
const x3=x1.map((v,i)=>x2[i]-v),y=g.map((h,i)=>{const p=u();return fam==="poisson"?(sep&&h==="a"?0:Math.floor(p*(sep?2:12))):(sep&&h==="a"?0:p<.5?1:0)});if(new Set(y).size<2||new Set(g).size<3)continue;
const d={x1,x2,x3,g,y},f=sep?"y ~ x1 + x2 + g":"y ~ x1 + x2 + x3 + g",o={};for(const [nm,L] of [["a",A],["b",B]]){try{const m=L.glm(f,d,{family:fam,link});const t=L.glmAnova(m).table;o[nm]=[m.rank,m.dfResidual,m.deviance,m.converged?1:0,...t.slice(1).map(r=>r[0])]}catch(e){o[nm]=String(e).slice(0,60)}}
rows.push({k,f,fam,link,d,o})}
writeFileSync(`${T}/tg.json`,JSON.stringify(rows.map(r=>({k:r.k,sep:r.k%2===0,link:r.link,o:r.o}))));
const v=(a)=>typeof a[0]==="string"?`c(${a.map(s=>`"${s}"`).join(",")})`:`c(${a.map(q=>Number.isInteger(q)?q:q.toPrecision(17)).join(",")})`;
writeFileSync(`${T}/tg.R`,"options(warn = -1)\n"+rows.map(r=>`f <- glm(${r.f}, data = data.frame(x1 = ${v(r.d.x1)}, x2 = ${v(r.d.x2)}, x3 = ${v(r.d.x3)}, g = ${v(r.d.g)}, y = ${v(r.d.y)}), family = ${r.fam}("${r.link}")); cat(${r.k}, f$rank, f$df.residual, format(f$deviance, digits = 12), as.integer(f$converged), anova(f)$Df[-1], "\\n")`).map(l=>`try({ ${l} }, silent = TRUE)`).join("\n")+"\n");
