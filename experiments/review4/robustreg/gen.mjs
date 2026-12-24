import{rng,norm}from'./lib.mjs';
export function gen(s,opt={}){const r=rng(s*7919);const n=6+Math.floor(r()*14),kind=Math.floor(r()*5);const tied=r()<.6;const sh=[0,0,2000,45000,2.46e6][Math.floor(r()*5)];const sc=[1,1,1e-6,1e6][Math.floor(r()*4)];const ys=[1,1,1e-6,1e6][Math.floor(r()*4)],y0=[0,0,2000][Math.floor(r()*3)];
const v=()=>tied?Math.floor(r()*5):norm(r);
const x0=Array.from({length:n},v),z=Array.from({length:n},()=>kind===1?Math.floor(r()*2):v());const y=x0.map((a,i)=>(y0+a+v())*ys);
const x=x0.map(a=>(a+sh)*sc);const w=r()<.4?x0.map(()=>1+Math.floor(r()*3)):null;const tau=[.1,.25,.5,.75,.9,r()][Math.floor(r()*6)];
let X,f;const xc=x0; if(kind===0){f='y~x';X=xc.map(a=>[1,a])}else if(kind<=2){f='y~x+z';X=xc.map((a,i)=>[1,a,z[i]])}else if(kind===3){f='y~x*z';X=xc.map((a,i)=>[1,a,z[i],a*z[i]])}else{f='y~x+I(x^2)';X=xc.map(a=>[1,a,a*a])}
return{n,kind,tied,sh,sc,ys,y0,x0,z,y,x,w,tau,X,f}}
