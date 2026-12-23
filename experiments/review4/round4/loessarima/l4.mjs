import {M,rng,st} from "./h.mjs";
// smooth truth, small noise; new vs old at DATA points where old is near truth, interpolate; realistic designs
const des={dose10:(n,r)=>Array.from({length:n},(_,i)=>[.001,.01,.1,1,10,100][i%6]),dose3:(n,r)=>Array.from({length:n},(_,i)=>[0,.1,.3,1,3,10,30,100,300,1000][i%10]),
logn15:(n,r)=>Array.from({length:n},()=>Math.exp(1.5*r.z())),logn2:(n,r)=>Array.from({length:n},()=>Math.exp(2*r.z())),logn25:(n,r)=>Array.from({length:n},()=>Math.exp(2.5*r.z())),pareto:(n,r)=>Array.from({length:n},()=>1/r.u()),
days:(n,r)=>Array.from({length:n},(_,i)=>i<n*.8?i%Math.ceil(n*.4)+1:365+i%5),hours:(n,r)=>Array.from({length:n},(_,i)=>i%2?r.u()*3:24*30+r.u()*3)};
for(const [k,g] of Object.entries(des))for(const degree of [1,2]){let tot=0,ds=0,wn=0,wo=0,ex=[];
 for(let s=1;s<=120;s++){const r=rng(s*7+degree);const n=30+Math.floor(r.u()*120);const x=g(n,r);const f=v=>20+10*Math.log(v+.05);const span=[.1,.2,.3,.5,.75][s%5];const y=x.map(v=>f(v)+.3*r.z());
  const a=M.old.loess(x,y,{span,degree,statistics:"none"}).fitted,b=M.new.loess(x,y,{span,degree,statistics:"none"}).fitted;tot++;
  let D=0,at=-1;const ra=Math.sqrt(a.reduce((t,v,i)=>t+(v-f(x[i]))**2,0)/n),rb=Math.sqrt(b.reduce((t,v,i)=>t+(v-f(x[i]))**2,0)/n);
  a.forEach((v,i)=>{const q=Math.abs(b[i]-f(x[i]))-Math.abs(v-f(x[i]));if(q>D){D=q;at=i}});
  if(a.some((v,i)=>Math.abs(v-b[i])>1e-6))ds++;if(D>2){wn++;ex.push([s,n,span,x[at],"truth",f(x[at]),"old",a[at],"new",b[at],"rms",ra,rb])}}
 console.log(k,degree,"sets",tot,"changed",ds,"new worse by >2 at a data point",wn);ex.sort((p,q)=>Math.abs(q[8]-q[4])-Math.abs(p[8]-p[4])).slice(0,3).forEach(e=>console.log("   ",st(e)))}
