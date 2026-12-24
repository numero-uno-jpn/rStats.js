// own likelihood and own search, independent of the library
export function rng(seed){let a=seed>>>0;const u=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};
 const n=()=>Math.sqrt(-2*Math.log(1-u()))*Math.cos(2*Math.PI*u());return{u,n,int:(a,b)=>a+Math.floor(u()*(b-a+1)),pick:x=>x[Math.floor(u()*x.length)]};}
const SP=new Set(['SPEXP','SPGAU','SPLIN','SPRAT','SPSPH']);
export function cor(s,d,r){ if(d===0)return 1; if(s==='CAR')return r**d; if(!(r>0))return 0; const u=d/r;
 return s==='SPEXP'?Math.exp(-u):s==='SPGAU'?Math.exp(-u*u):s==='SPLIN'?(u<1?1-u:0):s==='SPRAT'?1/(1+u*u):(u<1?1-1.5*u+.5*u**3:0);}
// term: {sig, g} | {st, inner(idx 0..), outer, J, D (JxJ), Z(k x q)}
export function sizes(t){ if(t.sig)return[1,0]; const J=t.J; return {CS:[1,1],ID:[1,0],AR:[1,1],CAR:[1,1],DIAG:[J,0],HCS:[J,1],HAR:[J,1],UN:[J,J*(J-1)/2],GEN:[t.q,t.q*(t.q-1)/2]}[t.st]??[1,1]; }
const ix=(J,i,j)=>{if(i<j)[i,j]=[j,i];let c=0;for(let b=0;b<j;b++)c+=J-1-b;return c+i-j-1;};
export function Gof(t,v,r){ const J=t.st==='GEN'?t.q:t.J,het=v.length>1; const G=[];
 for(let i=0;i<J;i++){G.push([]);for(let j=0;j<J;j++){let c=1; if(i!==j){ const s=t.st; c=s==='ID'||s==='DIAG'?0:s==='UN'||s==='GEN'?r[ix(J,i,j)]:s==='AR'||s==='HAR'?r[0]**Math.abs(i-j):s==='CS'||s==='HCS'?r[0]:cor(s,t.D[i][j],r[0]);}
  G[i].push(c*Math.sqrt((het||J===1?v[Math.min(i,v.length-1)]:v[0])*(het?v[j]:v[0])));}} return G; }
