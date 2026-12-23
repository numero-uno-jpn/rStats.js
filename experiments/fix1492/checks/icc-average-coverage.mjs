import * as m from "./a.mjs";
m.setSeed(11);const sb=(r,k)=>k*r/(1+(k-1)*r);
const lo=r=>r.lbound??r.lower??r.confInt?.[0]??r.confint?.[0],hi=r=>r.ubound??r.upper??r.confInt?.[1]??r.confint?.[1];
let first=true;
for(const [n,k,ss,sr,se] of [[10,4,1,1,1],[30,3,1,1,1],[10,4,1,.2,1],[10,4,2,1,.5]]){let a=0,b=0,N=3000,ok=0,wa=0,wb=0;const t=ss*ss/(ss*ss+(sr*sr+se*se)/k);
for(let r=0;r<N;r++){const s=m.rnorm(n,{sd:ss}),q=m.rnorm(k,{sd:sr}),X=s.map(v=>q.map(w=>v+w+m.rnorm(1,{sd:se})[0]));
const A=m.icc(X,{model:"twoway",type:"agreement",unit:"average"}),S=m.icc(X,{model:"twoway",type:"agreement",unit:"single"});if(first){console.log(JSON.stringify(A).slice(0,400));first=false}
const l1=lo(A),u1=hi(A),l2=sb(lo(S),k),u2=sb(hi(S),k);if([l1,u1,l2,u2].some(v=>!Number.isFinite(v)))continue;ok++;a+=l1<=t&&t<=u1;b+=l2<=t&&t<=u2;wa+=u1-l1;wb+=u2-l2}
console.log({n,k,ss,sr,se},"used",ok,"coverage irr",(a/ok).toFixed(3),"transform",(b/ok).toFixed(3),"width",(wa/ok).toFixed(3),(wb/ok).toFixed(3))}
