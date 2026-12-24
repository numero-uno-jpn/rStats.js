// own likelihood in double-double
const ts=(a,b)=>{const s=a+b,z=s-a;return [s,(a-(s-z))+(b-z)]};
const SP=134217729;
const tp=(a,b)=>{const p=a*b;let t=SP*a;const ah=t-(t-a),al=a-ah;t=SP*b;const bh=t-(t-b),bl=b-bh;return [p,((ah*bh-p)+ah*bl+al*bh)+al*bl]};
const norm=(a,b)=>{const s=a+b;return [s,b-(s-a)]};
export const add=(x,y)=>{const [s,e]=ts(x[0],y[0]);return norm(s,e+x[1]+y[1])};
export const neg=x=>[-x[0],-x[1]];
export const mul=(x,y)=>{const [p,e]=tp(x[0],y[0]);return norm(p,e+x[0]*y[1]+x[1]*y[0])};
export const div=(x,y)=>{const q=x[0]/y[0];const r=add(x,neg(mul([q,0],y)));const q2=r[0]/y[0];return norm(q,q2)};
export const sqrt=x=>{const s=Math.sqrt(x[0]);const r=add(x,neg(tp(s,s)));return norm(s,r[0]/(2*s))};
const log=x=>Math.log(x[0])+x[1]/x[0];
// corr minus 1 (double accurate)
export const cm1={SPEXP:(d,r)=>r===0?(d===0?0:-1):Math.expm1(-d/r),SPGAU:(d,r)=>r===0?(d===0?0:-1):Math.expm1(-((d/r)**2)),SPLIN:(d,r)=>d<r?-d/r:(d===0?0:-1),SPRAT:(d,r)=>{if(r===0)return d===0?0:-1;const q=(d/r)**2;return -q/(1+q)},SPSPH:(d,r)=>{if(d===0)return 0;if(!(d<r))return -1;const q=d/r;return -1.5*q+0.5*q**3}};
// M: array of rows of dd ; returns {ll, beta, se}
export function lik(y,M,X,reml=true){
 const n=y.length,p=X[0].length,L=[];
 let ld=0;
 for(let i=0;i<n;i++){L.push([]);for(let j=0;j<=i;j++){let s=M[i][j];for(let q=0;q<j;q++)s=add(s,neg(mul(L[i][q],L[j][q])));
  if(i===j){if(!(s[0]>0))return {ll:-Infinity};const r=sqrt(s);L[i].push(r);ld+=2*log(r);}else L[i].push(div(s,L[j][j]));}}
 const cols=[...Array.from({length:p},(_,c)=>X.map(r=>[r[c],0])),y.map(v=>[v,0])];
 const W=cols.map(b=>{const z=[];for(let i=0;i<n;i++){let s=b[i];for(let q=0;q<i;q++)s=add(s,neg(mul(L[i][q],z[q])));z.push(div(s,L[i][i]));}return z});
 const m=p+1,A=[];for(let a=0;a<m;a++){A.push([]);for(let b=0;b<m;b++){let s=[0,0];for(let i=0;i<n;i++)s=add(s,mul(W[a][i],W[b][i]));A[a].push(s);}}
 // cholesky of A
 const C=[];let ldx=0,rss=0;for(let i=0;i<m;i++){C.push([]);for(let j=0;j<=i;j++){let s=A[i][j];for(let q=0;q<j;q++)s=add(s,neg(mul(C[i][q],C[j][q])));if(i===j){if(i===p){rss=s[0];C[i].push([1,0]);}else{const r=sqrt(s);C[i].push(r);ldx+=2*log(r);}}else C[i].push(div(s,C[j][j]));}}
 const beta=new Array(p);for(let i=p-1;i>=0;i--){let s=C[p][i];for(let q=i+1;q<p;q++)s=add(s,neg(mul(C[q][i],beta[q])));beta[i]=div(s,C[i][i]);}
 // inverse of XWX diag
 const se=[];for(let c=0;c<p;c++){const z=[];let v=0;for(let i=0;i<p;i++){let s=[i===c?1:0,0];for(let q=0;q<i;q++)s=add(s,neg(mul(C[i][q],z[q])));z.push(div(s,C[i][i]));v+=z[i][0]**2;}se.push(Math.sqrt(v));}
 // log|X'X|
 const S=X[0].map((_,a)=>X[0].map((_,b)=>X.reduce((s,r)=>s+r[a]*r[b],0)));let lx=0;{const Q=[];for(let i=0;i<p;i++){Q.push([]);for(let j=0;j<=i;j++){let s=S[i][j];for(let q=0;q<j;q++)s-=Q[i][q]*Q[j][q];if(i===j){Q[i].push(Math.sqrt(s));lx+=Math.log(s);}else Q[i].push(s/Q[j][j]);}}}
 const ll=reml?-0.5*((n-p)*Math.log(2*Math.PI)+ld+ldx+rss)+0.5*lx:-0.5*(n*Math.log(2*Math.PI)+ld+rss);
 return {ll,beta:beta.map(b=>b[0]),se};
}
// spec: {y,v,X,sig:[groups..], terms:[{struct,D,outer}]}; par {sigma2:[],t:[[tau2,range],...]}
export function buildM(sp,par){const n=sp.y.length,M=[];for(let i=0;i<n;i++){M.push([]);for(let j=0;j<=i;j++){let s=i===j?[sp.v[i],0]:(sp.V?[sp.V[i][j],0]:[0,0]);
 (sp.sig??[]).forEach((g,q)=>{if(g[i]===g[j])s=add(s,[par.sigma2[q],0])});
 sp.terms.forEach((t,q)=>{if(t.outer[i]!==t.outer[j])return;const [tau,r]=par.t[q];s=add(s,mul([tau,0],ts(1,cm1[t.struct](t.D[i][j],r))));});M[i].push(s);}}return M;}
