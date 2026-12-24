// general model: own marginal covariance and own maximiser
import * as N from '../lib/new.mjs';import {rng,LL,bfgs,nm,pairIdx,chol} from './h.mjs';
const SP={SPEXP:(d,r)=>Math.exp(-d/r),SPGAU:(d,r)=>Math.exp(-((d/r)**2)),SPLIN:(d,r)=>d<r?1-d/r:0,SPRAT:(d,r)=>1/(1+(d/r)**2),SPSPH:(d,r)=>d<r?1-1.5*d/r+.5*(d/r)**3:0,CAR:(d,r)=>r**d};
export const nt=t=>t.struct==='GEN'?t.Z[0].length:['HCS','DIAG','UN','HAR'].includes(t.struct)?t.lev.length:1;
export const nr=t=>t.struct==='GEN'?t.Z[0].length*(t.Z[0].length-1)/2:['ID','DIAG'].includes(t.struct)?0:t.struct==='UN'?t.lev.length*(t.lev.length-1)/2:1;
export function Rm(t,r){const s=t.struct,q=s==='GEN'?t.Z[0].length:t.lev.length;return Array.from({length:q},(_,i)=>Array.from({length:q},(_,j)=>i===j?1:s==='ID'||s==='DIAG'?0:s==='AR'||s==='HAR'?r[0]**Math.abs(i-j):s==='UN'||s==='GEN'?r[pairIdx(q,i,j)]:r[0]))}
export function psd(R){return chol(R.map((r,i)=>r.map((v,j)=>i===j?1+1e-10:v)))!==null}
export function cov(D,th){// D:{k,V,sig:[codes],terms:[{struct,in,lev,out,Z?,co?}]}, th {sigma2,terms:[{t,r}]}
 const k=D.k,M=D.V.map(r=>r.slice());
 D.sig.forEach((g,s)=>{for(let a=0;a<k;a++)for(let b=0;b<k;b++)if(g[a]===g[b])M[a][b]+=th.sigma2[s]});
 for(const [ti,t] of D.terms.entries()){const {t:tt,r}=th.terms[ti];const f=SP[t.struct];const Q=f?null:Rm(t,r).map((row,i)=>row.map((c,j)=>c*Math.sqrt((tt[i]??tt[0])*(tt[j]??tt[0]))));
  for(let a=0;a<k;a++)for(let b=0;b<k;b++)if(t.out[a]===t.out[b]){let c;if(f){const d=Math.hypot(...t.co[a].map((v,i)=>v-t.co[b][i]));c=tt[0]*(d===0?1:f(d,r[0]))}else if(t.Z){c=0;for(let i=0;i<Q.length;i++)for(let j=0;j<Q.length;j++)c+=t.Z[a][i]*Q[i][j]*t.Z[b][j]}else c=Q[t.in[a]][t.in[b]];M[a][b]+=c}}
 return M}
export function plan(D,fix){// fix {sigma2:[..null],terms:[{t:[],r:[]}]}
 const F=[];fix.sigma2.forEach((v,i)=>{if(v===null)F.push({g:'s',i})});fix.terms.forEach((z,ti)=>{z.t.forEach((v,i)=>{if(v===null)F.push({g:'t',ti,i})});z.r.forEach((v,i)=>{if(v===null)F.push({g:'r',ti,i})})});
 const J=ti=>D.terms[ti].lev.length;
 const dec=w=>{const th={sigma2:fix.sigma2.slice(),terms:fix.terms.map(z=>({t:z.t.slice(),r:z.r.slice()}))};F.forEach((q,c)=>{const v=w[c];if(q.g==='s')th.sigma2[q.i]=v*v;else if(q.g==='t')th.terms[q.ti].t[q.i]=v*v/(D.sz?.[q.ti]?.[q.i]??1)**2;else{const s=D.terms[q.ti].struct;const lo=s==='CS'||s==='HCS'?-1/(J(q.ti)-1):s==='CAR'?0:-1;th.terms[q.ti].r[q.i]=SP[s]&&s!=='CAR'?Math.exp(v):lo+(1-lo)*(1+Math.sin(v))/2}});return th};
 const enc=th=>F.map(q=>{if(q.g==='s')return Math.sqrt(th.sigma2[q.i]);if(q.g==='t')return Math.sqrt(th.terms[q.ti].t[q.i])*(D.sz?.[q.ti]?.[q.i]??1);const s=D.terms[q.ti].struct,lo=s==='CS'||s==='HCS'?-1/(J(q.ti)-1):s==='CAR'?0:-1,r=th.terms[q.ti].r[q.i];return SP[s]&&s!=='CAR'?Math.log(r):Math.asin(Math.max(-1,Math.min(1,2*(r-lo)/(1-lo)-1)))});
 const ok=th=>D.terms.every((t,ti)=>(t.struct!=='UN'&&t.struct!=='GEN')||psd(Rm(t,th.terms[ti].r)));
 const f=w=>{const th=dec(w);return ok(th)?-LL(D.y,cov(D,th),D.X,D.reml).ll:Infinity};
 return{F,dec,enc,ok,f}}
export function maxOwn(D,fix,R,{from,starts=8,polish=true}={}){const P=plan(D,fix);if(!P.F.length)return{ll:-P.f([]),th:P.dec([])};let best={f:Infinity};
 const S=[];if(from)S.push(P.enc(from).map(v=>v+.02*R.n()));for(let s=0;s<starts;s++){for(let tr=0;tr<300;tr++){const w=P.F.map(q=>q.g==='r'?(D.terms[q.ti].struct.startsWith('SP')?Math.log(.2+3*R.u()):(R.u()-.5)*Math.PI*(s%2?1:.5)):R.u()*(R.u()<.3?.1:1));if(Number.isFinite(P.f(w))){S.push(w);break}}}
 for(const w of S){if(!Number.isFinite(P.f(w)))continue;const r=bfgs(P.f,w,60);if(r.f<best.f)best=r}
 if(polish){for(let i=0;i<2;i++){const r=nm(P.f,best.x,.1,1200);if(r.f<best.f)best=r}}
 return{ll:-best.f,th:best.x&&P.dec(best.x)}}
export const thOf=f=>({sigma2:f.sigma2,terms:[{t:f.tau2,r:f.rho},{t:f.gamma2,r:f.phi}]});
