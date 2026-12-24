import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs';
let s=12345; const U=()=>{s=(s*1103515245+12345)&0x7fffffff;return (s+0.5)/0x80000000}; let a32=7;const R=()=>{a32|=0;a32=a32+0x6D2B79F5|0;let t=Math.imul(a32^a32>>>15,1|a32);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const Z=()=>Math.sqrt(-2*Math.log(1-R()))*Math.cos(2*Math.PI*R());
console.log(JSON.stringify(N.tTOST([1,2,3,4,5.5],[2,3,5,1,2],{eqb:1,glass:'glass1'}),null,0));
const get=r=>{const e=r.effsize??r.effectSizes??r.smd; return e};
export const smd=(r)=>{const row=r.effsize?.[1]??null;return row};
// coverage
const conf=[[1,1,30,30,2],[1,3,30,30,1],[1,3,10,40,1],[3,1,10,40,1],[1,3,40,10,2],[2,1,60,15,.5],[1,1,8,8,0]];
globalThis.R=R;
for(const ci of ['nct','goulet','t','z'])for(const bc of [true,false]){let out=[];
 for(const [s1,s2,n1,n2,d] of conf)for(const g of ['glass1','glass2']){let cov=0,ex=0,T=300;const sg=g=='glass1'?s1:s2;const m=d*sg;
  for(let k=0;k<T;k++){const x=Array.from({length:n1},()=>m+s1*Z()),y=Array.from({length:n2},()=>s2*Z());
   const r=N.tTOST(x,y,{eqb:1,glass:g,smdCi:ci,biasCorrection:bc});const c=r.smd;const [lo,hi]=c.confInt;if(lo<=d&&d<=hi)cov++;if(!(lo<=c.estimate&&c.estimate<=hi))ex++;}
  out.push((cov/T).toFixed(2)+(ex?'!'+ex:''));}
 console.log(ci,bc,out.join(' '));}
