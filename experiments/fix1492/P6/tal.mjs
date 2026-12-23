import {N,rng} from './h5.mjs';
export function talbot(q,lam,n=24){let sum=0;for(let k=0;k<n/2;k++){const th=(2*k+1)*Math.PI/n; const b=.6407*th,cot=1/Math.tan(b);
 const zr=n*(.5017*th*cot-.6122),zi=n*.2645*th; const dr=n*(.5017*cot-.5017*.6407*th/Math.sin(b)**2),di=n*.2645;
 // log of e^z M(z/q)/z * z'
 let lr=zr-Math.log(Math.hypot(zr,zi)),li=zi-Math.atan2(zi,zr);for(const l of lam){const a=1+2*l*zr/q,c=2*l*zi/q;lr-=.5*Math.log(Math.hypot(a,c));li-=.5*Math.atan2(c,a)}
 const m=Math.exp(lr);const wr=m*Math.cos(li),wi=m*Math.sin(li); // times z'
 sum+=wr*di+wi*dr;}
 return sum*2/n; }
// exact by nested conditioning for r=2,3 : integrate over smaller ones with fine grid in z
const e2=(q,a,b)=>{const lo=Math.min(a,b),hi=Math.max(a,b);const M=40000,zm=Math.min(9,Math.sqrt(q/lo));let s=0;/* substitution z=zm sin t */for(let i=0;i<M;i++){const t=(i+.5)/M*Math.PI/2,z=zm*Math.sin(t);s+=2*Math.exp(-z*z/2)/Math.sqrt(2*Math.PI)*zm*Math.cos(t)*Math.PI/2/M*N.pchisq((q-lo*z*z)/hi,1)}return s};
const r=rng(2);for(const n of [20,24,28,32]){let w=0,wo=0,at;const rr=rng(3);for(let i=0;i<150;i++){const a=Math.exp(-9*rr.u()),q=Math.exp(12*rr.u()-6);const t=e2(q,a,1),d=Math.abs(talbot(q,[a,1],n)-t);if(d>w){w=d;at=[a,q,t]}wo=Math.max(wo,Math.abs(N.pWeightedChisq(q,[a,1])-t))}console.log(n,'2 weights worst',w,at,'lib',wo)}
for(const k of [1,2,3,5,8,12,20,40]){let w=0;for(const z of [.01,.1,.5,1,2,4,8])w=Math.max(w,Math.abs(talbot(k*z,Array(k).fill(1),24)-N.pchisq(k*z,k)));console.log('equal',k,w)}
for(const k of [3,4,5,6,8,12,20]){let w=0,wi=0;for(let i=0;i<60;i++){const lam=Array.from({length:k},()=>Math.exp(-7*r.u()));lam[0]=1;lam[1]=1e-3;const q=lam.reduce((a,b)=>a+b)*Math.exp(r.u()*4-2);const a=talbot(q,lam,24),b=talbot(q,lam,30);w=Math.max(w,Math.abs(a-b));wi=Math.max(wi,Math.abs(a-N.pWeightedChisq(q,lam)))}console.log('spread',k,'24 v 30',w,'v lib',wi)}
