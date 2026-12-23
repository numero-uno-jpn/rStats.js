import * as A from '../lib/new.mjs';import * as O from '../lib/old.mjs';import * as M from '../lib/mid.mjs';import{mk,lls,tric}from'./u.mjs';
for(const seed of process.argv.slice(2).map(Number)){const R=mk(seed);const n=R.int(10,50),L=R.int(4,10),dl=R.int(2,8),jit=10**-dl;const shape=R.pick(['lev','levsome','grid']);
const x=Array.from({length:n},(_,i)=>shape==='grid'?+(i+jit*(R.u()-.5)).toFixed(9):R.int(1,L)+(shape==='lev'||R.u()<.3?jit*(R.u()-.5):0));const y=x.map(v=>30+5*Math.sin(v/2)+R.N());
const span=R.pick([.3,.4,.5,.6,.75,.75,1]),degree=R.pick([1,2]);const f=[A,M,O].map(Z=>Z.loess(x,y,{span,degree}));
const lo=Math.min(...x),hi=Math.max(...x);let b=[0];for(let k=1;k<60;k++){const v=lo+(hi-lo)*k/60;const p=[A,M,O].map((Z,i)=>Z.predictLoess(f[i],[v]).fit[0]);const e=lls(x,y,tric(x,v,span,x.map(()=>1)),v,degree);if(e.g<5&&Math.abs(p[0]-e.v)>b[0])b=[Math.abs(p[0]-e.v),v,...p,e.v]}
console.log(seed,n,span,degree,'q',Math.floor(n*span+1e-5),b.join(' '));const c=f[0].loessState.centre[0];
console.log(f[0].loessState.vertices.v.map((q,i)=>`${(q+c).toPrecision(8)} ${f.map(z=>{const o=z.loessState.vertices.ops[i];return o?(o.value.reduce((a,l,j)=>a+l*y[j],0).toFixed(1)+','+o.slope.reduce((a,l,j)=>a+l*y[j],0).toPrecision(3)):'-'}).join(' | ')}`).join('\n'));
console.log([...x.keys()].sort((a,b)=>x[a]-x[b]).map(i=>x[i].toPrecision(9)+','+y[i].toFixed(2)).join('  '))}
