process.argv[2]="new";const {crits,crit,nm}=await import("./lk1.mjs");import {rng} from "./h.mjs";import * as m from "../lib/new.mjs";m.setWarningHandler?.(()=>{});
const s=1,r=rng(s*31);const G=6,n=30,g=[],x=[];for(let i=0;i<n;i++){g.push("g"+i%G);x.push(Math.round(r.z()*32)/16)}const b=Array.from({length:G},()=>[r.z()*r.pick([.3,1]),r.z()*r.pick([.05,.4])]);const y=x.map((v,i)=>1+.3*v+b[i%G][0]+b[i%G][1]*v+r.z()*.6);
const f=m.lmer("y~x+(x|g)",{y,x,g},{REML:false});console.log(f.fixef,f.coefTable.stdError,f.varCorr[0].sd,f.varCorr[0].corr,f.sigma,f.deviance);
console.log(JSON.stringify({y,x,g}));
const tt=[{cols:[x.map(()=>1),x],code:g}],q=rng(9);const best=v=>{let b=Infinity;for(let j=0;j<10;j++){let z=nm(t=>crit({y:y.map((u,i)=>u-v*x[i])},x.map(()=>[1]),tt,t,false),Array.from({length:3},()=>q.z()*q.pick([.1,.4,1,3])),.3,900);z=nm(t=>crit({y:y.map((u,i)=>u-v*x[i])},x.map(()=>[1]),tt,t,false),z.x,.05,900);b=Math.min(b,z.f)}return b-f.deviance};
for(const v of [-0.0296589,.2,.3,.4,.5,.6,.7,.8,1,1.5])console.log(v,best(v));
