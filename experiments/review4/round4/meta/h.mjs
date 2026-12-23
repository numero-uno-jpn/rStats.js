export function rng(seed){let a=seed>>>0;const u=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};
 const n=()=>Math.sqrt(-2*Math.log(1-u()))*Math.cos(2*Math.PI*u());return{u,n,i:(a,b)=>a+Math.floor(u()*(b-a+1)),pick:a=>a[Math.floor(u()*a.length)]}}
export function chol(A){const n=A.length,L=A.map(()=>new Float64Array(n));for(let j=0;j<n;j++){let s=A[j][j];for(let k=0;k<j;k++)s-=L[j][k]**2;if(!(s>0))return null;L[j][j]=Math.sqrt(s);for(let i=j+1;i<n;i++){let t=A[i][j];for(let k=0;k<j;k++)t-=L[i][k]*L[j][k];L[i][j]=t/L[j][j]}}return L}
const fs=(L,b)=>{const x=[];for(let i=0;i<b.length;i++){let s=b[i];for(let k=0;k<i;k++)s-=L[i][k]*x[k];x.push(s/L[i][i])}return x}
// log-lik; metafor REML adds +0.5 log|X'X|
export function LL(y,M,X,reml){const n=y.length,p=X[0].length,L=chol(M);if(!L)return{ll:-Infinity};let ld=0;for(let i=0;i<n;i++)ld+=2*Math.log(L[i][i]);
 const z=fs(L,y),W=X[0].map((_,j)=>fs(L,X.map(r=>r[j])));const A=W.map(a=>W.map(b=>a.reduce((s,v,i)=>s+v*b[i],0)));const c=W.map(a=>a.reduce((s,v,i)=>s+v*z[i],0));const LA=chol(A);if(!LA)return{ll:-Infinity};
 const h=fs(LA,c);const q=z.reduce((s,v)=>s+v*v,0)-h.reduce((s,v)=>s+v*v,0);let lA=0;for(let j=0;j<p;j++)lA+=2*Math.log(LA[j][j]);
 const beta=new Array(p);for(let i=p-1;i>=0;i--){let s=h[i];for(let k=i+1;k<p;k++)s-=LA[k][i]*beta[k];beta[i]=s/LA[i][i]}
 let ll;if(reml){const XX=X[0].map((_,a)=>X[0].map((_,b)=>X.reduce((s,r)=>s+r[a]*r[b],0)));const LX=chol(XX);let lx=0;for(let j=0;j<p;j++)lx+=2*Math.log(LX[j][j]);ll=-0.5*(n-p)*Math.log(2*Math.PI)+0.5*lx-0.5*ld-0.5*lA-0.5*q}else ll=-0.5*n*Math.log(2*Math.PI)-0.5*ld-0.5*q;
 const I=beta.map((_,j)=>{const e=beta.map((_,k)=>k===j?1:0);const f=fs(LA,e);return f});const vb=I.map(a=>I.map(b=>a.reduce((s,v,i)=>s+v*b[i],0)));
 return{ll,beta,vb}}
export function bfgs(f,x0,maxit=200){let n=x0.length,x=x0.slice(),fx=f(x);if(!Number.isFinite(fx))return{x,f:fx};
 const grad=x=>x.map((v,i)=>{const h=1e-6*Math.max(1e-2,Math.abs(v));const a=x.slice(),b=x.slice();a[i]+=h;b[i]-=h;const fa=f(a),fb=f(b);return Number.isFinite(fa)&&Number.isFinite(fb)?(fa-fb)/(2*h):Number.isFinite(fa)?(fa-f(x))/h:Number.isFinite(fb)?(f(x)-fb)/h:0});
 let H=x.map((_,i)=>x.map((_,j)=>i===j?1:0)),g=grad(x),resets=0;
 for(let it=0;it<maxit;it++){let d=H.map(r=>-r.reduce((s,v,i)=>s+v*g[i],0));let gd=d.reduce((s,v,i)=>s+v*g[i],0);if(!(gd<0)){d=g.map(v=>-v);H=x.map((_,i)=>x.map((_,j)=>i===j?1:0));gd=d.reduce((s,v,i)=>s+v*g[i],0)}
  let t=Math.min(1,2/Math.hypot(...d)),xn,fn,ok=false;for(let k=0;k<40;k++){xn=x.map((v,i)=>v+t*d[i]);fn=f(xn);if(fn<=fx+1e-4*t*gd){ok=true;break}t/=3}
  if(!ok){if(resets++>1)break;H=x.map((_,i)=>x.map((_,j)=>i===j?1:0));continue}
  const gn=grad(xn),s=xn.map((v,i)=>v-x[i]),yy=gn.map((v,i)=>v-g[i]),sy=s.reduce((a,v,i)=>a+v*yy[i],0);const df=fx-fn;x=xn;fx=fn;g=gn;
  if(sy>1e-14){const Hy=H.map(r=>r.reduce((a,v,i)=>a+v*yy[i],0)),yHy=yy.reduce((a,v,i)=>a+v*Hy[i],0);H=H.map((r,i)=>r.map((v,j)=>v+(1+yHy/sy)*s[i]*s[j]/sy-(Hy[i]*s[j]+s[i]*Hy[j])/sy))}
  if(df<1e-11&&Math.hypot(...g)<1e-4)break;if(df<1e-13&&resets++>2)break}
 return{x,f:fx}}
export function nm(f,x0,step,maxit=2000){const n=x0.length;let S=[x0.slice()];for(let i=0;i<n;i++){const z=x0.slice();z[i]+=typeof step==='number'?step:step[i];S.push(z)}let F=S.map(f);
 for(let it=0;it<maxit;it++){const o=F.map((_,i)=>i).sort((a,b)=>F[a]-F[b]);S=o.map(i=>S[i]);F=o.map(i=>F[i]);if(F[n]-F[0]<1e-11&&it>50)break;const c=x0.map((_,j)=>S.slice(0,n).reduce((s,z)=>s+z[j],0)/n);const P=t=>c.map((v,j)=>v+t*(S[n][j]-v));let r=P(-1),fr=f(r);
  if(fr<F[0]){const e=P(-2),fe=f(e);if(fe<fr){S[n]=e;F[n]=fe}else{S[n]=r;F[n]=fr}}else if(fr<F[n-1]){S[n]=r;F[n]=fr}else{const k=fr<F[n]?P(-.5):P(.5),fk=f(k);if(fk<Math.min(fr,F[n])){S[n]=k;F[n]=fk}else for(let i=1;i<=n;i++){S[i]=S[i].map((v,j)=>S[0][j]+.5*(v-S[0][j]));F[i]=f(S[i])}}}
 return{x:S[0],f:F[0]}}
export const pairIdx=(J,i,j)=>{const a=Math.min(i,j),b=Math.max(i,j);return a*J-a*(a+1)/2+b-a-1}
