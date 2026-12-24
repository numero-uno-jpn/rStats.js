import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';
let s=5;const U=()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648};const R=k=>Math.floor(U()*k);
let c={},best=null,tot=0;
for(let r=0;r<20000;r++){const n=5+R(8);const x=Array.from({length:n},()=>(r%2?120+R(9)*.5:36+R(12)/10)),w=x.map(()=>U()<.3?0:(r%4<2?1+R(3):1));const px=x.filter((_,i)=>w[i]>0),pw=w.filter(v=>v>0);if(new Set(px).size<3||px.length==n)continue;tot++;
 const g=(L,a,b)=>{const f=L.ckmeans(a,[1,6],{y:b});return f};const b=g(N,px,pw);
 for(const [nm,L] of [['new',N],['mid',M],['old',O]]){const a=g(L,x,w),ref=nm=='new'?b:g(L,px,pw);const ac=a.cluster.filter((_,i)=>w[i]>0).join();if(ac!==ref.cluster.join()){c[nm]=(c[nm]??0)+1;if(nm=='new'&&(!best||best.n>n))best={n,x,w,bic:a.bic,cl:a.cluster,ref:ref.bic,rcl:ref.cluster}}}
}
console.log(tot,c,JSON.stringify(best));
