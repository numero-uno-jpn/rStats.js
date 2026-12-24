// independent CM.EL likelihood
const lg=[0];export const lf=n=>{while(lg.length<=n)lg.push(lg[lg.length-1]+Math.log(lg.length));return lg[n]};
const lc=(n,k)=>lf(n)-lf(k)-lf(n-k);
export function table(a,b,c,d){const n1=a+b,n2=c+d,m=a+c,lo=Math.max(0,m-n2),hi=Math.min(n1,m);const L=[];for(let u=lo;u<=hi;u++)L.push(lc(n1,u)+lc(n2,m-u));
 const ld=t=>{let mx=-Infinity;for(let u=lo;u<=hi;u++)mx=Math.max(mx,L[u-lo]+u*t);let s=0;for(let u=lo;u<=hi;u++)s+=Math.exp(L[u-lo]+u*t-mx);return L[a-lo]+a*t-mx-Math.log(s)};
 const cache=new Map();const vmax=(hi-lo)/4;const h0=0.2/Math.sqrt(vmax+0.25);
 const c2=j=>{let v=cache.get(j);if(v===undefined)cache.set(j,v=ld(j*h0));return v};
 const int=(eta,tau)=>{if(tau===0)return ld(eta);
  const fixed=tau>=2.5*h0*1.6;const h=fixed?h0:tau/4;
  const f=fixed?(j=>{const t=j*h0;return c2(j)-(t-eta)**2/(2*tau*tau)}):(j=>ld(eta+j*h)-(j*h)**2/(2*tau*tau));
  const c=fixed?Math.round(eta/h0):0;const W=Math.ceil(10*tau/h);
  let mx=-Infinity;const st=Math.max(1,Math.floor(W/400));let v=[];
  for(let j=c-W;j<=c+W;j++){const z=f(j);v.push(z);if(z>mx)mx=z}
  let s=0;for(const z of v)s+=Math.exp(z-mx);return mx+Math.log(s*h/(tau*Math.sqrt(2*Math.PI)));};
 return{lo,hi,x:a,ld,int,end:lo===hi?NaN:a===lo?-1:a===hi?1:0}}
export function LL(T,X){return(b,tau)=>{let s=0;T.forEach((t,i)=>s+=t.int(X[i].reduce((q,v,j)=>q+v*b[j],0),tau));return s}}
export function nm(f,x0,step,it=400){const n=x0.length;let S=[x0.slice()];for(let i=0;i<n;i++){const y=x0.slice();y[i]+=step[i];S.push(y)}let F=S.map(f);
 for(let k=0;k<it;k++){const o=F.map((_,i)=>i).sort((a,b)=>F[a]-F[b]);S=o.map(i=>S[i]);F=o.map(i=>F[i]);if(F[n]-F[0]<1e-12)break;
 const c=Array(n).fill(0);for(let i=0;i<n;i++)for(let j=0;j<n;j++)c[j]+=S[i][j]/n;const p=t=>c.map((v,j)=>v+t*(S[n][j]-v));
 let r=p(-1),fr=f(r);if(fr<F[0]){const e=p(-2),fe=f(e);if(fe<fr){S[n]=e;F[n]=fe}else{S[n]=r;F[n]=fr}}else if(fr<F[n-1]){S[n]=r;F[n]=fr}else{const q=p(fr<F[n]?-.5:.5),fq=f(q);if(fq<Math.min(fr,F[n])){S[n]=q;F[n]=fq}else for(let i=1;i<=n;i++){S[i]=S[i].map((v,j)=>S[0][j]+.5*(v-S[0][j]));F[i]=f(S[i])}}}
 let b=0;F.forEach((v,i)=>{if(v<F[b])b=i});return{x:S[b],f:F[b]}}
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const norm=R=>Math.sqrt(-2*Math.log(1-R()))*Math.cos(2*Math.PI*R());
export const binom=(R,n,p)=>{let s=0;for(let i=0;i<n;i++)s+=R()<p;return s};
// separation for p=1,2 by candidate directions
export function separated(T,X){const p=X[0].length;const u=T.map((t,i)=>[t,X[i]]).filter(([t])=>!Number.isNaN(t.end));
 const ok=d=>{let any=false;for(const[t,x]of u){const e=x.reduce((s,v,j)=>s+v*d[j],0),z=Math.abs(e)<1e-9;if(t.end===0){if(!z)return 0}else if(!z){if(t.end*e<0)return 0;any=true}}return any?2:1};
 const D=p===1?[[1],[-1]]:u.flatMap(([,x])=>[[x[1],-x[0]],[-x[1],x[0]]]);
 if(p===2&&u.every(([t])=>t.end!==0))for(let a=0;a<3600;a++)D.push([Math.cos(a*Math.PI/1800),Math.sin(a*Math.PI/1800)]);
 let r=0;for(const d of D)r=Math.max(r,ok(d));return r}// 2 separated 1 undetermined
export function hess(f,x,h){const n=x.length;const H=x.map(()=>Array(n).fill(0));const g=(i,si,j,sj,m)=>{const y=x.slice();y[i]+=si*h[i]*m;y[j]+=sj*h[j]*m;return f(y)};
 for(let i=0;i<n;i++)for(let j=i;j<n;j++){const v=m=>(g(i,1,j,1,m)-g(i,1,j,-1,m)-g(i,-1,j,1,m)+g(i,-1,j,-1,m))/(4*h[i]*h[j]*m*m);H[i][j]=H[j][i]=(4*v(1)-v(2))/3}return H}
export function inv(A){const n=A.length,M=A.map((r,i)=>[...r,...r.map((_,j)=>+(i===j))]);for(let c=0;c<n;c++){let p=c;for(let r=c;r<n;r++)if(Math.abs(M[r][c])>Math.abs(M[p][c]))p=r;[M[c],M[p]]=[M[p],M[c]];const d=M[c][c];M[c]=M[c].map(v=>v/d);for(let r=0;r<n;r++)if(r!==c){const f=M[r][c];M[r]=M[r].map((v,j)=>v-f*M[c][j])}}return M.map(r=>r.slice(n))}
