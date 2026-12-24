import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {rng,rd} from './lib.mjs';
const r=rng(5);const c={};const say=(k,...a)=>{c[k]=(c[k]||0)+1;if(c[k]<7)console.log(k,...a.map(x=>typeof x==='string'?x:JSON.stringify(x)))};
const pick=a=>a[Math.floor(r()*a.length)];
for(let it=0;it<30000;it++){const n=2+Math.floor(r()*40),dec=pick([0,1,2,3]);const m=10**dec;
 const ints=Array.from({length:n},()=>Math.round((r()<.1?5:1)*(r()-.3)*pick([20,60,300])));const x=ints.map(v=>v/m);
 // boxplot: compare to integers
 const coef=pick([1.5,1.5,1,2,3,.5]);
 const A=N.boxplotStats(x,{coef}),B=N.boxplotStats(ints,{coef});
 if(A.out.length!==B.out.length||rd(A.stats[0],B.stats[0]/m)>1e-12||rd(A.stats[4],B.stats[4]/m)>1e-12) say('box',ints,m,coef,A,B);
 const f=pick([1e-6,1e6,0.1,1/3]);const C=N.boxplotStats(x.map(v=>v*f),{coef});if(C.out.length!==B.out.length)say('box scale',ints,m,f,coef,C.out,B.out);
 // quantile
 const p=Math.floor(r()*101)/100;for(const type of [1,2,3,4,5,6,7,8,9]){const s=[...ints].sort((a,b)=>a-b);
  // exact rational: p = P/100
  const P=Math.round(p*100);const mm={1:[0,1],2:[0,1],3:[-1,2],4:[0,1],5:[1,2],6:null,7:null,8:null,9:null}[type];
  let num,den; if(mm){num=2*n*P+ (type===3?-100:type===5?100:0);den=200;}else if(type===6){num=(n+1)*P;den=100}else if(type===7){num=(n-1)*P+100;den=100}else if(type===8){num=(3*n+1)*P+100;den=300}else{num=(4*n+1)*2*P+3*100;den=800}
  const j=Math.floor(num/den),g=num-j*den;let ga=g/den;if(type===1)ga=g>0?1:0;if(type===2)ga=g>0?1:.5;if(type===3)ga=g===0&&j%2===0?0:1;
  const at=i=>s[Math.max(0,Math.min(n-1,i-1))];const q=at(j)*(1-ga)+at(j+1)*ga;
  const got=N.quantile(ints,p,{type});if(Math.abs(got-q)>1e-9)say('quantile',type,n,p,got,q,O.quantile(ints,p,{type}));}
 // trim
 const T=Math.floor(r()*51);const t=T/100;if(T<50){const lo=Math.floor(n*T/100);const s=[...ints].sort((a,b)=>a-b).slice(lo,n-lo);const q=s.reduce((a,b)=>a+b,0)/s.length;if(Math.abs(N.mean(ints,{trim:t})-q)>1e-9)say('trim',n,t,N.mean(ints,{trim:t}),q)}
 // cut with number of intervals: scale invariance
 const k=2+Math.floor(r()*9);if(new Set(ints).size>1){for(const right of [true,false]){const a=N.cut(x,k,{right}),b=N.cut(ints,k,{right});if(JSON.stringify(a)!==JSON.stringify(b)){ // exact assignment
   const mn=Math.min(...ints),mx=Math.max(...ints);const ex=ints.map(v=>{const u=(v-mn)*k,R=mx-mn;let q=Math.floor(u/R);if(right&&u%R===0)q--;return Math.max(0,Math.min(k-1,q))+1});const cc=a.codes??a;say('cut',ints,m,k,right,JSON.stringify(b)===JSON.stringify(ex)?'ints exact':'ints off',JSON.stringify(a)===JSON.stringify(ex)?'dec exact':'dec off')}}}
}
console.log(c);
