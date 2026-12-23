import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {R,Z,A,pick,T,near,mean} from './lib.mjs';
import fs from 'fs';let src=fs.readFileSync('t12.mjs','utf8');
const paba=eval(src.match(/const paba=(.*);\nconst med/s)[1]);const med=v=>{v=[...v].sort((a,b)=>a-b);const n=v.length;return (v[(n-1)>>1]+v[n>>1])/2};
let bad={};const B=(k,o)=>{(bad[k]??=[]).push(o)};let nn=0;const t0=Date.now();let ce=0,tot=0,ceo=0;
while(Date.now()-t0<25000){nn++;const n=6+Math.floor(R()*20),neg=R()<.25;const sp=pick([5,12,40]);const x=A(n,()=>Math.round(20+sp*R())),y=x.map(v=>Math.round((neg?70-v:v)+pick([1,3,6])*Z()));
 const d=paba(x,y);if(!(Math.abs(d.b)<1e10))continue;const u=pick([10,100]);const X=x.map(v=>v/u),Y=y.map(v=>v/u);
 const r=T(()=>N.mcreg(X,Y,{methodReg:'PaBa',methodCi:'analytical'}));if(r.err){B(r.err,[x,y]);continue}
 const res=x.map((v,i)=>y[i]-d.b*v),m0=med(res);const l=res.filter(v=>v>m0+1e-9).length,L=res.filter(v=>v<m0-1e-9).length;if(l!==r.cusum.nPos||L!==r.cusum.nNeg)B('cus',[l,L,r.cusum,x,y]);
 const C=Math.round(N.qnorm(.975)*Math.sqrt(n*(n-1)*(2*n+5)/18));
 // definition: M1=(M-C)/2 rounded , slopes at M1+K, M-M1+1+K
 const M1=(d.M-C)/2; const cand=[Math.floor(M1),Math.ceil(M1)].map(m=>[d.S[m+d.k-1],d.S[d.M-m+1+d.k-1]]);const [lo,hi]=r.slope.confInt;
 if(Number.isFinite(lo)&&!(cand.some(c=>c[0]!==undefined&&c[1]!==undefined)&&lo>=cand[0][0]-1e-6&&lo<=cand[1][0]+1e-6))B('lo',[lo,hi,cand,x,y]);
 if(Number.isFinite(hi)&&!(hi<=cand[0][1]+1e-6&&hi>=cand[1][1]-1e-6))B('hi',[lo,hi,cand,x,y]);
 if(!Number.isFinite(lo)&&cand.every(c=>c[0]!==undefined&&c[1]!==undefined&&Math.abs(c[0])<1e9&&Math.abs(c[1])<1e9))B('inf',[lo,hi,cand,x,y]);
}
console.log(nn);for(const k in bad)console.log(k,bad[k].length,JSON.stringify(bad[k].slice(0,2)).slice(0,700));
// coverage TS / PBequi with rounded data
for(const m of ['PaBa','TS','PBequi'])for(const dg of [0,1]){let c=0,co=0,k=0;for(let i=0;i<500;i++){const t=A(30,()=>50+10*R());const f=v=>Number(v.toFixed(dg));const x=t.map(v=>f(v+(m=='TS'?0:Z()))),y=t.map(v=>f(v+Z()));const a=T(()=>N.mcreg(x,y,{methodReg:m,methodCi:'analytical'})),b=T(()=>O.mcreg(x,y,{methodReg:m,methodCi:'analytical'}));if(a.err)continue;k++;if(a.slope.confInt[0]<=1&&a.slope.confInt[1]>=1)c++;if(b.slope.confInt[0]<=1&&b.slope.confInt[1]>=1)co++}console.log(m,dg,c/k,co/k)}
console.log(T(()=>N.mcreg([1,1,1,1,2],[1,2,3,2,4],{methodReg:'LinReg',methodCi:'jackknife'})).warnings);
