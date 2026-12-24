import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';import{u,z,seed}from'./util.mjs';
// 8 studies, 5 clusters, one study alone in its category (dummy d) and in its cluster
seed(5);let worst=0,cnt=0,tot=0;let first;
for(let q=0;q<1500;q++){const k=9,x=Array.from({length:k},()=>+(z()*10+40).toFixed(1)),v=x.map(()=>+(.02+.2*u()).toFixed(3)),y=x.map(()=>+(.4*z()).toFixed(2)),d=x.map((_,i)=>+(i===4)),cl=[1,1,2,2,3,4,4,5,6];
const e2=x.map(()=>+(u()*3).toFixed(1)),DD=i=>+(i===4),drop=a=>a.filter((_,i)=>i!==4);
const f=N.rmaMv(y,v,{mods:x.map((a,i)=>[a,DD(i),(a-40)**2]),sigma2:.05,random:'~ 1 | id',data:{id:x.map((_,i)=>i)}}),g=N.rmaMv(drop(y),drop(v),{mods:drop(x.map((a,i)=>[a,(a-40)**2])),sigma2:.05,random:'~ 1 | id',data:{id:drop(x.map((_,i)=>i))}});
const a=N.robustRma(f,cl,{clubSandwich:true}),b=N.robustRma(g,drop(cl),{clubSandwich:true});tot++;const e=Math.abs(a.se[1]/b.se[1]-1);if(e>1e-3){cnt++;first??={x,v,y,cl,d,a:[a.se,a.ddf],b:[b.se,b.ddf]};}worst=Math.max(worst,e)}
console.log(tot,cnt,worst,JSON.stringify(first));