export class Model{
 constructor(y,V,X,terms,reml){Object.assign(this,{y,V,X,terms,reml});this.k=y.length;this.p=X[0].length;let d=0;const Q=[];for(let j=0;j<this.p;j++){let z=X.map(r=>r[j]);for(const q of Q){const s=z.reduce((a,v,i)=>a+v*q[i],0);z=z.map((v,i)=>v-s*q[i]);}const n=z.reduce((a,v)=>a+v*v,0);d+=Math.log(n);Q.push(z.map(v=>v/Math.sqrt(n)));}this.lx=reml?d/2:0;}
 // comps: per term {v,r}
 ll(c){ if(this.cap&&c.some(z=>z.v.some(q=>q>this.cap)))return -Infinity; const{k,p,y,V,X,terms}=this,M=[];for(let i=0;i<k;i++){const r=new Float64Array(k);for(let j=0;j<=i;j++)r[j]=Array.isArray(V[0])?V[i][j]:(i===j?V[i]:0);M.push(r);}
  terms.forEach((t,a)=>{ if(t.sig){const s=c[a].v[0];for(let i=0;i<k;i++)for(let j=0;j<=i;j++)if(t.g[i]===t.g[j])M[i][j]+=s;return;}
   const G=Gof(t,c[a].v,c[a].r);
   if(t.st==='GEN'){const q=t.q;for(let i=0;i<k;i++)for(let j=0;j<=i;j++)if(t.outer[i]===t.outer[j]){let s=0;for(let x=0;x<q;x++)for(let z=0;z<q;z++)s+=t.Z[i][x]*G[x][z]*t.Z[j][z];M[i][j]+=s;}return;}
   for(let i=0;i<k;i++)for(let j=0;j<=i;j++)if(t.outer[i]===t.outer[j])M[i][j]+=G[t.inner[i]][t.inner[j]];});
  // cholesky
  let ld=0;for(let j=0;j<k;j++){const Lj=M[j];let s=Lj[j];for(let a=0;a<j;a++)s-=Lj[a]*Lj[a];if(!(s>1e-13*(M[j][j]||1))||!(s>0))return -Infinity;ld+=Math.log(s);const d=Math.sqrt(s);Lj[j]=d;for(let i=j+1;i<k;i++){const Li=M[i];let q=Li[j];for(let a=0;a<j;a++)q-=Li[a]*Lj[a];Li[j]=q/d;}}
  const sol=b=>{const z=new Float64Array(k);for(let i=0;i<k;i++){let s=b[i];for(let a=0;a<i;a++)s-=M[i][a]*z[a];z[i]=s/M[i][i];}return z;};
  const Q=[];let ldx=0;const zy=sol(y);
  for(let j=0;j<p;j++){const z=sol(X.map(r=>r[j]));for(const q of Q){let s=0;for(let i=0;i<k;i++)s+=q[i]*z[i];for(let i=0;i<k;i++)z[i]-=s*q[i];}let n=0;for(const v of z)n+=v*v;ldx+=Math.log(n);n=Math.sqrt(n);for(let i=0;i<k;i++)z[i]/=n;Q.push(z);let s=0;for(let i=0;i<k;i++)s+=z[i]*zy[i];for(let i=0;i<k;i++)zy[i]-=s*z[i];}
  let rss=0;for(const v of zy)rss+=v*v;
  return -.5*((this.reml?k-p:k)*Math.log(2*Math.PI)+ld+(this.reml?ldx:0)+rss)+this.lx;}
}
// parametrisation. fix: per term {v:[null|num], r:[null|num]}. range [lo,hi] log
export function space(m,fix,total){ const items=[];// each {n, set(z,c), rand(R)}
 m.terms.forEach((t,a)=>{const[nv,nr]=sizes(t),fv=fix?.[a]?.v??Array(nv).fill(null),fr=fix?.[a]?.r??Array(nr).fill(null);
  const mat=(t.st==='UN'||t.st==='GEN')&&nv>=2;
  if(mat&&fv.every(x=>x===null)&&fr.every(x=>x===null)){const n=nv*(nv+1)/2;items.push({n,set(z,c){const L=[];let q=0;for(let i=0;i<nv;i++){L.push([]);for(let j=0;j<=i;j++)L[i].push(z[q++]);}
    const S=(i,j)=>{let s=0;for(let b=0;b<=Math.min(i,j);b++)s+=L[i][b]*L[j][b];return s;};const v=Array.from({length:nv},(_,i)=>S(i,i)),r=[];for(let j=0;j<nv;j++)for(let i=j+1;i<nv;i++){const d=Math.sqrt(v[i]*v[j]);r.push(d>0?S(i,j)/d:0);}c[a]={v,r};},rand:R=>Array.from({length:n},()=>R.n()*Math.sqrt(total)*Math.exp(R.u()*3-2))});return;}
  const iv=[],ir=[];fv.forEach((x,i)=>x===null&&iv.push(i));fr.forEach((x,i)=>x===null&&ir.push(i));
  let lo=-1,hi=1;const sp=SP.has(t.st);if(t.st==='CS'||t.st==='HCS')lo=-1/(t.J-1);if(t.st==='CAR')lo=0;let dmin=1,dmax=1;if(sp){const d=[];for(let i=0;i<t.k0;i++)for(let j=0;j<i;j++)if(t.outer[i]===t.outer[j]&&t.D[t.inner[i]][t.inner[j]]>0)d.push(t.D[t.inner[i]][t.inner[j]]);dmin=Math.min(...d);dmax=Math.max(...d);}
  items.push({n:iv.length+ir.length,sp,vs:iv.length,set(z,c){const v=fv.slice(),r=fr.slice();iv.forEach((i,b)=>v[i]=z[b]*z[b]);ir.forEach((i,b)=>{const x=z[iv.length+b];r[i]=sp?Math.exp(Math.max(-30,Math.min(x,40))):lo+(hi-lo)*(1+Math.sin(x))/2;});
    if(mat){const G=Array.from({length:nv},(_,i)=>Array.from({length:nv},(_,j)=>i===j?1+1e-10:r[ix(nv,i,j)]));// pd check
      for(let j=0;j<nv;j++){let s=G[j][j];for(let b=0;b<j;b++)s-=G[j][b]**2;if(!(s>0))return false;const d=Math.sqrt(s);G[j][j]=d;for(let i=j+1;i<nv;i++){let q=G[i][j];for(let b=0;b<j;b++)q-=G[i][b]*G[j][b];G[i][j]=q/d;}}}
    c[a]={v,r};},rand:R=>[...iv.map(()=>Math.sqrt(total)*Math.exp(R.u()*3.5-2.5)),...ir.map(()=>sp?Math.log(dmin/2)+R.u()*Math.log(20*dmax/dmin)+(R.u()<.25?R.u()*Math.max(0,Math.log(Math.max(...fv.map(v=>v===null?0:v),0)/total+1e-9)+1):0):(R.u()-.5)*Math.PI)]});});
 const n=items.reduce((s,i)=>s+i.n,0);
 const toC=z=>{const c=[];let q=0;for(const it of items){if(it.set(z.slice(q,q+it.n),c)===false)return null;q+=it.n;}return c;};
 return{n,toC,f:z=>{const c=toC(z);return c?-m.ll(c):Infinity;},rand:R=>items.flatMap(i=>i.rand(R))};}
