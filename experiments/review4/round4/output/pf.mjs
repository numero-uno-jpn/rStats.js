import {N,M,O,rng,nrm,T} from './c.mjs';
const rel=(a,b)=>a===b?0:Math.abs(a-b)/Math.max(Math.abs(a),Math.abs(b),1e-300);const r=rng(4);
const lg=(x,a,low)=>N.pgamma(x,a,{lowerTail:low,logP:true});
// 1. m>=1e19 against n/chi2_n limit when m>>n^? (m*eps): use m=1e40
let w={};const chk=(k,e,i)=>{if(!w[k]||!(e<=w[k][0]))w[k]=[e,JSON.stringify(i)]};
for(const n of [1e12,3e12,1e14,1e16,1e18])for(const m of [1e40,1e100,Infinity])for(const q of [1e-300,1e-100,1e-20,1e-17,1e-16,1e-10,1e-3,.5,.99,.9999,1-1e-6,1-1e-8,1,1+1e-8,1+1e-6,1.001,2,1e3,1e10,1e17,1e100,1e300])for(const lt of [true,false]){
 const a=N.pf(q,m,n,{lowerTail:lt,logP:true});const b=lg(n/2/q,n/2,!lt);chk("limit "+(m==Infinity?"inf":m),rel(a,b)>0&&Math.abs(a-b)<1e-9?0:rel(a,b),[q,m,n,lt,a,b,M.pf(q,m,n,{lowerTail:lt,logP:true}),O.pf(q,m,n,{lowerTail:lt,logP:true})]);
 if(!(a<=0))chk("bad",Infinity,[q,m,n,lt,a]);
}
// symmetry
for(let i=0;i<20000;i++){const m=10**(19+r()*10),n=10**(19+r()*10);const q=r()<.5?10**((r()-.5)*600):Math.exp((r()-.5)*20*Math.sqrt(2/m+2/n)*3);const lt=r()<.5;const o={logP:true};const a=N.pf(q,m,n,{...o,lowerTail:lt}),b=N.pf(1/q,n,m,{...o,lowerTail:!lt});if(Math.abs(q-1)<1e-8)continue;chk("sym",rel(a,b),[q,m,n,lt,a,b])}
// continuity thresholds
for(let i=0;i<3000;i++){const n=10**(12+r()*7);const q=[10**((r()-.5)*40),Math.exp(20*(r()-.5)*Math.sqrt(2/n))][i%2];for(const lt of [true,false]){const o={lowerTail:lt,logP:true};const a=N.pf(q,1e19,n,o),b=N.pf(q,.9999999e19,n,o);chk("cont m=1e19"+(i%2?"bulk":"far"),Math.abs(a-b)<1e-6?0:rel(a,b),[q,n,lt,a,b]);
 const c=N.pf(q,1e22,1e12,o),e=N.pf(q,1e22,.9999999e12,o);const q2=q;chk("cont n=1e12"+(i%2?"bulk":"far"),Math.abs(c-e)<1e-6?0:rel(c,e),[q2,lt,c,e])}}
// qf round trip
for(let i=0;i<6000;i++){const m=10**(19+r()*[3,80][i%2]),n=10**(12+r()*12);const lp=-(10**(r()*[3,17][i%3?0:1]-1));for(const lt of [true,false]){const q=N.qf(lp,m,n,{lowerTail:lt,logP:true});const p=N.pf(q,m,n,{lowerTail:lt,logP:true});
 // tolerance: dp from q rounding
 const p2=N.pf(q*(1+4e-16),m,n,{lowerTail:lt,logP:true}),p3=N.pf(q*(1-4e-16),m,n,{lowerTail:lt,logP:true});const ok=(Math.min(p,p2,p3)-1e-9*Math.abs(lp)<=lp&&Math.max(p,p2,p3)+1e-9*Math.abs(lp)>=lp);if(!ok&&q<1e307)chk("qf",rel(p,lp),[lp,m,n,lt,q,p,p2,p3])}}
// ordinary vs old
let c=0;for(let i=0;i<20000;i++){const m=10**(r()*7-1),n=10**(r()*7-1),q=10**((r()-.5)*6),o={lowerTail:r()<.5,logP:r()<.5};if(!Object.is(N.pf(q,m,n,o),M.pf(q,m,n,o)))c++;const pp=r();if(i%10==0&&!Object.is(N.qf(pp,m,n,o.lowerTail?{}:{lowerTail:false}),M.qf(pp,m,n,o.lowerTail?{}:{lowerTail:false})))c++;const e=rel(N.pf(q,m,n,o),O.pf(q,m,n,o));chk("pf vs old",e,[q,m,n,o,N.pf(q,m,n,o),O.pf(q,m,n,o)]);const g=rel(N.pgamma(q,m,o),O.pgamma(q,m,o));chk("pgamma vs old",g,[q,m,o,N.pgamma(q,m,o),O.pgamma(q,m,o)]);const pl=rel(N.ppois(Math.floor(q),m,o),N.pgamma(m,Math.floor(q)+1,{...o,lowerTail:!o.lowerTail}));chk("pois-gamma",pl,[q,m,o])}
console.log("changed vs mid",c);console.log(w);
for(const L of [N,O]){console.log([L.pgamma(1,"2"),L.pgamma(1,""),L.pgamma(1,null),L.ppois(2,"3"),L.ppois(2,undefined),L.dpois(2,"3"),L.dpois(2,[3]),L.qpois(.5,"3"),L.qgamma(.5,"2")].map(String).join(" "))}
console.log(N.gammainc(2,3),N.gammainc("2",3),N.gammainc(2,[3]),N.gammainc(2,"x"),N.gammainc(null,1));
