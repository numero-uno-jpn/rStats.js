import * as N from "../lib/new.mjs"; import * as M from "../lib/mid.mjs"; import * as O from "../lib/old.mjs";
export {N,M,O};
export function rng(s){let a=s>>>0;const u=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};
 u.n=()=>Math.sqrt(-2*Math.log(1-u()))*Math.cos(2*Math.PI*u());return u;}
// log-lik from covariance builder. d={y,V(vec or mat),X}; 
export function loglik(d,cov,method="REML"){const k=d.y.length,p=d.X[0].length;const A=[];
 for(let i=0;i<k;i++){const r=new Float64Array(i+1);for(let j=0;j<=i;j++)r[j]=(Array.isArray(d.V[0])?d.V[i][j]:(i===j?d.V[i]:0))+cov[i][j];A.push(r);}
 let ld=0;const W=d.X.map((r,i)=>[...r,d.y[i]]);
 for(let i=0;i<k;i++){const Li=A[i];for(let j=0;j<i;j++){let s=Li[j];const Lj=A[j];for(let a=0;a<j;a++)s-=Li[a]*Lj[a];Li[j]=s/Lj[j];}
  let s=Li[i];for(let a=0;a<i;a++)s-=Li[a]*Li[a];if(!(s>0))return -Infinity;Li[i]=Math.sqrt(s);ld+=Math.log(s);
  for(let c=0;c<=p;c++){let v=W[i][c];for(let a=0;a<i;a++)v-=Li[a]*W[a][c];W[i][c]=v/Li[i];}}
 // gram-schmidt
 let ldx=0;for(let c=0;c<p;c++){let n=0;for(let i=0;i<k;i++)n+=W[i][c]**2;ldx+=Math.log(n);for(let e=c+1;e<=p;e++){let s=0;for(let i=0;i<k;i++)s+=W[i][c]*W[i][e];s/=n;for(let i=0;i<k;i++)W[i][e]-=s*W[i][c];}}
 let rss=0;for(let i=0;i<k;i++)rss+=W[i][p]**2;
 if(method==="ML")return -.5*(k*Math.log(2*Math.PI)+ld+rss);
 if(d.lx===undefined){const Q=d.X.map(r=>[...r]);let l=0;for(let c=0;c<p;c++){let n=0;for(let i=0;i<k;i++)n+=Q[i][c]**2;l+=Math.log(n);for(let e=c+1;e<p;e++){let s=0;for(let i=0;i<k;i++)s+=Q[i][c]*Q[i][e];s/=n;for(let i=0;i<k;i++)Q[i][e]-=s*Q[i][c];}}d.lx=l;}
 return -.5*((k-p)*Math.log(2*Math.PI)+ld+ldx-d.lx+rss);}
// term builders: {n, G(w)->k x k add}
const LL=(L)=>L.map(a=>L.map(b=>{let s=0;for(let i=0;i<Math.min(a.length,b.length);i++)s+=a[i]*b[i];return s;}));
// UN/GEN G with optional one fixed component: fix={tau:i,v} or {rho:[i,j],v}
export function gUN(J,fix){let ord=Array.from({length:J},(_,i)=>i);
 if(fix?.tau!==undefined)ord=[fix.tau,...ord.filter(i=>i!==fix.tau)];
 if(fix?.rho)ord=[...fix.rho,...ord.filter(i=>!fix.rho.includes(i))];
 const cnt=ord.map((_,r)=>r+1);if(fix?.tau!==undefined)cnt[0]=0;if(fix?.rho)cnt[1]=1;
 const n=cnt.reduce((a,b)=>a+b,0);
 return {n,G(w){let z=0;const L=[];for(let r=0;r<J;r++){if(cnt[r]===0){L.push([Math.sqrt(fix.v)]);continue;}
   if(fix?.rho&&r===1){const s=Math.abs(w[z++]);L.push([s*fix.v,s*Math.sqrt(Math.max(0,1-fix.v**2))]);continue;}
   {const a=w.slice(z,z+=cnt[r]);L.push(fix?.rho&&r===0?a.map(Math.abs):a);}}
  const g=LL(L),out=Array.from({length:J},()=>Array(J));for(let a=0;a<J;a++)for(let b=0;b<J;b++)out[ord[a]][ord[b]]=g[a][b];return out;}};}
