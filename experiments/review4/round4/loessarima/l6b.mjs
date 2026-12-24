import {M,rng,exact,st} from "./h.mjs";
let tot=0,bad=[],hi=[];const N=M.new;
for(let s=1;s<=700;s++){const r=rng(s);const p=2+(s%3===0?1+(s%2):0);const n=(p==2?20:p==3?40:60)+Math.floor(r.u()*40);const kind=s%7;
 const g=(j,i)=>kind==0?r.u()*10:kind==1?Math.round(r.u()*4):kind==2?r.z():kind==3?(j?r.u()*10:[1,2,5,10][i%4]):kind==4?Math.exp(r.z()):kind==5?(j?[0,1][Math.floor(r.u()*2)]:r.u()*10):0;
 const X=Array.from({length:n},(_,i)=>Array.from({length:p},(_,j)=>g(j,i)));if(kind==6)X.forEach(v=>{const t=r.u()*10;v.forEach((_,j)=>v[j]=t+r.z()*[.01,.1,.5][s%3])});
 const f=v=>20+v.reduce((a,b,j)=>a+(j+1)*b,0)+2*Math.sin(v[0]);const y=X.map(v=>f(v)+.5*r.z());const w=r.u()<.4?X.map(()=>.2+3*r.u()):X.map(()=>1);
 const o={span:[.2,.3,.5,.75,1,1.5][Math.floor(r.u()*6)],degree:1+Math.floor(r.u()*2),normalize:false,weights:w,statistics:"none"};
 let q;try{q=N.loess(X,y,o)}catch(e){console.log(s,e.message);continue}
 const nd=[...X];for(let i=0;i<8;i++){const a=X[Math.floor(r.u()*n)],b=X[Math.floor(r.u()*n)],t=r.u();nd.push(a.map((v,j)=>v*t+b[j]*(1-t)))}
 const P=N.predictLoess(q,nd).fit;const ymin=Math.min(...y),ymax=Math.max(...y),R=ymax-ymin;
 nd.forEach((v,i)=>{const e=exact(X,y,w,v,o);tot++;if(isNaN(e.v)&&isNaN(P[i]))return;const rec=[s,p,kind,n,o.span,o.degree,i<n?"DATA":"","g",e.g,"exact",e.v,"new",P[i],"truth",f(v)];
  if(!(P[i]>ymin-R&&P[i]<ymax+R)&&e.g>100)hi.push(["FAR",...rec]);
  if(e.g>99.9){if(Math.abs(P[i]-f(v))>R*.3+Math.abs(e.v-f(v)))hi.push(["WORSE",R,...rec]);return}
  if(!(Math.abs(P[i]-e.v)<1e-5*(1+Math.abs(e.v))))bad.push(rec)})}
const c={};bad.forEach(b=>{const k=[b[1],b[2],b[4]>1?"s>1":"s<=1",b[5]].join();(c[k]??=[0,0])[0]++;c[k][1]=Math.max(c[k][1],b[8])});console.log(c);const o1=bad.filter(b=>b[4]<=1);o1.slice(0,10).forEach(b=>console.log(st(b)));
