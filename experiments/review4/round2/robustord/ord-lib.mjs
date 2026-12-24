import {rng} from './rng.mjs';
export const L={};for(const k of ['new','mid','old'])L[k]=await import(`../lib/${k}.mjs`);
console.warn=()=>{};
export const tr=f=>{try{return f()}catch(e){return 'ERR '+e.message}};
export const F={logit:v=>v>0?1/(1+Math.exp(-v)):Math.exp(v)/(1+Math.exp(v)),probit:v=>L.new.pnorm(v),cloglog:v=>-Math.expm1(-Math.exp(v)),loglog:v=>Math.exp(-Math.exp(-v)),cauchit:v=>.5+Math.atan(v)/Math.PI};
export function gen(R,n,J,kind){const u=Array.from({length:n},()=>R.pick([()=>R.u()*10,()=>R.int(0,10)])());const g=Array.from({length:n},()=>R.pick(['a','b','c'].slice(0,2)));const s=Array.from({length:n},()=>'s'+R.int(1,8));
 const lat=u.map((v,i)=>.25*v-.02*v*v*(R.x2??0)+(g[i]==='b')*.6*(1+.1*v)+Math.log(1/R.u()-1)*(kind==='scale'?Math.exp(.08*(v-5)):1));const so=lat.slice().sort((a,b)=>a-b);const cuts=Array.from({length:J-1},(_,j)=>so[Math.floor(n*(j+1)/J)]);const y=lat.map(v=>String(cuts.filter(c=>v>c).length+1));return{u,g,s,y}}
export const eq=(a,b,tol)=>a===b||(typeof a==='number'&&typeof b==='number'&&(Math.abs(a-b)<=tol*(1e-3+Math.abs(b))||(Number.isNaN(a)&&Number.isNaN(b))));
export const flat=v=>v===undefined?[]:typeof v==='string'?[v]:Array.isArray(v)?v.flat(3):[v];
