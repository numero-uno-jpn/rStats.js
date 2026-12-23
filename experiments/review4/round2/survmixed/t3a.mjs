import {rng,attempt} from "./h.mjs";import {writeSync} from "node:fs";
const M={};for(const L of ["new","old"]){M[L]=await import("../lib/"+L+".mjs");M[L].setWarningHandler?.(()=>{})}
const T0=Date.now();const cnt={};
for(let s=1;Date.now()-T0<45000;s++){const r=rng(s+8000);const G=10,n=G*r.pick([5,8]);const kind=r.pick(["plain","plain","constlevel","emptycell","zerolevel","twocov"]);const g=[],x=[],w=[],f=[],h=[];for(let i=0;i<n;i++){g.push("g"+i%G);f.push(r.pick(["a","b","c"]));h.push(r.pick(["p","q"]));x.push(r.z()+1);w.push(r.z())}
 if(kind==="constlevel")f.forEach((v,i)=>{if(v==="b")x[i]=1.5});if(kind==="zerolevel")f.forEach((v,i)=>{if(v==="b")x[i]=0});if(kind==="emptycell")f.forEach((v,i)=>{if(v==="b")h[i]="p"});
 const b=Array.from({length:G},()=>r.z()*.6);const y=x.map((v,i)=>b[i%G]+.3*v+(f[i]==="b"?.4:0)+r.z()*.6);
 const fx=kind==="twocov"?r.pick(["x*f+w*f","x*w*f","x*f*h+w"]):r.pick(["x*f*h","x*f","x*f+h","f*h+x","x*h+f:h","x:f+h"]);
 const run=(L,k,A=0)=>attempt(()=>{const a=M[L].lmerAnova(M[L].lmer("y~"+fx+"+(1|g)",{y,x:x.map(v=>v*k+A),w,f,h,g}),{type:3});return a.terms.map((t,i)=>t+":"+(+a.F[i]).toPrecision(4)+"/"+a.numDF[i])});
 const ks=[1,1e-6,1e-3,1e3,1e6];const R=ks.map(k=>JSON.stringify(run("new",k))),O=JSON.stringify(run("old",1)),Os=JSON.stringify(run("old",1e-3));
 const same=R.every(v=>v===R[0]),eqOld=R[0]===O;const key=kind+" "+fx+" unit-inv:"+same+" =old:"+eqOld+" =old(x/1000):"+(R[0]===Os);cnt[key]=(cnt[key]||0)+1;if(!same&&cnt[key]===1)writeSync(1,s+" "+kind+" "+fx+"\n "+R.join("\n ")+"\n")}
for(const k of Object.keys(cnt).sort())console.log(k,cnt[k]);