export const llAt=(sp,par)=>lik(sp.y,buildM(sp,par),sp.X,sp.reml!==false);
export function nm(f,x0,step,it=400,tol=1e-11){const n=x0.length;let S=[x0,...x0.map((_,i)=>x0.map((v,j)=>j===i?v+step:v))].map(x=>[x,f(x)]);
 for(let k=0;k<it;k++){S.sort((a,b)=>b[1]-a[1]);if(S[0][1]-S[n][1]<tol)break;const c=x0.map((_,j)=>S.slice(0,n).reduce((s,z)=>s+z[0][j],0)/n);const at=t=>{const x=c.map((v,j)=>v+t*(S[n][0][j]-v));return [x,f(x)]};
 let r=at(-1);if(r[1]>S[0][1]){const e=at(-2);S[n]=e[1]>r[1]?e:r}else if(r[1]>S[n-1][1])S[n]=r;else{const q=at(r[1]>S[n][1]?-0.5:0.5);if(q[1]>Math.max(S[n][1],r[1]))S[n]=q;else S=S.map((z,i)=>i===0?z:(x=>[x,f(x)])(z[0].map((v,j)=>(v+S[0][0][j])/2)));}}
 S.sort((a,b)=>b[1]-a[1]);return S[0];}
export function rng(s){return ()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const rn=u=>Math.sqrt(-2*Math.log(1-u()))*Math.cos(2*Math.PI*u());
// maximum of one spatial term (+ optional sigma2 comps): reparam a=log(tau2/r^e), b=log r
export function best(sp,{bmax=Infinity}={}){const t=sp.terms[0],e=(t.struct==='SPGAU'||t.struct==='SPRAT')?2:1;const n=sp.y.length;let lo=Infinity,hi=0;for(let i=0;i<n;i++)for(let j=0;j<i;j++)if(t.outer[i]===t.outer[j]&&t.D[i][j]>0){lo=Math.min(lo,t.D[i][j]);hi=Math.max(hi,t.D[i][j])}
 const m=sp.y.reduce((a,b)=>a+b)/n,s2=sp.y.reduce((a,b)=>a+(b-m)**2,0)/(n-1),vb=Math.min(...sp.v.filter(z=>z>0),s2);const ns=(sp.sig??[]).length;
 const f=z=>{const r=Math.exp(z[0]);if(z[0]>Math.log(hi)+(e===2?30:60)||z.some(q=>q>120))return -Infinity;const tau=Math.exp(z[1]+e*Math.max(0,z[0]-Math.log(hi)));const v=llAt(sp,{sigma2:z.slice(2).map(Math.exp),t:[[tau,r]]}).ll;return Number.isNaN(v)?-Infinity:v};
 let P=[];const la=Math.log(vb*0.05),lb=Math.log(s2*50),nr=18,na=7;
 const sg=ns===0?[[]]:ns===1?[[Math.log(s2*1e-6)],[Math.log(s2*0.3)]]:[[0,0].map(()=>Math.log(s2*1e-6)),[0,0].map(()=>Math.log(s2*0.3))];
 for(let i=0;i<nr;i++){const b=Math.log(lo/2)+i/(nr-1)*Math.log(20*hi/(lo/2));for(let j=0;j<na;j++)for(const g of sg){const z=[b,la+j/(na-1)*(lb-la),...g];P.push([z,f(z)])}}
 for(const by of [100,1e3,1e4,1e6])for(let j=0;j<na;j++){const z=[Math.log(hi*by),la+j/(na-1)*(lb-la),...sg[0]];P.push([z,f(z)])}
 P.sort((a,b)=>b[1]-a[1]);const S=[];for(const q of P){if(S.length>=5)break;if(S.every(w=>Math.abs(w[0][0]-q[0][0])>0.6))S.push(q)}
 let B=null;for(const q of S){let r=nm(f,q[0],0.5,300);r=nm(f,r[0],0.1,300);if(!B||r[1]>B[1])B=r}
 const z=B[0];return {ll:B[1],range:Math.exp(z[0]),tau2:Math.exp(z[1]+e*Math.max(0,z[0]-Math.log(hi))),sigma2:z.slice(2).map(Math.exp),hi,z,f};}
