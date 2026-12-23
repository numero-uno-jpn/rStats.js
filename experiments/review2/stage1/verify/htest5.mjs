import * as m from "../../stage1/lib/rstats.mjs";
const N=NaN,Y=[[42,40,42],[56,54,55],[33,37,N],[49,48,49],[50,52,53],[56,55,56],[46,48,50],[59,60,63]];
const r=m.ICC(Y);console.log("F1",JSON.stringify(r).slice(0,900));
// REML criterion by hand: V = s I + a (same subject) + b (same rater)
const c=[];Y.forEach((w,i)=>w.forEach((v,j)=>{if(!Number.isNaN(v))c.push([i,j,v])}));
const crit=(a,b,s)=>{const n=c.length,V=c.map(p=>c.map(q=>(p===q?s:0)+(p[0]===q[0]?a:0)+(p[1]===q[1]?b:0)));
 const L=V.map(()=>Array(n).fill(0));let ld=0;for(let i=0;i<n;i++)for(let j=0;j<=i;j++){let t=V[i][j];for(let k=0;k<j;k++)t-=L[i][k]*L[j][k];if(i===j){L[i][i]=Math.sqrt(t);ld+=Math.log(t)}else L[i][j]=t/L[j][j]}
 const f=b=>{const z=[];for(let i=0;i<n;i++){let t=b[i];for(let k=0;k<i;k++)t-=L[i][k]*z[k];z.push(t/L[i][i])}return z},o=f(c.map(()=>1)),y=f(c.map(p=>p[2])),d=(u,v)=>u.reduce((s,x,i)=>s+x*v[i],0);
 return ld+Math.log(d(o,o))+d(y,y)-d(o,y)**2/d(o,o)};
console.log("criterion (smaller is better): library",crit(67.14,0,2.358),"claimed optimum",crit(65.98,.533,1.864));
const ct=[1.2,2.5,3.1,3.3,4,4.4,5.2,6.1,7.5,9],cs=[3.5,4.8,5.5,6.6,7,7.9,8.8,9.9,11,14.5],y=[...ct.map(()=>0),...cs.map(()=>1)];
for(const k of ["logistic","cauchy","normal"])console.log("F2",k,[1,1e-4,1e-9,1e-12].map(s=>m.smoothRoc(m.roc(y,[...ct,...cs].map(v=>v*s)),{method:"fitdistr",densityControls:k,densityCases:k}).auc));
