import {N,M,O,rng,nrm,T} from './c.mjs';
const r=rng(11);const t0=Date.now();const R={};
const q7=(v,p)=>{const s=[...v].sort((a,b)=>a-b);const h=(s.length-1)*p,l=Math.floor(h);return l+1<s.length?s[l]+(h-l)*(s[l+1]-s[l]):s[l]};
while(Date.now()-t0<52000){
 const m=["PaBa","TS"][Math.floor(r()*2)];const n=30;const hi=30;
 const x=[],y=[];for(let i=0;i<n;i++){const v=5+hi*r();x.push(Math.round(v+.5*nrm(r)));y.push(Math.round(v+.5*nrm(r)))}
 const o={methodReg:m,methodCi:"bootstrap",methodBootstrapCi:"BCa",rngSeed:3+Math.floor(r()*1e5),nsamples:399};
 const a=T(()=>N.mcreg(x,y,o)),b=T(()=>O.mcreg(x,y,o));if(a.err||b.err)continue;
 const B=a.bootstrap.slope,th=a.slope.estimate;const p=(B.filter(v=>v<th-1e-9).length+.5*B.filter(v=>Math.abs(v-th)<=1e-9).length)/B.length;
 const z0=N.qnorm(p),jk=a.jackknife.slope,jm=jk.reduce((s,v)=>s+v)/n;let s2=0,s3=0;for(const v of jk){s2+=(jm-v)**2;s3+=(jm-v)**3}
 const ac=s2<1e-20?0:s3/(6*s2**1.5);const f=z=>q7(B,N.pnorm(z0+(z0+z)/(1-ac*(z0+z))));
 for(const [k,c] of [["new",a.slope.confInt],["old",b.slope.confInt],["mid-rank",[f(-1.96),f(1.96)]],["quantile",[q7(B,.025),q7(B,.975)]]]){
  const K=m+" "+k;R[K]??={n:0,coverTrue1:0,excludesEstimate:0,width:0};R[K].n++;R[K].coverTrue1+=c[0]<=1+1e-9&&c[1]>=1-1e-9;R[K].excludesEstimate+=c[0]>th+1e-9||c[1]<th-1e-9;R[K].width+=c[1]-c[0]}
}
console.table(R);