const sc=(w,lo,hi)=>lo+(hi-lo)*(1+Math.sin(w))/2;
export function term(t){// t:{struct,inner(codes 0..J-1),outer,J,Z,D,fix}
 const k=t.outer.length;let core;const J=t.J;
 const f=t.fix??{};const tauN=["CS","AR","CAR"].includes(t.struct)||t.D?1:J;
 if(t.struct==="S")return{n:f.tau!==undefined?0:1,add(w,C){const v=f.tau!==undefined?f.v:w[0]**2;for(let i=0;i<k;i++)for(let j=0;j<=i;j++)if(t.outer[i]===t.outer[j])C[i][j]+=v;}};
 if(t.struct==="UN"||t.struct==="GEN")core=gUN(t.struct==="GEN"?t.Z[0].length:J,t.fix);
 else{const tn=f.tau!==undefined?tauN-1:tauN,hasR=t.struct!=="DIAG",rn=hasR&&f.rho===undefined?1:0;
  core={n:tn+rn,G(w){let z=0;const s=Array.from({length:tauN},(_,i)=>i===f.tau?Math.sqrt(f.v):w[z++]);let r=0;
   if(hasR){if(rn){const x=w[z];r=t.D?Math.exp(x):sc(x,["CS","HCS"].includes(t.struct)?-1/(J-1):-1,1);}else r=f.v;}
   const S=i=>Math.abs(s[tauN===1?0:i]);
   if(t.D)return t.D.map(row=>row.map(d=>S(0)**2*({SPEXP:Math.exp(-d/r),SPGAU:Math.exp(-((d/r)**2)),SPLIN:d<r?1-d/r:0,SPRAT:1/(1+(d/r)**2),SPSPH:d<r?1-1.5*d/r+.5*(d/r)**3:0})[t.struct]));
   return Array.from({length:J},(_,i)=>Array.from({length:J},(_,j)=>S(i)*S(j)*(i===j?1:t.struct==="DIAG"?0:t.struct.endsWith("AR")?r**Math.abs(i-j):r)));}};}
 return{n:core.n,add(w,C){const G=core.G(w);for(let i=0;i<k;i++)for(let j=0;j<=i;j++)if(t.outer[i]===t.outer[j]){
   if(t.struct==="GEN"){let s=0;for(let a=0;a<G.length;a++)for(let b=0;b<G.length;b++)s+=t.Z[i][a]*G[a][b]*t.Z[j][b];C[i][j]+=s;}else C[i][j]+=G[t.inner[i]][t.inner[j]];}}};}
export function bfgs(f,x0,it=300){const n=x0.length;let x=x0.slice(),fx=f(x);if(!isFinite(fx))return{x,f:-Infinity};if(!n)return{x,f:fx};
 const gr=x=>x.map((v,i)=>{const h=1e-5*Math.max(1e-2,Math.abs(v)),a=x.slice(),b=x.slice();a[i]+=h;b[i]-=h;const q=(f(a)-f(b))/(2*h);return isFinite(q)?q:0;});
 let g=gr(x),H=null;
 for(let k=0;k<it;k++){if(!H)H=x.map((_,i)=>x.map((_,j)=>i===j?.1:0));
  let d=H.map(r=>r.reduce((s,v,i)=>s+v*g[i],0));let sl=d.reduce((s,v,i)=>s+v*g[i],0);if(!(sl>0)){H=null;if(g.every(v=>Math.abs(v)<1e-8))break;d=g.map(v=>v*.01);sl=d.reduce((s,v,i)=>s+v*g[i],0);H=x.map((_,i)=>x.map((_,j)=>i===j?.1:0));}
  let t=1,xn,fn;for(;t>1e-12;t*=.4){xn=x.map((v,i)=>v+t*d[i]);fn=f(xn);if(fn>=fx+1e-4*t*sl)break;}
  if(!(t>1e-12))break;const gn=gr(xn),s=xn.map((v,i)=>v-x[i]),yy=gn.map((v,i)=>g[i]-v),sy=s.reduce((a,v,i)=>a+v*yy[i],0);
  const df=fn-fx;x=xn;fx=fn;g=gn;if(sy>1e-14){const Hy=H.map(r=>r.reduce((a,v,i)=>a+v*yy[i],0)),yHy=Hy.reduce((a,v,i)=>a+v*yy[i],0);H=H.map((r,i)=>r.map((v,j)=>v+(1+yHy/sy)*s[i]*s[j]/sy-(Hy[i]*s[j]+s[i]*Hy[j])/sy));}
  if(Math.abs(df)<1e-11&&g.every(v=>Math.abs(v)<1e-5))break;if(df===0)break;}
 return{x,f:fx};}
export function best(d,terms,method="REML",u=rng(1),starts=25,warm=[]){const T=terms.map(term),n=T.reduce((a,t)=>a+t.n,0),k=d.y.length;const m=d.y.reduce((a,b)=>a+b,0)/k;const sd=Math.sqrt(d.y.reduce((a,b)=>a+(b-m)**2,0)/k)||1;
 const f=w=>{const C=Array.from({length:k},(_,i)=>new Float64Array(i+1));let z=0;for(const t of T){t.add(w.slice(z,z+t.n),C);z+=t.n;}return loglik(d,C,method);};
 let b={f:-Infinity};const all=[];for(const w of warm){const r=bfgs(f,w);all.push(r.f);if(r.f>b.f)b=r;}
 for(let s=0;s<starts;s++){const r=bfgs(f,Array.from({length:n},()=>sd*u.n()*(u()<.3?.1:1)));all.push(r.f);if(r.f>b.f)b=r;}b.all=all;b.fn=f;return b;}
export const q=f=>{try{return f();}catch(e){return{err:e.message};}};
