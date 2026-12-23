import {L,run,rng,norm,J,S,strip} from "./h.mjs";
const pv=q=>typeof q==="string"?q:[q.statistic,q.pValue,q.estimate,...(q.confInt??[])];
const near=(a,b,tol)=>{if(typeof a==="string"||typeof b==="string")return a===b;return a.length===b.length&&a.every((v,i)=>v===b[i]||(Number.isNaN(v)&&Number.isNaN(b[i]))||Math.abs(v-b[i])<=tol*(1+Math.abs(b[i])))};
for(const v of ["new","mid","old"]){const m=L[v];const bad={},ex={};const note=(k,a,b,x,y)=>{bad[k]=(bad[k]??0)+1;(ex[k]??=[]).length<2&&ex[k].push(J([a,b,x,y]))};
 const r=rng(33);
 for(let it=0;it<250;it++){const n=5+Math.floor(r()*11),n2=5+Math.floor(r()*11);const ties=r()<.6;const pos=r()<.5;const k=ties?12:4000;
  const g=(s)=>Math.round(norm(r)*k*s/2)+(pos?k*3:0);const sc=.5+r()*2;let x=Array.from({length:n},()=>g(1)),y=Array.from({length:n2},()=>g(sc));if(pos){x=x.map(Math.abs);y=y.map(Math.abs)}
  for(const alternative of ["two.sided","less","greater"])for(const exact of [undefined,false]){
   const o={confInt:true,alternative,...(exact===undefined?{}:{exact})};const f=(a,b)=>run(()=>pv(m.ansariTest(a,b,o)));const ref=f(x,y);
   for(const [nm,t] of [["/10",z=>z/10],["*.1",z=>z*.1],["*1e6",z=>z*1e6],["*1e-6",z=>z*1e-6],["/3",z=>z/3]]){const a=f(x.map(t),y.map(t));if(!near(a,ref,3e-3))note(`ans ${alternative} ex${exact} ${nm}`,a,ref,x,y)}
   if(alternative==="two.sided"){const a=f(y,x);if(typeof a!=="string"&&typeof ref!=="string"){const inv=[1/a[2],1/a[4],1/a[3]];if(!near(inv,ref.slice(2),2e-2))note(`ans swap ex${exact} ties${ties} pos${pos}`,inv,ref.slice(2),x,y)}
    // brute: AB statistic with x/est vs y near its mean
   }
   const w=(a,b,p)=>run(()=>pv(m.wilcoxTest(a,b,{...o,...p})));
   for(const p of [{},{paired:true},{mu:2}]){const X=p.paired?x.slice(0,Math.min(n,n2)):x,Y=p.paired?y.slice(0,Math.min(n,n2)):y;const R=w(X,Y,p);
    for(const [nm,s,b] of [["/10",.1,0],["1e12",.1,1e12],["5e12",.1,5e12],["1e-6",1e-6,0]]){const t=z=>b+(nm==="1e-6"?z*1e-6:z/10);const a=w(X.map(t),Y.map(t),p.mu?{mu:p.mu*s}:p);if(typeof a!=="string"){const c=[a[0],a[1],...a.slice(2).map(z=>z/s)];if(!near(c,R,b?5e-2:6e-3))note(`wil ${JSON.stringify(p)} ex${exact} ${nm} ties${ties}`,c,R,X,Y)}else if(a!==R)note(`wil ERR ${nm}`,a,R,X,Y)}}
  }}
 console.log(v,bad);if(v==="new")for(const k in ex)for(const e of ex[k])console.log(k,e.slice(0,420))}
