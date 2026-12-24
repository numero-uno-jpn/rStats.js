import * as N from '../lib/new.mjs';import{rng,norm}from'./lib.mjs';
const r=rng(222*7907);const n=10+Math.floor(r()*10);r();const x=Array.from({length:n},(_,i)=>.2+i*.6);const y=x.map(a=>Math.round(1e4*(2+5*Math.exp(-.6*a)+.4*norm(r)))/1e4);
console.log(JSON.stringify({x,y}));const S=(a,b,k)=>y.reduce((q,v,i)=>q+(v-a-b*Math.exp(-k*x[i]))**2,0);
for(const u of[1,1e-9]){try{const f=N.nls('y~a+b*exp(-k*x)',{x,y:y.map(v=>v*u)},{algorithm:'port',start:{a:3*u,b:5.6*u,k:.45},lower:{a:-Infinity,b:5.5*u,k:0},upper:{a:Infinity,b:5.7155*u,k:.5}});console.log(u,f.coefficients,f.deviance/u/u,f.warnings)}catch(e){console.log(u,e.message)}}
let m=[1e9];for(let k=0;k<=.5001;k+=.01)for(let b=5.5;b<=5.7155;b+=.01){const e=x.map(v=>Math.exp(-k*v));const a=y.reduce((q,v,i)=>q+v-b*e[i],0)/n;const s=S(a,b,Math.min(k,.5));if(s<m[0])m=[s,a,b,k]}console.log('grid',m)
for(const b of[5.5,5.55]){const o=[];for(let k=0;k<=.51;k+=.05){const e=x.map(v=>Math.exp(-k*v));const a=y.reduce((q,v,i)=>q+v-b*e[i],0)/n;o.push(k.toFixed(2)+':'+S(a,b,k).toFixed(3))}console.log(b,o.join(' '))}
let ok=0,er=0;for(const mi of[50,500,5000])for(const k0 of[.45,.3,.1]){try{const f=N.nls('y~a+b*exp(-k*x)',{x,y},{algorithm:'port',control:{maxiter:mi},start:{a:3,b:5.6,k:k0},lower:{a:-Infinity,b:5.5,k:0},upper:{a:Infinity,b:5.7155,k:.5}});console.log(mi,k0,f.deviance,f.iterations)}catch(e){console.log(mi,k0,e.message)}}
// iteration-exceeded example, seed 23 style
{const r=rng(23*7907);const n=10+Math.floor(r()*10);r();const x=Array.from({length:n},(_,i)=>+(.2+i*.6).toFixed(1));const y=x.map(a=>Math.round(1e2*(2+5*Math.exp(-.6*a)+.4*norm(r)))/1e2);console.log(JSON.stringify({x,y}));
for(const mi of[50,2000])try{const f=N.nls('y~a+b*exp(-k*x)',{x,y},{algorithm:'port',control:{maxiter:mi},start:{a:3,b:.59,k:.45},lower:{a:2.2,b:0,k:0},upper:{a:Infinity,b:.59,k:.5}});console.log(f.coefficients,f.deviance)}catch(e){console.log(mi,e.message)}
let m=[1e9];for(let k=0;k<=.5001;k+=.01)for(let b=0;b<=.59;b+=.01){const e=x.map(v=>Math.exp(-k*v));let a=Math.max(2.2,y.reduce((q,v,i)=>q+v-b*e[i],0)/n);const s=y.reduce((q,v,i)=>q+(v-a-b*Math.exp(-k*x[i]))**2,0);if(s<m[0])m=[s,a,b,k]}console.log('grid',m)}
