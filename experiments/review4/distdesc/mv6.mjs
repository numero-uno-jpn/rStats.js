import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs';const I=Infinity;
const cr=(k,rho)=>Array.from({length:k},(_,i)=>Array.from({length:k},(_,j)=>i===j?1:rho));let t=Date.now();
console.log(O.qmvt(.95,30,{corr:cr(5,.5)}),Date.now()-t);
for(const s of [1e-12,1e-3,1/65,1,1e3,1e8,1e150]){const sig=[[s*s,.3*s*2*s],[.3*s*2*s,4*s*s]];console.log(s,N.qmvnorm(.95,{sigma:sig})/s,N.qmvt(.95,5,{sigma:sig,tail:'lower.tail'})/s,N.qmvnorm(.3,{sigma:[[s*s]],tail:'lower.tail'})/s)}
console.log(N.qmvnorm(.9,{sigma:[[1e-10,0],[0,1e10]]}),N.qnorm(.95)*1e5, N.qmvnorm(.9,{sigma:[[1e-20,0],[0,1]]}),N.qnorm(.95));
// matrices: PSD check
const tr=(m,o={})=>{try{return N.pmvnorm(m.map(()=>-1),m.map(()=>1.5),{[o.s?'sigma':'corr']:m}).value}catch(e){return e.message}};
const r2=v=>Math.round(v*100)/100;
const tuk=k=>{const C=[];for(let i=0;i<k;i++)for(let j=i+1;j<k;j++){const v=Array(k).fill(0);v[i]=1;v[j]=-1;C.push(v)}return C.map(x=>C.map(y=>x.reduce((s,a,i)=>s+a*y[i],0)/2))};
for(const k of [3,4,5])console.log(k,tr(tuk(k)),tr(tuk(k).map(r=>r.map(v=>v===.5?.4999:v))));
const uneq=(n)=>{const k=n.length,C=[];for(let i=0;i<k;i++)for(let j=i+1;j<k;j++){const v=Array(k).fill(0);v[i]=1;v[j]=-1;C.push(v)}const V=C.map(x=>C.map(y=>x.reduce((s,a,i)=>s+a*y[i]/n[i],0)));return V.map((r,i)=>r.map((v,j)=>v/Math.sqrt(V[i][i]*V[j][j])))};
for(const n of [[5,9,13],[4,7,11,30],[3,50,8,12]]){const e=uneq(n);for(const d of [100,1000,1e4,1e6]){const R=e.map(r=>r.map(v=>Math.round(v*d)/d));console.log(n.join(),d,tr(R),tr(e))}}
console.log(tr([[1,.9,-.9],[.9,1,.9],[-.9,.9,1]]),tr([[1,1,1],[1,1,1],[1,1,1]]),tr([[1,1.001],[1.001,1]]),tr([[4e-12,1e-12],[1e-12,1e-12]],{s:1}));
