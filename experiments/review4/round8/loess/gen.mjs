export const L={};for(const k of ["old","mid","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
export function rng(s){const u=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const z=()=>Math.sqrt(-2*Math.log(1-u()))*Math.cos(6.283185307*u());return{u,z,int:(a,b)=>a+Math.floor(u()*(b-a+1)),pick:a=>a[Math.floor(u()*a.length)]}}
export const kinds={uniform:(r,n)=>Array.from({length:n},()=>10*r.u()),grid:(r,n)=>Array.from({length:n},(_,i)=>i+1),
score5:(r,n)=>Array.from({length:n},()=>r.int(1,5)),score7:(r,n)=>Array.from({length:n},()=>Math.max(1,Math.min(7,Math.round(4+1.5*r.z())))),
score10:(r,n)=>Array.from({length:n},()=>r.int(0,10)),age:(r,n)=>Array.from({length:n},()=>Math.round(45+12*r.z())),
ageheap:(r,n)=>Array.from({length:n},()=>{const a=Math.round(45+12*r.z());return r.u()<.4?5*Math.round(a/5):a}),
freq:(r,n)=>{const q=.3+.5*r.u();return Array.from({length:n},()=>r.u()<q?20:Math.round(20+7*r.z()))},
zero:(r,n)=>{const q=.2+.6*r.u();return Array.from({length:n},()=>r.u()<q?0:r.int(1,30))},
pois:(r,n)=>Array.from({length:n},()=>{let k=0,p=r.u();while(p>.1353){p*=r.u();k++}return k}),
round1:(r,n)=>Array.from({length:n},()=>Math.round(50+10*r.z())/10),dose:(r,n)=>Array.from({length:n},()=>r.pick([0,1,2,5,10,20,50])),
lognorm:(r,n)=>Array.from({length:n},()=>Math.exp(r.z())),logr:(r,n)=>Array.from({length:n},()=>Math.round(10*Math.exp(r.z()))/10),
bmi:(r,n)=>Array.from({length:n},()=>Math.round(240+40*r.z())/10)};
export function wrows(kind,r,n){return kinds[kind](r,n)}
// own local fit at x0 (degree falls while undetermined)
export function solveRow(xs,w,x0,deg){const m=xs.length;const c=xs.reduce((s,v,i)=>s+w[i]*v,0)/w.reduce((a,b)=>a+b,0),h=Math.max(...xs.map(v=>Math.abs(v-c)))||1;
 const f=v=>Array.from({length:deg+1},(_,k)=>((v-c)/h)**k);const Q=[],R=[];
 const P=xs.map(f),at=f(x0);for(let k=0;k<=deg;k++){let q=P.map((p,i)=>p[k]*Math.sqrt(w[i]));const w0=Math.hypot(...q);const r=Array(k).fill(0);for(let t=0;t<2;t++)for(let a=0;a<k;a++){let d=0;for(let i=0;i<m;i++)d+=q[i]*Q[a][i];r[a]+=d;q=q.map((v,i)=>v-d*Q[a][i])}const l=Math.hypot(...q);if(!(l>1e-9*w0))return null;Q.push(q.map(v=>v/l));R.push([...r,l])}
 const b=[];for(let k=0;k<=deg;k++){let s=at[k];for(let a=0;a<k;a++)s-=b[a]*R[k][a];b.push(s/R[k][k])}
 return xs.map((_,i)=>Math.sqrt(w[i])*b.reduce((s,v,a)=>s+v*Q[a][i],0))}
export function ownDirect(x,y,x0,{span=.75,degree=2,weights}={}){const n=x.length,d=x.map(v=>Math.abs(v-x0)),q=Math.min(n,Math.floor(n*span+1e-5));let h=d.slice().sort((a,b)=>a-b)[q-1];if(span>1)h=Math.max(...d)*span;
 const idx=[],w=[];const none=!d.some(v=>v<h*(1-1e-12));d.forEach((v,i)=>{const k=h===0?(v===0?1:0):none?(v<=h?1:0):(v<h*(1-1e-12)?(1-(v/h)**3)**3:0);const ww=k*(weights?weights[i]:1);if(ww>0){idx.push(i);w.push(ww)}});
 for(let g=degree;g>=0;g--){const r=solveRow(idx.map(i=>x[i]),w,x0,g);if(r)return r.reduce((s,l,k)=>s+l*y[idx[k]],0)}}
