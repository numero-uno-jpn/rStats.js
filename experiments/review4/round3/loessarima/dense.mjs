export function solveM(A,B){const n=A.length,M=A.map((r,i)=>[...r,...B[i]]);for(let c=0;c<n;c++){let p=c;for(let i=c+1;i<n;i++)if(Math.abs(M[i][c])>Math.abs(M[p][c]))p=i;[M[c],M[p]]=[M[p],M[c]];for(let i=0;i<n;i++)if(i!==c){const f=M[i][c]/M[c][c];if(f!==0)for(let j=c;j<M[i].length;j++)M[i][j]-=f*M[c][j]}}return M.map((r,i)=>r.slice(n).map(v=>v/r[i]))}
const mul=(a,b)=>{const o=Array(a.length+b.length-1).fill(0);a.forEach((x,i)=>b.forEach((y,j)=>o[i+j]+=x*y));return o};
export function expand(ar,ma,sar,sma,s){const S=(c,sg)=>{const o=Array(c.length*s+1).fill(0);o[0]=1;c.forEach((v,i)=>o[(i+1)*s]=sg*v);return o};
 return {phi:mul([1,...ar.map(v=>-v)],S(sar,-1)).slice(1).map(v=>-v),theta:mul([1,...ma],S(sma,1))}}
export function acvf(phi,theta,n){const p=phi.length,q=theta.length-1;const psi=[];for(let j=0;j<=q;j++){let v=theta[j]??0;for(let k=1;k<=Math.min(p,j);k++)v+=phi[k-1]*psi[j-k];psi.push(v)}
 const rhs=k=>{let s=0;for(let j=k;j<=q;j++)s+=theta[j]*psi[j-k];return s};
 const m=p+1;const A=Array.from({length:m},(_,k)=>{const r=Array(m).fill(0);r[k]+=1;for(let i=1;i<=p;i++)r[Math.abs(k-i)]-=phi[i-1];return r});
 const g=solveM(A,A.map((_,k)=>[rhs(k)])).map(r=>r[0]);for(let k=m;k<n;k++){let v=rhs(k);for(let i=1;i<=p;i++)v+=phi[i-1]*g[k-i];g.push(v)}return g.slice(0,Math.max(n,1))}
export function deltaOf(d,D,s){let a=[1];for(let i=0;i<d;i++)a=mul(a,[1,-1]);const z=Array(s+1).fill(0);z[0]=1;z[s]=-1;for(let i=0;i<D;i++)a=mul(a,z);return a.slice(1).map(v=>-v)}
// setup: contrast matrix C once; returns function(coefs)->{ll,sigma2,nobs}
export function setup(y,{p,d,q,P=0,D=0,Q=0,s=1,X=[]}){const n=y.length,del=deltaOf(d,D,s),nd=del.length;const O=y.flatMap((v,t)=>Number.isNaN(v)||X.some(c=>Number.isNaN(c[t]))?[]:[t]);
 const ext=(start,w)=>{const g=start.slice();for(let t=nd;t<n;t++){let v=w?w[t]:0;for(let k=0;k<nd;k++)v+=del[k]*g[t-k-1];g.push(v)}return g};
 const N=Array.from({length:nd},(_,j)=>ext(Array.from({length:nd},(_,i)=>+(i===j))));
 // eliminate null space from observed rows
 const det=[],red=[];// red rows: {vec, comb}
 const C=[];for(const t of O){let v=N.map(c=>c[t]);const comb=new Map([[t,1]]);for(const r of red){const f=v[r.piv];if(f!==0){v=v.map((x,i)=>x-f*r.v[i]);for(const [k,c] of r.comb)comb.set(k,(comb.get(k)??0)-f*c)}}
  let piv=-1,mx=1e-8;v.forEach((x,i)=>{if(Math.abs(x)>mx){mx=Math.abs(x);piv=i}});
  if(piv>=0){const f=v[piv];v=v.map(x=>x/f);for(const [k,c] of comb)comb.set(k,c/f);
   for(const r of red){const g=r.v[piv];if(g!==0){r.v=r.v.map((x,i)=>x-g*v[i]);for(const [k,c] of comb)r.comb.set(k,(r.comb.get(k)??0)-g*c)}}
   red.push({v,piv,comb});det.push(t)}else C.push(comb)}
 // S rows: y_t = sum_j H[t-j] w_j, j>=nd
 const H=[1];for(let i=1;i<n;i++){let v=0;for(let k=0;k<Math.min(nd,i);k++)v+=del[k]*H[i-k-1];H.push(v)}
 const m=n-nd;const L=C.map(c=>{const r=new Float64Array(m);for(const [t,a] of c)for(let j=nd;j<=t;j++)r[j-nd]+=a*H[t-j];return r});
 const z=(v)=>C.map(c=>{let s=0;for(const [t,a] of c)s+=a*v[t];return s});const zy=z(y.map(v=>Number.isNaN(v)?0:v)),zX=X.map(c=>z(c.map(v=>Number.isNaN(v)?0:v)));
 const N2=C.length;
 return {nobs:N2,det,eval(ar,ma,sar,sma,reg){const {phi,theta}=expand(ar,ma,sar,sma,s);const g=acvf(phi,theta,m);if(!(g[0]>0))return{ll:-Infinity};
  // V = L G L'
  const LG=L.map(r=>{const o=new Float64Array(m);for(let j=0;j<m;j++){let s=0;for(let k=0;k<m;k++)if(r[k]!==0)s+=r[k]*g[Math.abs(j-k)];o[j]=s}return o});
  const V=LG.map((r)=>L.map(l=>{let s=0;for(let j=0;j<m;j++)s+=r[j]*l[j];return s}));
  const e=zy.map((v,i)=>v-zX.reduce((a,c,k)=>a+reg[k]*c[i],0));let ld=0,q2=0;const U=[];const w=[];
  for(let i=0;i<N2;i++){const r=[];for(let j=0;j<i;j++){let s=V[i][j];for(let k=0;k<j;k++)s-=r[k]*U[j][k];r.push(s/U[j][j])}let dg=V[i][i];for(const v of r)dg-=v*v;if(!(dg>0))return{ll:-Infinity};r.push(Math.sqrt(dg));U.push(r);ld+=Math.log(dg);let s=e[i];for(let k=0;k<i;k++)s-=r[k]*w[k];w.push(s/r[i]);q2+=w[i]**2}
  const s2=q2/N2;return{ll:-.5*(N2*Math.log(2*Math.PI*s2)+ld+N2),sigma2:s2}}}}
