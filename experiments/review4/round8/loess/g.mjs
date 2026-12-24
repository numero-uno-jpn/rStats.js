import {L} from "./gen.mjs";const N=L.new;const sh=(n,f)=>console.log(n,f.surface,"s",f.s,"d1",f.oneDelta,"d2",f.twoDelta,"enp",f.enp,f.warnings.map(w=>w.slice(0,60)));
const x=[1,2,3,4,5,6,7,8],y=[3,1,4,1,5,9,2,6];
for(const k of ["old","mid","new"]){console.log("--",k);const l=L[k].loess;
sh("sat span .4",l(x,y,{span:.4}));sh("sat sym",l(x,y,{span:.4,family:"symmetric"}));sh("sat direct",l(x,y,{span:.4,surface:"direct"}));
sh("near-sat .5",l(x,y,{span:.5}));sh("near-sat .5 direct",l(x,y,{span:.5,surface:"direct"}));
sh("sat w",l(x,y,{span:.4,weights:[1,1e-12,1,1e12,1,1e-6,1,1]}));
sh("one dup, sat else",l([1,1,2,3,4,5,6,7],y,{span:.4}));
sh("one dup direct",l([1,1,2,3,4,5,6,7],y,{span:.4,surface:"direct"}));
sh("w huge n",l(x,y,{span:1,weights:[1,1,1,1e-14,1,1e-14,1,1e-14]}));
sh("w 1,1e-30",l(x,y,{span:1,degree:1,weights:[1,1,1e-30,1e-30,1e-30,1e-30,1e-30,1e-30]}));
sh("w 1,1e-30 direct",l(x,y,{span:1,degree:1,surface:"direct",weights:[1,1,1e-30,1e-30,1e-30,1e-30,1e-30,1e-30]}));
sh("exact y line",l(x,x.map(v=>2*v),{degree:1}));
const f=l(x,y,{span:.4}),g=l(x,y);const p=L[k].predictLoess(f,[1,2.5],{se:true});console.log(JSON.stringify(p));const a=L[k].anovaLoess(f,g);console.log("anova",a.fValue,a.pValue)}
const S=(n,s,f)=>{const t=performance.now();const q=N.loess(Array.from({length:n},(_,i)=>i),Array.from({length:n},(_,i)=>i%7),{span:s});console.log(n,s,q.s,q.oneDelta,(performance.now()-t).toFixed(0))};S(500,3/500);S(1000,3/1000);S(1000,4/1000);S(1000,.005)
