import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {R,Z,A,pick,T,near,mean,shuffle,cov} from './lib.mjs';
let bad={};const B=(k,o)=>{(bad[k]??=[]).push(o)};let c=0,t0=Date.now();
const ph=N.pnorm,phi=x=>Math.exp(-x*x/2)/Math.sqrt(2*Math.PI);
const cell=(l,u,rho)=>{const s=Math.sqrt(1-rho*rho);const n=6000,a=Math.max(l[0],-9),b=Math.min(u[0],9);if(!(a<b))return 0;const h=(b-a)/n;let t=0;for(let i=0;i<n;i++){const x=a+(i+.5)*h;const p=(l[1]-rho*x)/s,q=(u[1]-rho*x)/s;t+=phi(x)*(p>0?ph(p,{lowerTail:false})-ph(q,{lowerTail:false}):ph(q)-ph(p))}return t*h};
const ll=(tab,rc,cc,rho)=>{rc=[-Infinity,...rc,Infinity];cc=[-Infinity,...cc,Infinity];let s=0;tab.forEach((r,i)=>r.forEach((v,j)=>{if(v)s+=v*Math.log(cell([rc[i],cc[j]],[rc[i+1],cc[j+1]],rho))}));return s};
const tables=[[[50,0,0],[1,40,0],[0,0,60]],[[100,1],[1,100]],[[30,2,0],[1,30,1],[0,1,30]],[[200,0,0,1],[0,200,0,0],[0,0,200,0],[0,0,0,200]],[[1000,1,0],[0,1000,1],[1,0,1000]]];
const g=r=>[r.rho,r.stdErr??r.rhoSe??r.se,r.chisq];
for(let k=0;Date.now()-t0<45000;k++){let tab=tables[k];if(!tab){const r=2+Math.floor(R()*3),q=2+Math.floor(R()*3),rho=pick([.3,.9,.99,.999,-.97]);const m=pick([30,200,1000]);const cr=A(r-1,()=>1.5*Z()).sort((a,b)=>a-b),cq=A(q-1,()=>1.5*Z()).sort((a,b)=>a-b);tab=A(r,()=>A(q,()=>0));for(let i=0;i<m;i++){const x=Z(),y=rho*x+Math.sqrt(1-rho*rho)*Z();tab[cr.filter(v=>v<x).length][cq.filter(v=>v<y).length]++}
  tab=tab.filter(r=>r.some(v=>v));tab=tab[0].map((_,j)=>tab.map(r=>r[j])).filter(r=>r.some(v=>v));if(tab.length<2||tab[0].length<2)continue;}
 const r=T(()=>N.polychor(tab,{ML:true,stdErr:true}));if(r.err){B(r.err,tab);continue}c++;if(k===0)console.log(r);
 const tr=N.polychor(tab[0].map((_,j)=>tab.map(r=>r[j])),{ML:true,stdErr:true}),rv=N.polychor([...tab].reverse(),{ML:true,stdErr:true});
 const se=r=>Math.sqrt(r.variance?.[0]?.[0]??r.vcov?.[0]?.[0]??r.var?.[0]?.[0]??NaN);
 if(!near(r.rho,tr.rho,1e-7)||!near(se(r),se(tr),1e-5)||!near(r.chisq,tr.chisq,1e-6)&&Math.abs(r.chisq-tr.chisq)>1e-6)B('transpose',[tab,r.rho,tr.rho,se(r),se(tr),r.chisq,tr.chisq]);
 if(!near(r.rho,-rv.rho,1e-7)||!near(se(r),se(rv),1e-5))B('rev',[tab,r.rho,rv.rho,se(r),se(rv)]);
 if(!(se(r)>0)&&Math.abs(r.rho)<.9998)B('se',[tab,r.rho,se(r)]);
 if(Math.abs(r.rho)<.9995&&k<60){const f=(d)=>ll(tab,r.rowCuts,r.colCuts,r.rho+d);const h=Math.min(1e-3,(1-Math.abs(r.rho))/20);const a=f(-h),b=f(0),e=f(h);if(!(b>=a-1e-7&&b>=e-1e-7))B('not max',[tab,r.rho,a-b,e-b]);
  const n=tab.flat().reduce((x,y)=>x+y);let x2=0;tab.flat().forEach(v=>{if(v)x2+=v*Math.log(v/n)});const X=2*(x2-b);if(Math.abs(X-r.chisq)>1e-3+1e-3*Math.abs(X))B('chisq',[tab,r.chisq,X]);
  const ts=N.polychor(tab);if(typeof ts==='object'&&Math.abs(ts.rho-r.rho)>.2)B('twostep',[tab,ts.rho,r.rho])}
}
console.log(c);for(const k in bad)console.log(k,bad[k].length,JSON.stringify(bad[k].slice(0,2)).slice(0,700));
