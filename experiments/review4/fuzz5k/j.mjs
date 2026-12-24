import {readFileSync} from "node:fs";
const F="/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/";const L=await import(F+"lib/"+(process.argv[2]??"now")+".mjs");
const c=JSON.parse(readFileSync("k2.json")).find(e=>e.c.id==="coxph#1986").c,d=c.frames.d;
const show=(l,f)=>console.log(l,f.coefNames.map((n,i)=>n+" "+f.coefficients[i].toPrecision(6)+" ("+f.se[i].toPrecision(4)+")").join(", "),f.loglik,"score",f.sctest.statistic,"wald",f.waldtest.statistic,f.warnings);
show("raw",L.coxph("Surv(time, status) ~ x1 + g + g:x1",d));
for(const o of [1900,2000,2005]) show("-"+o,L.coxph("Surv(time, status) ~ x1 + g + g:x1",{...d,x1:d.x1.map(v=>v-o)}));
