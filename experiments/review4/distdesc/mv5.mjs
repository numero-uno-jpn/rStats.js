import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs';const I=Infinity;
const cr=(k,rho)=>Array.from({length:k},(_,i)=>Array.from({length:k},(_,j)=>i===j?1:rho));
for(const [df,k,rho] of [[1e6,3,.2],[1e15,3,.2],[2e15,3,.2],[I,3,.2],[30,5,.5],[2,3,.5],[.5,4,.3],[.1,3,.5],[.05,2,.5]])for(const [tail,p] of [['both.tails',.95],['lower.tail',.05],['upper.tail',.999]]){const corr=cr(k,rho);
 let t=Date.now();let q;try{q=N.qmvt(p,df,{corr,tail})}catch(e){q=e.message}const t1=Date.now()-t;t=Date.now();let o='-';if(t1<4000)try{o=O.qmvt(p,df,{corr,tail})}catch(e){o='E'}const t2=Date.now()-t;
 const L=tail==='both.tails'?Array(k).fill(-q):tail==='lower.tail'?Array(k).fill(-I):Array(k).fill(q),U=tail==='upper.tail'?Array(k).fill(I):Array(k).fill(q);let back;try{back=N.pmvt(L,U,df,{corr})}catch(e){back=e.message}
 console.log(df,k,tail,p,q,JSON.stringify(back),'ms',t1,'old',o,t2);}
