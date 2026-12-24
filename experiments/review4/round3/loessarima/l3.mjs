import {load,rng,norm,refLoess} from "./common.mjs";
for(const f of ["mid","new"]){const m=await load(f);
for(const jit of [1e-13,1e-11,1e-9,1e-8,1e-7,1e-6]){const u=rng(1234),z=norm(u);let c=0,big=[],tot=0;
for(let r=0;r<250;r++){const p=2+Math.floor(u()*3),n=8+Math.floor(u()*24);
const X=Array.from({length:n},()=>Array.from({length:p},(_,j)=>j===0?1+Math.floor(u()*3):[0.1,1,10,30][Math.floor(u()*4)]*(j===1?1:u())));
const degree=1+Math.floor(u()*2);const o={span:[.2,.3,.5,.75,1.2][Math.floor(u()*5)],degree,normalize:u()<.7};
if(u()<.25)o.parametric=[Math.floor(u()*p)];if(degree===2&&u()<.25)o.dropSquare=[Math.floor(u()*p)];
const y=X.map(q=>50+q.reduce((a,v,j)=>a+(j+1)*.7*v,0)+z());
const W=X.map(()=>1);
const X2=X.map(q=>q.map(v=>v+jit*(u()-.5)*2));const f1=m.loess(X,y,o),f2=m.loess(X2,y,o);
const pts=Array.from({length:6},()=>X[0].map((_,j)=>{const a=X.map(q=>q[j]);return Math.min(...a)+u()*(Math.max(...a)-Math.min(...a))}));
const A=[...f1.fitted,...m.predictLoess(f1,pts).fit],B=[...f2.fitted,...m.predictLoess(f2,pts).fit];const P1=[...X,...pts],P2=[...X2,...pts];
A.forEach((v,i)=>{const a=refLoess(X,W,P1[i],o),b=refLoess(X2,W,P2[i],o);if(!a||!b||a.m!==b.m||a.w.some((w,k)=>Math.abs(w-b.w[k])>1e-4||(w>0)!==(b.w[k]>0)))return;tot++;const d=Math.abs(v-B[i]);if(d>.05){c++;big.push([r,i-n,p,degree,+v.toFixed(3),+B[i].toFixed(3),a.m,a.minr,b.minr,JSON.stringify(o)])}})}
console.log(f,jit,c,"/",tot,JSON.stringify(big.sort((a,b)=>Math.abs(b[4]-b[5])-Math.abs(a[4]-a[5])).slice(0,4)))}}
