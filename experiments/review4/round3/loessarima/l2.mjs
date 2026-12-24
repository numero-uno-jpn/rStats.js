import {load,rng,norm,refLoess} from "./common.mjs";
for(const f of ["old","mid","new"]){const m=await load(f);const u=rng(1234),z=norm(u);
const res={};
for(const jit of [1e-13,1e-11,1e-9,1e-8,1e-7]){let c=0,big=[],tot=0;
for(let r=0;r<250;r++){const p=2+Math.floor(u()*3),n=8+Math.floor(u()*24);
const X=Array.from({length:n},()=>Array.from({length:p},(_,j)=>j===0?1+Math.floor(u()*3):[0.1,1,10,30][Math.floor(u()*4)]*(j===1?1:u())));
const degree=1+Math.floor(u()*2);const o={span:[.2,.3,.5,.75,1.2][Math.floor(u()*5)],degree,normalize:u()<.7};
if(u()<.25)o.parametric=[Math.floor(u()*p)];if(degree===2&&u()<.25)o.dropSquare=[Math.floor(u()*p)];
const y=X.map(q=>50+q.reduce((a,v,j)=>a+(j+1)*.7*v,0)+z());
const f1=m.loess(X,y,o),X2=X.map(q=>q.map(v=>v+jit*(u()-.5)*2)),f2=m.loess(X2,y,o);
f1.fitted.forEach((v,i)=>{tot++;const d=Math.abs(v-f2.fitted[i]);if(d>1e-2){c++;big.push([r,i,p,degree,+v.toFixed(3),+f2.fitted[i].toFixed(3),y[i].toFixed(2),JSON.stringify(o)])}})
if(Math.abs(f1.traceHat-f2.traceHat)>.01&&big.length<2)big.push(["tr",f1.traceHat,f2.traceHat])}
console.log(f,jit,c,"/",tot,JSON.stringify(big.sort((a,b)=>Math.abs(b[4]-b[5])-Math.abs(a[4]-a[5])).slice(0,3)))}}