export function nm(f,x0,{step=.3,max=2000,tol=1e-10}={}){const n=x0.length;if(n===0)return{x:x0,f:f(x0)};let S=[{x:x0,f:f(x0)}];for(let i=0;i<n;i++){const x=x0.slice();x[i]+=x[i]!==0?step*Math.max(.05,Math.abs(x[i])):step*.3;S.push({x,f:f(x)});}
 let e=n+1;const al=1,ga=1+2/n,rh=.75-1/(2*n),si=1-1/n; const G=n<2?2:ga,Rh=n<2?.5:rh,Si=n<2?.5:si;
 while(e<max){S.sort((a,b)=>a.f-b.f);if(S[n].f-S[0].f<tol&&Math.max(...S.map(s=>Math.max(...s.x.map((v,i)=>Math.abs(v-S[0].x[i])))))<1e-5)break;const c=Array(n).fill(0);for(let i=0;i<n;i++)for(let j=0;j<n;j++)c[j]+=S[i].x[j]/n;const w=S[n];const at=t=>{const x=c.map((v,j)=>v+t*(w.x[j]-v));e++;return{x,f:f(x)};};
  const r=at(-al);if(r.f<S[0].f){const g=at(-G);S[n]=g.f<r.f?g:r;}else if(r.f<S[n-1].f)S[n]=r;else{const k=r.f<w.f?at(-Rh):at(Rh);if(k.f<Math.min(r.f,w.f))S[n]=k;else{for(let i=1;i<=n;i++){S[i].x=S[i].x.map((v,j)=>S[0].x[j]+Si*(v-S[0].x[j]));S[i].f=f(S[i].x);e++;}}}}
 S.sort((a,b)=>a.f-b.f);return S[0];}
export function best(m,fix,total,R,{pre=300,starts=8,extra=[]}={}){const s=space(m,fix,total);if(s.n===0){const c=s.toC([]);return{ll:c?m.ll(c):-Infinity,c};}
 const P=Array.from({length:pre},()=>{const x=s.rand(R);return{x,f:s.f(x)};}).sort((a,b)=>a.f-b.f).slice(0,starts);
 let b=null;for(const q of P){if(!Number.isFinite(q.f))continue;const r=nm(s.f,q.x,{max:250*s.n+200,tol:1e-6});if(!b||r.f<b.f)b=r;}
 if(!b)return{ll:-Infinity,c:null};for(let i=0;i<4;i++){const r=nm(s.f,b.x,{max:600*s.n+300,step:[.1,.4,.05,.2][i]});const g=b.f-r.f;if(r.f<b.f)b=r;if(g<1e-9)break;}
 return{ll:-b.f,c:s.toC(b.x)};}
export {ix};
