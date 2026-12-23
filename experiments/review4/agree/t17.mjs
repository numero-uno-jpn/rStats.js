import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {R,Z,A,pick,T,near,mean,shuffle,cov,sd} from './lib.mjs';
let bad={};const B=(k,o)=>{(bad[k]??=[]).push(o)};let c=0,t0=Date.now();const ph=N.pnorm;
let chi=[],df;
for(let k=0;Date.now()-t0<30000;k++){const n=pick([20,80,400]),rho=pick([0,.5,.9,.98,-.95,.999]),q=2+Math.floor(R()*4);const cr=A(q-1,()=>1.2*Z()).sort((a,b)=>a-b);const heavy=R()<.2;const x=[],y=[];for(let i=0;i<n;i++){const u=Z();x.push(heavy?Math.exp(u):u);const v=rho*u+Math.sqrt(1-rho*rho)*Z();y.push(cr.filter(t=>t<v).length+1)}
 if(new Set(y).size<2)continue;
 const f=(x,y)=>T(()=>N.polyserial(x,y,{ML:true,stdErr:true}));const r=f(x,y);if(r.err){B(r.err,[n,rho]);continue}c++;if(c===1)console.log(r);
 const r2=f(x.map(v=>v*1e-5+45),y.map(v=>v*v*7)),r3=f(x.map(v=>-v),y),r4=f(x,y.map(v=>-v));const se=r=>Math.sqrt(r.var[0][0]);
 for(const [nm,o,s] of [['unit',r2,1],['negx',r3,-1],['negy',r4,-1]])if(o.err||!near(r.rho,s*o.rho,1e-5)&&Math.abs(r.rho)>1e-6||!near(se(r),se(o),1e-3)||(nm!=='negx'&&nm!=='negy'&&!near(r.chisq,o.chisq,1e-4)))B(nm,[n,rho,r.rho,o.rho,se(r),se(o),r.chisq,o.chisq]);
 // likelihood
 const m=mean(x),s=sd(x)*Math.sqrt((n-1)/n);const lev=[...new Set(y)].sort((a,b)=>a-b);const code=y.map(v=>lev.indexOf(v));
 const L=(rh,cu)=>{const C=[-Infinity,...cu,Infinity];const w=Math.sqrt(1-rh*rh);const sdv=sd(x);let t=0;x.forEach((v,i)=>{const z=(v-m)/sdv,a=(C[code[i]]-rh*z)/w,b=(C[code[i]+1]-rh*z)/w;t+=Math.log(a>0?ph(a,{lowerTail:false})-ph(b,{lowerTail:false}):ph(b)-ph(a))});return t};
 const cu=r.cuts??r.yCuts??r.colCuts??r.thresholds;if(cu&&Math.abs(r.rho)<.9998){const b=L(r.rho,cu);for(const h of [1e-3,-1e-3,.05,-.05])if(Math.abs(r.rho+h)<1&&L(r.rho+h,cu)>b+1e-6)B('notmax',[n,rho,r.rho,h,L(r.rho+h,cu)-b]);if(L(.5,cu)>b||L(-.5,cu)>b||L(0,cu)>b+1e-9)B('worse',[r.rho,b,L(0,cu)])}
 if(Math.abs(r.rho)>=.9999&&Math.abs(rho)<.99)B('bound',[n,rho,q,r.rho]);
 if(n===400&&!heavy&&rho!==.999)chi.push(r.chisq/r.df);
}
console.log(c,'chisq/df mean',mean(chi),chi.length);for(const k in bad)console.log(k,bad[k].length,JSON.stringify(bad[k].slice(0,3)).slice(0,700));
