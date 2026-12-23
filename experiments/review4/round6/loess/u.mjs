export * as N from "../lib/new.mjs"; export * as O from "../lib/old.mjs"; export * as M from "../lib/mid.mjs";
export function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const nor=r=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(6.283185307*r());
// exact local LS, one predictor; returns row & growth, undefined if rank deficient (distinct x count <= deg)
export function direct(x,w,x0,span,deg){const n=x.length;const d=x.map(v=>Math.abs(v-x0));let h;
 if(span<=1)h=d.slice().sort((a,b)=>a-b)[Math.max(0,Math.floor(n*span+1e-5)-1)];else h=Math.max(...d)*span;
 const k=d.map((v,i)=>h>0?(v<h*(1-1e-12)?(1-(v/h)**3)**3*w[i]:0):(v===0?w[i]:0));
 const ix=[];k.forEach((v,i)=>{if(v>0)ix.push(i)});const dis=new Set(ix.map(i=>x[i])).size;if(!ix.length)return null;
 const g=Math.min(deg,dis-1);const W=ix.reduce((a,i)=>a+k[i],0),mu=ix.reduce((a,i)=>a+k[i]*x[i],0)/W,sc=Math.max(...ix.map(i=>Math.abs(x[i]-mu)))||1;
 const Q=[],e=[];const at=(x0-mu)/sc;
 for(let j=0;j<=g;j++){let q=ix.map(i=>((x[i]-mu)/sc)**j),v=at**j;for(let p=0;p<3;p++)Q.forEach((b,a)=>{let t=0;b.forEach((bv,r)=>t+=k[ix[r]]*bv*q[r]);q=q.map((c,r)=>c-t*b[r]);v-=t*e[a]});
  let nn=0;q.forEach((c,r)=>nn+=k[ix[r]]*c*c);nn=Math.sqrt(nn);Q.push(q.map(c=>c/nn));e.push(v/nn)}
 const row=new Array(n).fill(0);ix.forEach((i,r)=>{let s=0;Q.forEach((b,a)=>s+=b[r]*e[a]);row[i]=s*k[i]});
 return{row,g,full:g===deg,growth:row.reduce((a,v)=>a+Math.abs(v),0)}}
export const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
export const kinds={unif:(r)=>r()*10,norm:(r)=>50+10*nor(r),exp:r=>-Math.log(1-r())*5,lnorm:r=>Math.exp(nor(r)),lnorm2:r=>Math.exp(2*nor(r)),
 int10:r=>Math.floor(r()*10),int30:r=>Math.floor(r()*30),age:r=>18+Math.floor(r()*60),dose:r=>[1,2,4,8,16][Math.floor(r()*5)],dose4:r=>[0,10,50,100][Math.floor(r()*4)],
 dosej:r=>[1,2,4,8,16][Math.floor(r()*5)]*(1+.01*nor(r)),likert:r=>1+Math.floor(r()*5),half:r=>Math.round(nor(r)*4)/2+20,two:r=>r()<.5?nor(r):20+nor(r),
 three:r=>[0,10,30][Math.floor(r()*3)]+nor(r)*.5,out:r=>r()<.03?100+10*r():nor(r)*2,zero:r=>r()<.4?0:-Math.log(1-r())*3,round:r=>Math.round((-Math.log(1-r())*50)/10)*10,
 visits:r=>[0,7,14,28,56,84][Math.floor(r()*6)]+Math.round(nor(r)*1.5),year:r=>2000+Math.floor(r()*20)+[0,.25,.5,.75][Math.floor(r()*4)],pois:r=>{let k=0,p=r();while(p>.05){p*=r();k++}return k},
 logspace:r=>10**Math.round(r()*6-3),count:r=>Math.floor(Math.exp(1.2*nor(r)+1)),spike:r=>r()<.7?5:r()*10};
