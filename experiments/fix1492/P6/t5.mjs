import {N,O,rng,tr,inv} from './h5.mjs';
// multi-start brute force for inner|outer structures
const R=rng(+process.argv[2]||31);let c={};const note=(k,s)=>{c[k]=(c[k]||0)+1;if(c[k]<=3)console.log(k,s)};
let t0=Date.now(),n=0,tn=0,to=0;
function LL(y,v,out,inn,J,tau,rho,struct,extra,reml){const k=y.length;const M=y.map((_,i)=>y.map((_,j)=>{let s=i===j?v[i]:0;if(extra&&i===j)s+=0;if(out[i]===out[j]){const a=inn[i],b=inn[j];const r=a===b?1:rho(a,b);s+=r*Math.sqrt(tau[a]*tau[b])}return s}));
 // X = factor dummies or intercept
 const X=LL.X;const {I,ld}=inv(M);if(!isFinite(ld))return -Infinity;const p=X[0].length;const WX=X[0].map((_,a)=>I.map(r=>r.reduce((s,z,j)=>s+z*X[j][a],0)));const G=X[0].map((_,a)=>X[0].map((_,b)=>X.reduce((s,r,i)=>s+r[a]*WX[b][i],0)));const {I:C,ld:l2}=inv(G);const xy=WX.map(w=>w.reduce((s,z,i)=>s+z*y[i],0));const be=C.map(r=>r.reduce((s,z,j)=>s+z*xy[j],0));const e=y.map((z,i)=>z-X[i].reduce((s,x,j)=>s+x*be[j],0));let q=0;for(let i=0;i<k;i++)for(let j=0;j<k;j++)q+=e[i]*I[i][j]*e[j];return -.5*(ld+q+(reml?l2:0))}
while(Date.now()-t0<28000){n++;const J=R.i(2,3),S=R.i(4,9);const struct=['HCS','UN','HAR','CS','AR','DIAG'][R.i(0,5)];const y=[],v=[],inn=[],out=[];const T=Array.from({length:J},()=>[0,.02,.2,1][R.i(0,3)]),rr=R.u()*1.6-.6;
 for(let s=0;s<S;s++){const z=R.n();for(let j=0;j<J;j++){if(R.u()<.15)continue;const vv=Math.exp(R.n()*.8-3);y.push(.2*j+Math.sqrt(T[j])*(Math.sqrt(Math.abs(rr))*z*(j%2&&rr<0?-1:1)+Math.sqrt(1-Math.abs(rr))*R.n())+Math.sqrt(vv)*R.n());v.push(vv);inn.push(j);out.push(s)}}
 if(new Set(inn).size<J||y.length<J+5)continue;const lab=inn.map(j=>'o'+j);const fac=R.u()<.5;LL.X=y.map((_,i)=>fac?Array.from({length:J},(_,j)=>inn[i]===j?1:0):[1]);
 const opt={random:'~ outc | study',struct,data:{outc:lab,study:out.map(s=>'s'+s)},method:'REML',...(fac?{mods:'~ outc - 1'}:{})};
 let a=performance.now();const g=tr(()=>N.rmaMv(y,v,opt));tn+=performance.now()-a;a=performance.now();const o=tr(()=>O.rmaMv(y,v,opt));to+=performance.now()-a;
 if(typeof g==='string'){note('new '+g+(typeof o==='string'?' (old too)':' OLD OK'),JSON.stringify({opt,y,v}));continue}
 const HOM=struct==='CS'||struct==='AR';const rf=(ph)=>struct==='CS'||struct==='HCS'?()=>ph[0]:struct==='DIAG'?()=>0:struct==='UN'?(a,b)=>ph[a<b?(a===0?b-1:2):(b===0?a-1:2)]:(a,b)=>Math.pow(ph[0],Math.abs(a-b));
 const val=r=>LL(y,v,out,inn,J,HOM?Array(J).fill(r.tau2[0]):r.tau2,rf(r.rho),struct,0,true);
 const Lg=val(g),Lo=typeof o==='string'?NaN:val(o);
 if(Lo>Lg+1e-5)note('NEW WORSE '+struct,JSON.stringify({Lg,Lo,g:g.tau2,r:g.rho,o:o.tau2,or:o.rho}));
 // brute: random starts + coordinate/pattern search in (log tau, rho)
 let best=-Infinity,bp=null;const nr=struct==='UN'?J*(J-1)/2:struct==='DIAG'?0:1,nt=HOM?1:J;const lo=struct==='AR'||struct==='HAR'?-1:(struct==='UN'?-1:-1/(J-1));
 const f=p=>{for(let i=0;i<nt;i++)if(p[i]<0)return -Infinity;for(let i=nt;i<nt+nr;i++)if(p[i]<lo||p[i]>1)return -Infinity;const t=HOM?Array(J).fill(p[0]):p.slice(0,J),r=p.slice(nt);if(struct==='UN'&&J===3){const d=1+2*r[0]*r[1]*r[2]-r[0]**2-r[1]**2-r[2]**2;if(d<0)return -Infinity}return LL(y,v,out,inn,J,t,rf(r),struct,0,true)};
 for(let st=0;st<5;st++){let p=[...Array.from({length:nt},()=>[0.001,.05,.3,1.5][R.i(0,3)]*(1+R.u())),...Array.from({length:nr},()=>(R.u()*1.4-.45))];let L=f(p);if(!isFinite(L)){st-=.9;continue}let h=p.map((z,i)=>i<nt?z*.5:.3);for(let it=0;it<150;it++){let imp=false;for(let i=0;i<p.length;i++)for(const s of [1,-1]){const q=p.slice();q[i]+=s*h[i];if(i<nt&&q[i]<0)q[i]=0;if(i>=nt)q[i]=Math.max(lo,Math.min(1,q[i]));const l=f(q);if(l>L){p=q;L=l;imp=true;h[i]*=1.6;break}}if(!imp){h=h.map(z=>z*.5);if(Math.max(...h)<1e-7)break}}
  if(L>best){best=L;bp=p}}
 if(best>Lg+1e-4)note('SHORT '+struct+(best>Lo+1e-4?' old too':' OLD OK'),JSON.stringify({d:best-Lg,dO:best-Lo,g:g.tau2,r:g.rho,bp,fac,k:y.length}));
}
console.log(n,c,'time',tn/n,to/n);
