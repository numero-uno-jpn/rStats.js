export let s=1;export const seed=x=>{s=x>>>0};
export const u=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296};
export const z=()=>Math.sqrt(-2*Math.log(1-u()))*Math.cos(2*Math.PI*u());
export const chol=A=>{const n=A.length,L=A.map(r=>r.map(()=>0));for(let i=0;i<n;i++)for(let j=0;j<=i;j++){let v=A[i][j];for(let k=0;k<j;k++)v-=L[i][k]*L[j][k];if(i===j){if(!(v>0))return null;L[i][i]=Math.sqrt(v)}else L[i][j]=v/L[j][j]}return L};
export const fsub=(L,b)=>{const x=[];for(let i=0;i<b.length;i++){let v=b[i];for(let j=0;j<i;j++)v-=L[i][j]*x[j];x.push(v/L[i][i])}return x};
export const inv=A=>{const n=A.length,M=A.map((r,i)=>[...r,...r.map((_,j)=>+(i===j))]);for(let c=0;c<n;c++){let p=c;for(let r=c;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;[M[c],M[p]]=[M[p],M[c]];const d=M[c][c];M[c]=M[c].map(v=>v/d);for(let r=0;r<n;r++)if(r!==c){const f=M[r][c];if(f)M[r]=M[r].map((v,k)=>v-f*M[c][k])}}return M.map(r=>r.slice(n))};
// general GLS ll for M (matrix), returns {ll,beta,cov,rss}
export const gls=(y,X,M,reml)=>{const L=chol(M);if(!L)return{ll:-Infinity};const n=y.length,p=X[0].length;const zy=fsub(L,y),Z=X[0].map((_,j)=>fsub(L,X.map(r=>r[j])));
const A=Z.map(a=>Z.map(b=>a.reduce((s,v,i)=>s+v*b[i],0)));const C=inv(A),b0=Z.map(a=>a.reduce((s,v,i)=>s+v*zy[i],0));const beta=C.map(r=>r.reduce((s,v,j)=>s+v*b0[j],0));
let rss=0;for(let i=0;i<n;i++){let e=zy[i];for(let j=0;j<p;j++)e-=Z[j][i]*beta[j];rss+=e*e}
let ld=0;for(let i=0;i<n;i++)ld+=2*Math.log(L[i][i]);const lx=chol(A).reduce((s,r,i)=>s+2*Math.log(r[i]),0);
return{ll:reml?-.5*((n-p)*Math.log(2*Math.PI)+ld+lx+rss):-.5*(n*Math.log(2*Math.PI)+ld+rss),beta,cov:C,rss}};
export const diagM=v=>v.map((a,i)=>v.map((_,j)=>i===j?a:0));
export const llt=(y,v,X,t,reml)=>{ // fast diag
const n=y.length,p=X[0].length,w=v.map(a=>1/(a+t));const A=X[0].map((_,a)=>X[0].map((_,b)=>X.reduce((s,r,i)=>s+w[i]*r[a]*r[b],0)));const L=chol(A);if(!L)return -Infinity;const b0=X[0].map((_,a)=>X.reduce((s,r,i)=>s+w[i]*r[a]*y[i],0));const q=fsub(L,b0);const yy=y.reduce((s,a,i)=>s+w[i]*a*a,0);
// residual form
const x=[];for(let i=p-1;i>=0;i--){let vv=q[i];for(let j=i+1;j<p;j++)vv-=L[j][i]*x[j];x[i]=vv/L[i][i]}
let rss=0;for(let i=0;i<n;i++){let e=y[i];for(let j=0;j<p;j++)e-=X[i][j]*x[j];rss+=w[i]*e*e}
let ld=0;for(const a of w)ld-=Math.log(a);const lx=L.reduce((s,r,i)=>s+2*Math.log(r[i]),0);
return reml?-.5*(ld+lx+rss):-.5*(ld+rss)};
export const rel=(a,b)=>Math.abs(a-b)/Math.max(1e-300,Math.abs(a),Math.abs(b));
