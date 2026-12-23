import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {rng,rd} from './lib.mjs';
const r=rng(+process.argv[2]||7);const lu=(a,b)=>10**(a+(b-a)*r());const c={};const say=(k,...a)=>{c[k]=(c[k]||0)+1;if(c[k]<6)console.log(k,...a)};
const val=v=>typeof v==='number'?v:v.value; const T0=Date.now(); let n=0;
// Simpson for bivariate: int phi(x) [Phi((b2-rho x)/s)-Phi((a2-rho x)/s)] dx, composite Gauss via many panels
function biv(a,b,rho){const s=Math.sqrt((1-rho)*(1+rho));const lo=Math.max(a[0],-39),hi=Math.min(b[0],39);if(!(hi>lo))return 0;const M=4000;const h=(hi-lo)/M;let S=0;
 const f=x=>{const l=(a[1]-rho*x)/s,u=(b[1]-rho*x)/s;const d=l>0?N.pnorm(l,{lowerTail:false})-N.pnorm(u,{lowerTail:false}):N.pnorm(u)-N.pnorm(l);return N.dnorm(x)*d};
 for(let i=0;i<=M;i++)S+=f(lo+i*h)*(i===0||i===M?1:i%2?4:2);return S*h/3;}
const lim=()=>{const u=r();const a=(r()-.5)*6,b=a+lu(-2,1);return u<.2?[-Infinity,b]:u<.4?[a,Infinity]:u<.5?[-Infinity,Infinity]:[a,b]};
while(Date.now()-T0<50000){n++;
 const rho=(r()<.5?(r()*2-1)*.95:(r()<.5?-1:1)*(1-lu(-3,-1.5))); const [a1,b1]=lim(),[a2,b2]=lim();
 if(Math.abs(rho)<.96){const p=val(N.pmvnorm([a1,a2],[b1,b2],{corr:[[1,rho],[rho,1]]}));const q=biv([a1,a2],[b1,b2],rho);if(Math.abs(p-q)>1e-9)say('bvn',a1,b1,a2,b2,rho,p,q,val(O.pmvnorm([a1,a2],[b1,b2],{corr:[[1,rho],[rho,1]]})));}
 // bivariate t: one infinite coordinate -> pt; additivity
 const df=r()<.5?lu(-3,3):Math.floor(1+r()*20); const C=[[1,rho],[rho,1]];
 const pt2=val(N.pmvt([a1,-Infinity],[b1,Infinity],df,{corr:C})), m=N.pt(b1,df)-N.pt(a1,df); if(Math.abs(pt2-m)>1e-10)say('bvt marg',a1,b1,df,rho,pt2,m,val(O.pmvt([a1,-Infinity],[b1,Infinity],df,{corr:C})));
 const w=val(N.pmvt([a1,a2],[b1,b2],df,{corr:C})),cut=isFinite(a2)?a2+.3*Math.min(3,b2-a2):isFinite(b2)?b2-1:0; const w1=val(N.pmvt([a1,a2],[b1,cut],df,{corr:C}))+val(N.pmvt([a1,cut],[b1,b2],df,{corr:C})); if(!(Math.abs(w-w1)<1e-10))say('bvt add',a1,b1,a2,b2,df,rho,w,w1);
 // sign flip
 const w2=val(N.pmvt([a1,-b2],[b1,-a2],df,{corr:[[1,-rho],[-rho,1]]}));if(!(Math.abs(w-w2)<1e-10))say('bvt flip',a1,b1,a2,b2,df,rho,w,w2);
 // 3-D with third infinite equals 2-D
 if(n%5===0){const u=(r()-.5)*.4,v=u*rho+ (r()-.5)*.4*Math.sqrt(1-rho*rho); const C3=[[1,rho,u],[rho,1,v],[u,v,1]]; let q3;try{q3=N.pmvt([a1,a2,-Infinity],[b1,b2,Infinity],df,{corr:C3});}catch(e){say('3 err',e.message,C3);continue} q3=val(q3); if(!(Math.abs(q3-w)<1e-5))say('tvt vs bvt',a1,b1,a2,b2,df,JSON.stringify(C3),q3,w,val(O.pmvt([a1,a2,-Infinity],[b1,b2,Infinity],df,{corr:C3})));
  const q4=val(N.pmvt([-Infinity,-Infinity,-Infinity],[b1,b2,Infinity],1e17,{corr:C3})),q5=val(N.pmvnorm([-Infinity,-Infinity],[b1,b2],{corr:C}));if(!(Math.abs(q4-q5)<1e-5))say('t inf',q4,q5);}
}
console.log(n,c);
