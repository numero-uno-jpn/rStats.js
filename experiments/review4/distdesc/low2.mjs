import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {rng,rd} from './lib.mjs';
const r=rng(8);const c={};const say=(k,...a)=>{c[k]=(c[k]||0)+1;if(c[k]<6)console.log(k,...a.map(x=>typeof x==='string'?x:JSON.stringify(x)))};const pick=a=>a[Math.floor(r()*a.length)];
// brute reference: delta=0
function ref(x,y,f,iter){const n=x.length;const q=Math.max(2,Math.min(n,Math.floor(f*n+1e-7)));let rob=Array(n).fill(1),fit;const cy=0;
 const med=a=>{const s=[...a].sort((p,q)=>p-q);const m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
 for(let it=0;it<=iter;it++){fit=x.map(x0=>{const d=x.map(v=>Math.abs(v-x0));
   // window of q consecutive, moving right rule
   const h=[...d].sort((p,q)=>p-q)[q-1];const h9=.999*h,h1=.001*h;let w=d.map((v,i)=>v<=h9?(v>h1?(1-(v/h)**3)**3:1)*rob[i]:0);const W=w.reduce((p,q)=>p+q,0);if(!(W>0))return NaN;w=w.map(v=>v/W);const a=x.reduce((s,v,i)=>s+w[i]*v,0);const b=x0-a;const C=x.reduce((s,v,i)=>s+w[i]*(v-a)**2,0);const rg=x[n-1]-x[0];if(h>0&&Math.sqrt(C)>.001*rg){const bb=b/C;w=w.map((v,i)=>v*(1+bb*(x[i]-a)))}let s=0;for(let i=0;i<n;i++)if(w[i]!==0)s+=w[i]*y[i];return s});
  if(it===iter)break;const res=y.map((v,i)=>{const e=Math.abs(v-fit[i]);return Number.isNaN(e)?Infinity:e});const cm=6*med(res);const mean=res.filter(isFinite).reduce((p,q)=>p+q,0)/n;if(cm<1e-7*mean)break;if(Math.max(...res)<1e-12)break;rob=res.map(e=>e<=.001*cm?1:e<=.999*cm?(1-(e/cm)**2)**2:0)}
 return fit}
for(let it=0;it<3000;it++){const n=10+Math.floor(r()*40);const x=Array.from({length:n},()=>pick([0,1])?r()*10:Math.round(r()*100)/7).sort((a,b)=>a-b);const y=x.map(v=>Math.sin(v)+(r()-.5)+(r()<.1?5:0));const f=pick([.4,.5,2/3,1]),iter=pick([0,1,3]);
 const a=N.lowess(x,y,{f,iter,delta:0}).y;
 const wantInf=r()<.3;const yy=[...y];let k=-1;if(wantInf){k=Math.floor(r()*n);yy[k]=pick([Infinity,-Infinity])}
 const aa=N.lowess(x,yy,{f,iter,delta:0}).y,b=ref(x,yy,f,iter);
 if(aa.some((v,i)=>!(v===b[i]||Number.isNaN(v)&&!isFinite(b[i])||!isFinite(v)&&Number.isNaN(b[i])||Math.abs(v-b[i])<1e-7)))say(wantInf?'inf':'ref',{n,f,iter,k},aa.map((z,i)=>[z-b[i],z]).filter(z=>!(Math.abs(z[0])<1e-9)).slice(0,5))
 for(const [s,t,u,v] of [[1e-6,0,1e6,0],[1e6,45000,1e-6,2000],[1,2000,1,45000],[1e-3,2020,-1,-1e5]]){const g=N.lowess(x.map(z=>z*s+t),y.map(z=>z*u+v),{f,iter,delta:0}).y;if(g.some((z,i)=>Math.abs((z-v)/u-a[i])>1e-5*(1+ Math.abs(v/u)*1e-10*1e0)))say('scale',{n,f,iter,s,t,u,v},g.map((z,i)=>(z-v)/u-a[i]).filter(z=>Math.abs(z)>1e-6).slice(0,4))}
}
console.log(c);
