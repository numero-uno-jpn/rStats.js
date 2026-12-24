import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs';
const I=Infinity;const simpson=(f,lo,hi,M)=>{const h=(hi-lo)/M;let S=0;for(let i=0;i<=M;i++)S+=f(lo+i*h)*(i===0||i===M?1:i%2?4:2);return S*h/3};
function ref(a,b,l,df,M,m2){const k=a.length,sd=l.map(v=>Math.sqrt(1-v*v));
 const inner=s=>simpson(x=>{let p=N.dnorm(x);for(let i=0;i<k&&p>0;i++){const A=(a[i]===-I?a[i]:a[i]*s),B=b[i]===I?b[i]:b[i]*s;p*=N.pnorm((B-l[i]*x)/sd[i])-N.pnorm((A-l[i]*x)/sd[i])}return p},-8.5,8.5,m2);
 return simpson(z=>N.dnorm(z)*inner(Math.sqrt(N.qchisq(N.pnorm(z),df)/df)),-7,7,M);}
for(const [a,b,l,df] of [[[-I,21.357948748890767,-I,13.717932693826999],[24.033741430350858,I,17.273447611589454,I],[-0.4487768745515496,-0.025646397890523077,0.7097385630011559,-0.658012683922425],0.12317960120065287],[[-10.980029872111496,-I,-I],[52.65999383353089,54.55582696403852,23.068998532065738],[0.2777806707657874,0.21144007598049938,0.8375729497522116],.14054330587351693]]){
 const corr=l.map((x,i)=>l.map((y,j)=>i===j?1:x*y));
 console.log([140,500,2000].map(M=>ref(a,b,l,df,M,120)),ref(a,b,l,df,500,400),N.pmvt(a,b,df,{corr}),N.pmvt(a,b,df,{corr,abseps:1e-8,maxpts:1e6}),O.pmvt(a,b,df,{corr}));}
// quantiles
for(const [df,k,rho] of [[.1,3,.5],[.05,2,.5],[.5,4,.3],[2,3,.5],[30,5,.5],[1e6,3,.2],[1e15,3,.2],[2e15,3,.2],[I,3,.2]]){const corr=Array.from({length:k},(_,i)=>Array.from({length:k},(_,j)=>i===j?1:rho));
 for(const tail of ['both.tails','lower.tail','upper.tail'])for(const p of [.05,.95,.999]){ let q,o;try{q=N.qmvt(p,df,{corr,tail})}catch(e){q=e.message} try{o=O.qmvt(p,df,{corr,tail})}catch(e){o='E'};
  let back;try{const L=tail==='both.tails'?Array(k).fill(-q):tail==='lower.tail'?Array(k).fill(-I):Array(k).fill(q),U=tail==='upper.tail'?Array(k).fill(I):Array(k).fill(q);back=N.pmvt(L,U,df,{corr}).value}catch(e){back=e.message}
  if(!(Math.abs(back-p)<3e-5))console.log('q',df,k,rho,tail,p,q,back,o);}}
for(const s of [1e-12,1e-3,1,1e3,1e8,1e150]){const sig=[[s*s,.3*s*2*s],[.3*s*2*s,4*s*s]];console.log(s,N.qmvnorm(.95,{sigma:sig})/s,N.qmvt(.95,5,{sigma:sig,tail:'lower.tail'})/s,N.qmvnorm(.3,{sigma:[[s*s]],tail:'lower.tail'})/s)}
