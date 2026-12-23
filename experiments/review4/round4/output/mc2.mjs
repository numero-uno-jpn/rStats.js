import {N,M,O,rng,nrm,T} from './c.mjs';
// BCa intervals excluding the estimate, on whole-number data
const r=rng(7);const t0=Date.now();const R={};const ex=[];
while(Date.now()-t0<50000){
 const m=["PaBa","PBequi","TS","Deming","LinReg"][Math.floor(r()*5)];const n=[15,20,30,40][Math.floor(r()*4)];const hi=[10,20,60][Math.floor(r()*3)];
 const x=[],y=[];for(let i=0;i<n;i++){const v=1+hi*r();x.push(Math.max(1,Math.round(v+.3*nrm(r))));y.push(Math.max(1,Math.round(v+(hi>20?1:.4)*nrm(r))))}
 const o={methodReg:m,methodCi:"bootstrap",methodBootstrapCi:"BCa",rngSeed:3,nsamples:499};
 const q=T(()=>N.mcreg(x,y,{...o,methodBootstrapCi:"quantile"}));if(q.err)continue;
 for(const [nm,L] of [["N",N],["M",M],["O",O]]){const a=T(()=>L.mcreg(x,y,o));if(a.err)continue;const k=m+hi+nm;R[k]??=[0,0,0];R[k][0]++;
  const s=a.slope;const out=s.confInt[0]>s.estimate+1e-9||s.confInt[1]<s.estimate-1e-9;R[k][1]+=out;R[k][2]+=s.confInt[1]-s.confInt[0]<1e-9&&q.slope.confInt[1]-q.slope.confInt[0]>1e-6;
  if(out&&nm=="N"&&ex.length<4)ex.push(JSON.stringify([m,x,y,s,q.slope.confInt,O.mcreg(x,y,o).slope.confInt]))}
}
console.table(R);console.log(ex.join("\n"));
