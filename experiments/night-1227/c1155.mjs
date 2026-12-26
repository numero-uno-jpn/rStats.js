import * as R from "../n8/fixed.mjs";import {readFileSync,writeFileSync} from "node:fs";
const {d,nd}=JSON.parse(readFileSync(new URL("cox1155.json",import.meta.url))).frames;console.log(JSON.stringify(nd));
const f=R.coxph("Surv(time, status) ~ x1 + h + x1:h",d);console.log(f.coefficients,f.names);const s=R.survfit(f,{newdata:nd});const k=[s.surv].flat();
// Efron's curve from the definition, for the first row of nd
const lv=[...new Set(d.h.filter(v=>v!=null))].sort(),ok=d.time.map((_,i)=>i).filter(i=>[d.x1[i],d.h[i],d.time[i],d.status[i]].every(v=>v!=null&&!Number.isNaN(v)));
const row=(x,h)=>{const z=lv.slice(1).map(l=>+(h===l));return[x,...z,...z.map(v=>v*x)]},lp=(x,h)=>row(x,h).reduce((a,v,j)=>a+v*(f.coefficients[j]||0),0);
const l0=lp(nd.x1[0],nd.h[0]),T=[...new Set(ok.filter(i=>d.status[i]).map(i=>d.time[i]))].sort((a,b)=>a-b);let H=0;const own=[];
for(const t of T){const e=(i)=>Math.exp(lp(d.x1[i],d.h[i])-l0),s0=ok.filter(i=>d.time[i]>=t).reduce((a,i)=>a+e(i),0),D=ok.filter(i=>d.time[i]===t&&d.status[i]),e0=D.reduce((a,i)=>a+e(i),0);D.forEach((_,m)=>H+=1/(s0-m/D.length*e0));own.push([t,Math.exp(-H)])}
console.log("definition, last:",own.slice(-4),"rows",ok.length,"events",T.length);console.log("rStats.js last:",JSON.stringify(s.surv.slice(-6)),s.time.slice(-6));
const v=a=>"c("+a.map(q=>q==null?"NA":typeof q==="string"?JSON.stringify(q):q).join(",")+")",df=o=>`data.frame(${Object.keys(o).map(k=>k+" = "+v(o[k])).join(", ")})`;
writeFileSync(new URL("c1155.R",import.meta.url),`library(survival)\nd <- ${df(d)}\nnd <- ${df(nd)}\nf <- coxph(Surv(time, status) ~ x1 + h + x1:h, d); print(coef(f), digits = 12); print(f$means)\ns <- survfit(f, newdata = nd); print(tail(cbind(s$time, s$surv), 6), digits = 9)\nd$x1 <- d$x1 - 37; nd$x1 <- nd$x1 - 37\nf <- coxph(Surv(time, status) ~ x1 + h + x1:h, d); s <- survfit(f, newdata = nd); print(tail(cbind(s$time, s$surv), 6), digits = 9)\n`);
