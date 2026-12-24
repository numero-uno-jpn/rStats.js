export const old=await import("../lib/old.mjs"),mid=await import("../lib/mid.mjs"),nw=await import("../lib/new.mjs");
for(const m of [old,mid,nw])m.setWarningHandler?.(()=>{});
let q=12345;export const seed=s=>{q=s};export const u=()=>(q=(q*48271)%2147483647)/2147483647;export const z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307179586*u());
// own exact local LS (QR through long scaling), returns row or null
export function ref(x,x0,span,deg,w,info={}){const n=x.length,d=x.map(v=>Math.abs(v-x0));let h;const s=[...d].sort((a,b)=>a-b);if(span<=1)h=s[Math.floor(n*span+1e-5)-1];else h=s[n-1]*span;
 let k=d.map((v,i)=>v<h*(1-1e-12)?(1-(v/h)**3)**3*w[i]:0);if(!k.some(v=>v>0))k=d.map((v,i)=>v<=h?w[i]:0);
 const idx=k.flatMap((v,i)=>v>0?[i]:[]);const lv=new Set(idx.map(i=>x[i])).size;const D=Math.min(deg,lv-1);info.deg=D;
 // orthogonal polys (Stieltjes) in unit scale
 const c=idx.reduce((a,i)=>a+x[i],0)/idx.length,sc=Math.max(...idx.map(i=>Math.abs(x[i]-c)))||1;const X=idx.map(i=>(x[i]-c)/sc),t0=(x0-c)/sc,W=idx.map(i=>k[i]);
 const row=new Array(n).fill(0);let P=[],T=[];
 for(let j=0;j<=D;j++){let p=X.map(v=>v**j),t=t0**j;for(let r=0;r<3;r++)P.forEach((b,l)=>{const g=p.reduce((a,v,i)=>a+W[i]*v*b[i],0);p=p.map((v,i)=>v-g*b[i]);t-=g*T[l]});const nn=Math.sqrt(p.reduce((a,v,i)=>a+W[i]*v*v,0));p=p.map(v=>v/nn);t/=nn;P.push(p);T.push(t);idx.forEach((ii,i)=>{row[ii]+=t*p[i]*W[i]})}
 return row}
export const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const rnd=(v,k)=>Math.round(v*10**k)/10**k;
export const gens={uniform:n=>Array.from({length:n},()=>10*u()),normal:n=>Array.from({length:n},z),expo:n=>Array.from({length:n},()=>-Math.log(u())),seq:n=>Array.from({length:n},(_,i)=>i+1),int10:n=>Array.from({length:n},()=>Math.floor(10*u())),int5:n=>Array.from({length:n},()=>Math.floor(5*u())),age:n=>Array.from({length:n},()=>Math.round(45+12*z())),agerep:n=>Array.from({length:n},()=>u()<.6?40:Math.round(20+45*u())),year:n=>Array.from({length:n},(_,i)=>1950+(i%70)),dose:n=>Array.from({length:n},(_,i)=>[0,1,2,5,10,20][i%6]),logdose:n=>Array.from({length:n},(_,i)=>[0.1,1,10,100,1000][i%5]),lognorm5:n=>Array.from({length:n},()=>Math.exp(.5*z())),bmi:n=>Array.from({length:n},()=>rnd(23+4*z(),1)),pois:n=>Array.from({length:n},()=>{let k=0,p=u();while(p>Math.exp(-3)){p*=u();k++}return k}),lab:n=>Array.from({length:n},()=>rnd(Math.exp(.5*z()),2))};
