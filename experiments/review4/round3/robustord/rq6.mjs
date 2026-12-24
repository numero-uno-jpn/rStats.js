import {rng} from "./h.mjs";import fs from "fs";
const m=await import("./dbg.mjs");m.setWarningHandler?.(()=>{});
const src=fs.readFileSync("rq5.mjs","utf8");const d=eval("("+src.match(/const d=(\{.*?\});/)[1]+")");
const tau=.25,c=d.g.map(v=>+(v=="c")),b2=d.g.map(v=>+(v=="b"));const n=28;
const r0=rng(5);const l=m.lm("c ~ x + g",{c,x:d.x,g:b2});const r=l.residuals;const scale=Math.sqrt(tau*(1-tau)*r.reduce((s,v)=>s+v*v,0));
const V=(y)=>{const X=d.x.map((x,i)=>[1,x,b2[i]]);const f=m.rq("y ~ x + g",{y,x:d.x,g:b2},{tau});const k=Object.values(f.coefficients);return y.reduce((L,v,q)=>{const e=v-k[0]-k[1]*X[q][1]-k[2]*X[q][2];return L+e*(tau-(e<0?1:0))},0)};
for(let k=0;k<8;k++){const y=d.y.map(v=>v+1e-2*(r0.u()-.5));
const lv=[];let p=null;for(const [lo,hi] of [[-.9,-1.1],[-2.95,-3.05]]){p=null;let h=(hi-lo)/60;for(let i=0;i<60;i++){const b=lo+i*h;const t=(V(y.map((v,i)=>v-(b+h)*c[i]))-V(y.map((v,i)=>v-b*c[i])))/(-h)/scale;if(p===null||Math.abs(t-p)>1e-3)lv.push(b.toFixed(3)+":"+t.toFixed(3));p=t}}
const ev=[];globalThis.DBG=(...a)=>{ev.push(a[0]=="ev"&&a[1]==3?`${a[6].toFixed(4)}(${a[9].toFixed(3)})`:a[0]=="tie"?a[1]:a[0]=="found"?"found"+a[3]:"")};
const q=m.rqSummary(m.rq("y ~ x + g",{...d,y},{tau}),{se:"rank"}).coefficients[3];
console.log(k,q.lower.toFixed(4),"V:",lv.join(" "),"\n    ev",ev.filter(Boolean).join(" "))}
