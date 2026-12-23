import * as N from '../lib/new.mjs';import{lmfit}from'./lm.mjs';import{rng,norm}from'./lib.mjs';
function data(s,fn,tf,sd){const r=rng(s*32452843);const t=tf(r);const n=8+Math.floor(r()*12);const a=[1,1,1e3,1e-6][Math.floor(r()*4)],b=[1,1,1e-6,1e6][Math.floor(r()*4)];const x0=Array.from({length:n},(_,i)=>.3+11*i/n);const y0=x0.map(x=>fn(t,x)+sd*norm(r)*(r()<.1?2:1));const w=r()<.3?x0.map(()=>1+Math.floor(r()*3)):null;return{x0,y0,w,t,a,b}}
{const g=data(21,(p,x)=>p[0]-p[1]*Math.exp(-Math.exp(p[2])*x**p[3]),r=>[12,10,-3,1.6+r()*.6],.25);
 for(const w of [1.7950828,2.1605436654315713]){const z=lmfit((p,x)=>p[0]-p[1]*Math.exp(-Math.exp(p[2])*x**w),g.x0,g.y0,g.x0.map(()=>1),[12,10,-3*w/1.8]);console.log('21',w,z)}}
{const g=data(89,(p,x)=>p[0]+p[1]*Math.exp(-p[2]*x),r=>[2,8,.3+r()*.5],.5);console.log(JSON.stringify(g));
 const f=N.nls('y~a+b*exp(-k*x)',{x:g.x0,y:g.y0},{start:{a:2,b:8,k:.4},...(g.w?{weights:g.w}:{})});console.log(f.coefficients,f.deviance,N.nlsConfint(f,{level:.99}).values);
 for(let b=8.5;b<13.6;b+=.5){let o=[];for(const k of[.05,.2,.5,1,3,10,40]){const z=lmfit((p,x)=>p[0]+b*Math.exp(-p[1]*x),g.x0,g.y0,g.w??g.x0.map(()=>1),[2,k]);o.push(z.S.toFixed(3)+'@'+z.p[1].toFixed(2))}console.log(b,o.join(' '))}}
