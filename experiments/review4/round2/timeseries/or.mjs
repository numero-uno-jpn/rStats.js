export const rng=(s)=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const gauss=(u)=>()=>Math.sqrt(-2*Math.log(1-u()))*Math.cos(2*Math.PI*u());
export const pm=(a,b)=>{const r=Array(a.length+b.length-1).fill(0);a.forEach((x,i)=>b.forEach((y,j)=>r[i+j]+=x*y));return r};
export function expand(cf,[p,q,P,Q,s]){const ar=cf.slice(0,p),ma=cf.slice(p,p+q),sa=cf.slice(p+q,p+q+P),sm=cf.slice(p+q+P,p+q+P+Q);
 const sp=(c,g)=>{const r=Array(s*c.length+1).fill(0);r[0]=1;c.forEach((v,i)=>r[s*(i+1)]=g*v);return r};
 return{phi:pm([1,...ar.map(v=>-v)],sp(sa,-1)).slice(1).map(v=>-v),theta:pm([1,...ma],sp(sm,1)).slice(1)}}
export function acov(phi,theta,n){let psi=[],J=30000;let small=0;for(let j=0;j<J;j++){let v=j===0?1:(theta[j-1]??0);for(let k=1;k<=phi.length&&k<=j;k++)v+=phi[k-1]*psi[j-k];psi.push(v);if(Math.abs(v)<1e-13)small++;else small=0;if(small>phi.length+theta.length+30&&j>theta.length)break}
 const g=[];for(let h=0;h<n;h++){let s=0;for(let j=0;j+h<psi.length;j++)s+=psi[j]*psi[j+h];g.push(s)}return g}
export const deltaOf=(d,D,s)=>{let p=[1];for(let i=0;i<d;i++)p=pm(p,[1,-1]);for(let i=0;i<D;i++){const q=Array(s+1).fill(0);q[0]=1;q[s]=-1;p=pm(p,q)}return p.slice(1).map(v=>-v)};
export function chol(A){const n=A.length,L=A.map(()=>new Float64Array(n));for(let i=0;i<n;i++)for(let j=0;j<=i;j++){let s=A[i][j];for(let k=0;k<j;k++)s-=L[i][k]*L[j][k];if(i===j){if(!(s>0))throw Error('npd '+i);L[i][i]=Math.sqrt(s)}else L[i][j]=s/L[j][j]}return L}
export const fsol=(L,b)=>{const n=b.length,x=Array(n);for(let i=0;i<n;i++){let s=b[i];for(let k=0;k<i;k++)s-=L[i][k]*x[k];x[i]=s/L[i][i]}return x};
export const dot=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=a[i]*b[i];return s};
// structure: series y (NaN missing) of length n, horizon h. returns everything given sigma-free covariance
export function setup(y,d,D,s,h=0){const n=y.length,N=n+h,dl=deltaOf(d,D,s),nd=dl.length;
 const obs=[];for(let t=0;t<n;t++)if(!Number.isNaN(y[t]))obs.push(t);
 // G: homogeneous solutions from the nd presample values; C: response to w
 const G=[];for(let j=0;j<nd;j++){const g=Array(nd).fill(0);g[j]=1;for(let t=0;t<N;t++){let v=0;for(let k=0;k<nd;k++)v+=dl[k]*g[nd+t-k-1];g.push(v)}G.push(g.slice(nd))}
 const c=[1];for(let t=1;t<N;t++){let v=0;for(let k=0;k<nd&&k<t;k++)v+=dl[k]*c[t-k-1];c.push(v)}
 // greedy diffuse rows and columns: rank over observed rows
 const sol=[],D0=[];for(const t of obs){if(sol.length===nd)break;const r=G.map(g=>g[t]);for(const{p,row}of sol){const f=r[p];for(let j=0;j<nd;j++)r[j]-=f*row[j]}
  let p=0;for(let j=0;j<nd;j++)if(Math.abs(r[j])>Math.abs(r[p]))p=j;if(!nd||Math.abs(r[p])<1e-8)continue;const b=r[p];for(let j=0;j<nd;j++)r[j]/=b;for(const o of sol){const f=o.row[p];for(let j=0;j<nd;j++)o.row[j]-=f*r[j]}sol.push({p,row:r});D0.push(t)}
 const cols=sol.map(o=>o.p);return{n,N,h,dl,nd,obs,G:cols.map(j=>G[j]),c,D0,rank:cols.length}}
const logdet=(M)=>{const n=M.length;const A=M.map(r=>[...r]);let s=0;for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r;[A[c],A[p]]=[A[p],A[c]];s+=Math.log(Math.abs(A[c][c]));for(let r=c+1;r<n;r++){const f=A[r][c]/A[c][c];for(let k=c;k<n;k++)A[r][k]-=f*A[c][k]}}return s};
export function cov(S,phi,theta){const{N,c}=S,g=acov(phi,theta,N);
 // Sigma = C Gam C' ; C lower-triangular Toeplitz
 const CG=[];for(let i=0;i<N;i++){const r=new Float64Array(N);for(let j=0;j<N;j++){let s=0;for(let k=0;k<=i;k++)if(c[i-k]!==0)s+=c[i-k]*g[Math.abs(k-j)];r[j]=s}CG.push(r)}
 const V=[];for(let i=0;i<N;i++){const r=new Float64Array(N);for(let j=0;j<=i;j++){let s=0;for(let k=0;k<=j;k++)if(c[j-k]!==0)s+=c[j-k]*CG[i][k];r[j]=s}V.push(r)}
 for(let i=0;i<N;i++)for(let j=i+1;j<N;j++)V[i][j]=V[j][i];return V}
// z: observed series minus regression (length n). returns concentrated loglik, sigma2, forecasts, se factors, resid
export function evalAt(S,phi,theta,z,resid=false,zf=null){const V=cov(S,phi,theta),o=S.obs,L=chol(o.map(i=>o.map(j=>V[i][j])));
 const W=S.G.map(g=>fsol(L,o.map(t=>g[t]))),k=W.length;const e=fsol(L,o.map(t=>z[t]));
 // GLS
 const M=W.map(a=>W.map(b=>dot(a,b)));const nu=o.length-k;let q=e.slice(),b=[];let ldM=0,LM;
 if(k){LM=chol(M);const u=fsol(LM,W.map(w=>dot(w,e)));for(let i=0;i<k;i++)ldM+=2*Math.log(LM[i][i]);b=Array(k);for(let i=k-1;i>=0;i--){let s=u[i];for(let j=i+1;j<k;j++)s-=LM[j][i]*b[j];b[i]=s/LM[i][i]}q=e.map((v,i)=>v-b.reduce((a,bb,j)=>a+bb*W[j][i],0))}
 const rss=dot(q,q),s2=rss/nu;let ld=0;for(let i=0;i<o.length;i++)ld+=2*Math.log(L[i][i]);
 const adj=k?logdet(S.D0.map(t=>S.G.map(g=>g[t]))):0;
 const ll=-0.5*(nu*Math.log(2*Math.PI*s2)+nu+ld+ldM)+adj;
 const out={ll,s2,nu,rss};
 if(S.h){out.pred=[];out.f=[];for(let t=S.n;t<S.N;t++){const v=fsol(L,o.map(i=>V[t][i]));let m=dot(v,q)+b.reduce((a,bb,j)=>a+bb*S.G[j][t],0);let F=V[t][t]-dot(v,v);if(k){const r=S.G.map((g,j)=>g[t]-dot(v,W[j]));const u=fsol(LM,r);F+=dot(u,u)}out.pred.push(m);out.f.push(F)}}
 return out}
