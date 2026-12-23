process.env.N="0";process.argv[2]="new";const {crits,crit,nm,terms,xmat}=await import("./lk1.mjs");const {gen}=await import("./lm3.mjs");import {rng} from "./h.mjs";
const s=+process.env.SEED;const d=gen(s);d.o??=null;const X=xmat(d,d.x),tt=terms(d,d.x),k=tt.reduce((a,t)=>a+t.cols.length*(t.cols.length+1)/2,0);const r=rng(s);
const best=(f,N=8)=>{let b=Infinity;for(let j=0;j<N;j++){let q=nm(f,Array.from({length:k},()=>r.z()*r.pick([.1,.4,1,3])),.3,1500);q=nm(f,q.x,.05,1500);b=Math.min(b,q.f)}return b};
const d0=best(t=>crit(d,X,tt,t,false));console.log("ML dev",d0);
for(const v of process.env.SIG.split(" ").map(Number))console.log("sigma",v,"delta",best(t=>crits(d,X,tt,t,v))-d0);
for(const v of (process.env.BETA||"").split(" ").filter(Boolean).map(Number)){const dd={...d,y:d.y.map((y,i)=>y-v)};console.log("intercept",v,best(t=>crit(dd,X.map(q=>q.slice(1)),tt,t,false))-d0)}
