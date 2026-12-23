import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {R,Z,A,pick,T,near,mean} from './lib.mjs';
let bad={};const B=(k,o)=>{(bad[k]??=[]).push(o)};
// PaBa from the definition in whole numbers
const paba=(x,y)=>{const n=x.length;let s=0;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)s+=Math.sign(x[j]-x[i])*Math.sign(y[j]-y[i]);const pos=s>=0;const S=[];let K=0;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const dx=x[j]-x[i],dy=y[j]-y[i];if(!dx&&!dy)continue;let v=dx?dy/dx:(pos?Infinity:-Infinity);if(v===(pos?-1:1))continue;S.push(v);if(pos?v<-1:v>1)K++}S.sort((a,b)=>a-b);const M=S.length,k=pos?K:-K;const at=i=>S[i-1];const b=M%2?at((M+1)/2+k):Math.tan((Math.atan(at(M/2+k))+Math.atan(at(M/2+1+k)))/2);return {b,M,k,S}};
const med=v=>{v=[...v].sort((a,b)=>a-b);const n=v.length;return (v[(n-1)>>1]+v[n>>1])/2};
let nn=0;const t0=Date.now();
while(Date.now()-t0<30000){nn++;const n=6+Math.floor(R()*20),neg=R()<.25;const sp=pick([5,12,40]);const x=A(n,()=>Math.round(20+sp*R())),y=x.map(v=>Math.round((neg?70-v:v)+pick([1,3,6])*Z()));
 const u=pick([1,.1,.01,1000]);const X=x.map(v=>u<1?v/Math.round(1/u):v*u),Y=y.map(v=>u<1?v/Math.round(1/u):v*u);
 const d=paba(x,y);
 for(const m of ['PaBa','PaBaLarge','TS','PBequi']){const r=T(()=>N.mcreg(X,Y,{methodReg:m,methodCi:'analytical'})),r1=T(()=>N.mcreg(x,y,{methodReg:m,methodCi:'analytical'})),o=T(()=>O.mcreg(x,y,{methodReg:m,methodCi:'analytical'}));
  if(!!r.err!==!!r1.err){B('uerr'+m,[r.err,r1.err,x,y,u]);continue}if(r.err)continue;
  const f=r=>[r.slope.estimate,...r.slope.confInt,r.slope.se??NaN,r.cusum?.nPos??0,r.cusum?.nNeg??0,r.cusum?.maxCusum??0];const a=f(r),b=f(r1),c=o.err?null:f(o);
  a.forEach((v,i)=>{if(!near(v,b[i],1e-6)&&Math.abs(v-b[i])>1e-9)B('unit '+m+i,[v,b[i],u,x,y])});
  if(m==='PaBa'&&!near(b[0],d.b,1e-10)&&Math.abs(b[0]-d.b)>1e-12)B('def',[b[0],d.b,c?.[0],x,y]);
  if(m==='PaBaLarge'&&Math.abs(Math.atan(b[0])-Math.atan(d.b))>1e-4)B('defL',[b[0],d.b,x,y]);
  if(c)b.forEach((v,i)=>{if(!near(v,c[i],1e-7)&&Math.abs(v-c[i])>1e-9)B('old '+m+i,[v,c[i],x,y])});
  if(b[1]>b[0]+1e-9||b[2]<b[0]-1e-9)B('contain '+m,[b,x,y]);
  if(m==='PaBa'){const res=x.map((v,i)=>y[i]-d.b*v);const m0=med(res);const l=res.filter(v=>v>m0+1e-9).length,L=res.filter(v=>v<m0-1e-9).length;if(l!==b[4]||L!==b[5])B('cus',[l,L,b[4],b[5],x,y])}
 }
 // swap x,y: slope inverse for PaBa (n symmetric)
 const s1=T(()=>N.mcreg(x,y,{methodReg:'PBequi',methodCi:'analytical'})),s2=T(()=>N.mcreg(y,x,{methodReg:'PBequi',methodCi:'analytical'}));if(!s1.err&&!s2.err&&s1.slope.estimate&&Math.abs(s1.slope.estimate*s2.slope.estimate-1)>1e-8)B('equi swap',[s1.slope.estimate,s2.slope.estimate,x,y]);
}
console.log(nn);for(const k in bad)console.log(k,bad[k].length,JSON.stringify(bad[k].slice(0,2)).slice(0,500));
