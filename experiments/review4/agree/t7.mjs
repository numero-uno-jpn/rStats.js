import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {R,Z,A,pick,T,near} from './lib.mjs';
const phi=x=>Math.exp(-x*x/2)/Math.sqrt(2*Math.PI),up=x=>N.pnorm(x,{lowerTail:false});
function cross(t,e,cont,th){const K=t.length;const w=(k)=>k<=0||k>=K?9:Math.sqrt((t[k]-t[k-1])/t[k-1]);
 let tot=up(e[0]-th*Math.sqrt(t[0])),z=null,g=null;
 for(let k=0;k<K-1;k++){const nz=[],ng=[];const h0=Math.min(.02,w(k)/7,w(k+1)/7);const m=th*Math.sqrt(t[k]);
  for(const [l,h] of cont[k]){const a=Math.max(l,m-10),b=Math.min(h,m+10);if(!(a<b))continue;let n=2*Math.ceil((b-a)/h0/2);const s=(b-a)/n;
   for(let i=0;i<=n;i++){const v=a+i*s,W=s/3*(i==0||i==n?1:i%2?4:2);let d;
    if(k==0)d=phi(v-m);else{const dt=t[k]-t[k-1],sd=Math.sqrt(dt),bb=v*Math.sqrt(t[k]),sp=Math.sqrt(t[k-1]);const c=(bb-th*dt)/sp,r=9.5*sd/sp;let lo=0,hi=z.length;while(lo<hi){const q=(lo+hi)>>1;z[q]<c-r?lo=q+1:hi=q}d=0;for(let j=lo;j<z.length&&z[j]<=c+r;j++)d+=g[j]*phi((bb-z[j]*sp-th*dt)/sd);d*=Math.sqrt(t[k])/sd}
    nz.push(v);ng.push(W*d)}}
  z=nz;g=ng;const dt=t[k+1]-t[k],sd=Math.sqrt(dt);for(let i=0;i<z.length;i++)tot+=g[i]*up((e[k+1]*Math.sqrt(t[k+1])-z[i]*Math.sqrt(t[k])-th*dt)/sd)}
 return tot}
let t0=Date.now(),worst=0;
const run=(t,o)=>{const s=Date.now();const r=T(()=>N.gsdesignNormal(t,.3,o));const el=Date.now()-s;if(r.err)return console.log(JSON.stringify(t),JSON.stringify(o),r.err);const e=r.efficacyBoundary,f=r.futilityBoundary,two=o.alternative!='one.sided';
 const c0=e.map(v=>[[two?-v:-Infinity,v]]);const c1=e.map((v,i)=>{if(!f)return c0[i];const u=f[i];if(two)return Number.isNaN(u)||!(u>0)?[[-v,v]]:[[u,v]];return [[u,v]]});
 const a=cross(t,e,c0,0)*(two?2:1),p=cross(t,e,c1,r.drift);const q=T(()=>O.gsdesignNormal(t,.3,o));const ea=a-o.sigLevel,ep=p-o.power;const flag=Math.abs(ea)>1e-6||Math.abs(ep)>1e-5;
 console.log(flag?'***':'ok',JSON.stringify(t),JSON.stringify(o),el+'ms',ea.toExponential(1),ep.toExponential(1),r.sampleSize,q.sampleSize)};
const o1={alternative:'one.sided',sigLevel:.025,power:.8,deltaEb:.5};
for(const g of [.01,1e-3,1e-4,1e-5]){run([.5,1-g,1],o1);run([.5,1-g,1],{...o1,alternative:'two.sided',deltaFb:.25});run([.5,.5+g,1],{...o1,deltaFb:0});run([.3,.3*(1+g),.6,1],o1)}
while(Date.now()-t0<25000){const K=2+Math.floor(R()*3);let t=[];while(t.length<K-1)t=[...new Set([...t,+(0.05+.9*R()).toFixed(3)])];t.sort((a,b)=>a-b);t.push(1);run(t,{alternative:pick(['two.sided','one.sided']),sigLevel:pick([.05,.01]),power:pick([.8,.9]),deltaEb:pick([0,.25,.5]),...(R()<.6?{deltaFb:pick([0,.25,.5])}:{})})}
