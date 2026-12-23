import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {R,Z,A,pick,T,near,mean,shuffle} from './lib.mjs';
const crit=(cells,s,r,e)=>{const n=cells.length;const V=A(n,i=>A(n,j=>(cells[i].i===cells[j].i?s:0)+(cells[i].j===cells[j].j?r:0)+(i===j?e:0)));const L=A(n,()=>A(n,()=>0));let ld=0;for(let i=0;i<n;i++)for(let j=0;j<=i;j++){let t=V[i][j];for(let k=0;k<j;k++)t-=L[i][k]*L[j][k];if(i===j){if(!(t>0))return Infinity;L[i][i]=Math.sqrt(t);ld+=2*Math.log(L[i][i])}else L[i][j]=t/L[j][j]}
 const sv=b=>{const z=[];for(let i=0;i<n;i++){let t=b[i];for(let k=0;k<i;k++)t-=L[i][k]*z[k];z.push(t/L[i][i])}return z};const u=sv(A(n,()=>1)),v=sv(cells.map(c=>c.y));const uu=u.reduce((a,b)=>a+b*b,0),uv=u.reduce((a,b,i)=>a+b*v[i],0),vv=v.reduce((a,b)=>a+b*b,0);return ld+Math.log(uu)+vv-uv*uv/uu};
let bad={};const B=(k,o)=>{(bad[k]??=[]).push(o)};let c=0;
const first=T(()=>N.ICC([[9,2,5,8],[6,1,3,NaN],[8,4,6,8],[7,1,NaN,6],[10,5,6,9],[6,2,4,7]]));
const t0=Date.now();
while(Date.now()-t0<40000){const n=3+Math.floor(R()*4),k=2+Math.floor(R()*3);const a=A(n,()=>pick([0,1,3])*Z()),b=A(k,()=>pick([0,1,3])*Z()),se=pick([.3,1,0,.05]);const dg=pick([0,1,2]);const y=A(n,i=>A(k,j=>R()<.25?NaN:+(+(a[i]+0).toFixed(dg)+ +b[j].toFixed(dg)+ +(se*Z()).toFixed(dg)).toFixed(dg)));
 if(!y.flat().some(Number.isNaN))continue;{const N0=y.flat().filter(v=>!Number.isNaN(v)).length,S=y.filter(r=>r.some(v=>!Number.isNaN(v))).length,K=A(k,j=>y.some(r=>!Number.isNaN(r[j]))).filter(Boolean).length;if(N0<S+K)continue}
 const r=T(()=>N.ICC(y));if(r.err){B(r.err,[y]);continue}c++;
 const vc=r.variances;const cells=[];y.forEach((row,i)=>row.forEach((v,j)=>Number.isNaN(v)||cells.push({i,j,y:v})));
 // unit/order invariance
 const f=r=>r.results.flatMap(q=>[q.ICC,q.F,q.pValue,q.lower,q.upper]);
 const pi=shuffle(A(n,i=>i)),pj=shuffle(A(k,i=>i));const r2=T(()=>N.ICC(pi.map(i=>pj.map(j=>y[i][j]*10+300))));
 if(r2.err)B('inv err',[r2.err,y]);else if(r.results)f(r).forEach((v,i)=>{if(!near(v,f(r2)[i],1e-4)&&Math.abs(v-f(r2)[i])>1e-5)B('inv',[v,f(r2)[i],i,y])});
 globalThis.last=[y,r];
 if(r.anova??vc){}
 const MS=r.meanSquares??r.stats;if(vc){const s=vc.subject??vc[0],q=vc.rater??vc[1],e=vc.residual??vc[2];
  const m=crit(cells,s,q,Math.max(e,1e-12));let best=m,bp;for(let t=0;t<250;t++){const p=t<150?[pick([0,Math.exp(4*Z())]),pick([0,Math.exp(4*Z())]),Math.exp(3*Z())]:(bp??[s,q,e]).map(v=>v*Math.exp(.3*Z()));const w=crit(cells,...p);if(w<best-1e-6){best=w;bp=p}}
  if(best<m-1e-4&&e>0)B('notmin',[m,best,bp,[s,q,e],y])}
}
console.log(c);for(const k in bad)console.log(k,bad[k].length,JSON.stringify(bad[k].slice(0,2)).slice(0,900));
