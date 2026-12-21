// 1.32.0 prototype (not part of the library): StructTS (level / trend / BSM) with a plain Kalman filter and rStats.js's own optim (L-BFGS-B),
// to see whether R's fits are reproduced: init = 1 in units of var(x)/100, P0 = 1e6 var(x)/100 in every entry of the matrix, a0 = (x1, 0, ...),
// objective 0.5 (sum log F + sum v^2 / F) / N, prediction before every observation. Run from experiments/: node ts132-prototype-structts.mjs
// Results: oracle/ts132-behaviour.md. Needs dist/ (npm run build).
import { optim } from "../dist/entries/numerics.js";
import fs from "fs";
const D = JSON.parse(fs.readFileSync("./ts132-data.json"));
const mm = (A,B)=>A.map((r,i)=>B[0].map((_,j)=>r.reduce((s,_,k)=>s+A[i][k]*B[k][j],0)));
const tr = (A)=>A[0].map((_,j)=>A.map(r=>r[j]));
const add = (A,B)=>A.map((r,i)=>r.map((v,j)=>v+B[i][j]));
function model(type, freq, th, vx, y) {
  const np = type==="level"?1:type==="trend"?2:3; const p = type==="level"?1:type==="trend"?2:2+freq-1;
  const T = Array.from({length:p},()=>Array(p).fill(0)); const Z = Array(p).fill(0); Z[0]=1; const V = Array.from({length:p},()=>Array(p).fill(0));
  T[0][0]=1; V[0][0]=th[0]*vx;
  if (type!=="level"){ T[0][1]=1; T[1][1]=1; V[1][1]=th[1]*vx; }
  if (type==="BSM"){ Z[2]=1; for(let j=2;j<p;j++) T[2][j]=-1; for(let j=3;j<p;j++) T[j][j-1]=1; V[2][2]=th[2]*vx; }
  const h = th[np]*vx; return {T,Z,V,h,p};
}
function negll(type,freq,y,vx,th){
  const {T,Z,V,h,p}=model(type,freq,th,vx,y); let a=Array(p).fill(0); a[0]=y[0]; let P=Array.from({length:p},()=>Array(p).fill(1e6*vx));
  let S1=0,S2=0,N=0;
  for (let t=0;t<y.length;t++){
    a=T.map(r=>r.reduce((s,v,k)=>s+v*a[k],0)); P=add(mm(mm(T,P),tr(T)),V);
    if(!Number.isNaN(y[t])){ const PZ=P.map(r=>r.reduce((s,v,k)=>s+v*Z[k],0)); const F=Z.reduce((s,v,k)=>s+v*PZ[k],0)+h; const v=y[t]-Z.reduce((s,z,k)=>s+z*a[k],0);
      S1+=Math.log(F); S2+=v*v/F; N++; a=a.map((x,i)=>x+PZ[i]*v/F); P=P.map((r,i)=>r.map((x,j)=>x-PZ[i]*PZ[j]/F)); }
  }
  return 0.5*(S1+S2)/N;
}
function fit(type,freq,y){ const n=y.length; const m=y.reduce((a,b)=>a+b)/n; const vx=y.reduce((a,b)=>a+(b-m)**2,0)/(n-1)/100; const np=(type==="level"?2:type==="trend"?3:4);
  const r=optim(Array(np).fill(1),(th)=>negll(type,freq,y,vx,th),{method:"L-BFGS-B",lower:Array(np).fill(0),upper:Array(np).fill(Infinity)});
  return {coef:r.par.map(x=>x*vx),code:r.convergence,counts:r.counts,loglik:-n*r.value-0.5*n*Math.log(2*Math.PI)}; }
const lg=(a)=>a.map(Math.log10);
const t=(l,f)=>console.log(l,JSON.stringify(f));
t("nile level",fit("level",1,D.Nile)); console.log("R   1469.14663 15098.5771 ll -643.200988");
t("ukgas trend",fit("trend",4,lg(D.UKgas))); console.log("R   0 2.93535792e-6 0.0303123929 ll 20.6918339");
t("ukgas bsm",fit("BSM",4,lg(D.UKgas))); console.log("R   0 1.73300294e-5 7.13694025e-4 3.67797589e-4 ll 153.999297");
t("jj bsm",fit("BSM",4,lg(D.JohnsonJohnson))); console.log("R   1.94804041e-4 6.54751878e-6 4.13763437e-4 2.64743995e-4 ll 128.045172");
t("airp bsm",fit("BSM",12,D.AirPassengers.map(Math.log))); console.log("R   7.71849925e-4 0 1.39690646e-3 0 ll 162.709009");
