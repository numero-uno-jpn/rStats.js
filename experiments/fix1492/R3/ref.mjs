// independent dense mixed-model likelihood
export function ortho(cols){ // Gram-Schmidt twice; returns q cols (mean square 1) and R (cols = Q R)
  const n=cols[0]?.length??0,p=cols.length,q=[],R=Array.from({length:p},()=>Array(p).fill(0));
  cols.forEach((c,j)=>{let v=c.slice();for(let pass=0;pass<3;pass++)for(let k=0;k<j;k++){let s=0;for(let i=0;i<n;i++)s+=q[k][i]*v[i];s/=n;R[k][j]+=s;for(let i=0;i<n;i++)v[i]-=s*q[k][i];}
    const d=Math.sqrt(v.reduce((a,b)=>a+b*b,0)/n);R[j][j]=d;q.push(v.map(x=>x/d));});
  return {q,R};
}
export function chol(A){const n=A.length,L=Array.from({length:n},()=>new Float64Array(n));for(let i=0;i<n;i++)for(let j=0;j<=i;j++){let s=A[i][j];const a=L[i],b=L[j];for(let k=0;k<j;k++)s-=a[k]*b[k];if(i===j){if(!(s>0))return;L[i][i]=Math.sqrt(s);}else L[i][j]=s/L[j][j];}return L;}
// terms: [{codes:[], cols:[[...],...]}]; everything in normalised bases. w weights, offset removed from y beforehand
export function model({y,X,terms,w},reml){
  const n=y.length,sw=w?w.map(Math.sqrt):y.map(()=>1);
  const Xo=X.length?ortho(X.map(c=>c.map((v,i)=>v*sw[i]))):{q:[],R:[]};
  const yy=y.map((v,i)=>v*sw[i]);
  const p=X.length;
  // remove X from y for digits
  for(let pass=0;pass<3;pass++)for(const q of Xo.q){let s=0;for(let i=0;i<n;i++)s+=q[i]*yy[i];s/=n;for(let i=0;i<n;i++)yy[i]-=s*q[i];}
  const bt=terms.map(t=>ortho(t.cols.map(c=>c.map((v,i)=>v*sw[i]))));
  const logR=Xo.R.reduce((a,r,j)=>a+2*Math.log(Math.abs(r[j])),0), logw=w?w.reduce((a,b)=>a+Math.log(b),0):0;
  const df=reml?n-p:n, sizes=terms.map(t=>t.cols.length*(t.cols.length+1)/2), nt=sizes.reduce((a,b)=>a+b,0);
  // parts(theta): logdet, prss
  const Ts=th=>{let o=0;return terms.map(t=>{const K=t.cols.length,T=Array.from({length:K},()=>Array(K).fill(0));for(let j=0;j<K;j++)for(let i=j;i<K;i++)T[i][j]=th[o++];return T;});};
  const parts=(th,yo=yy)=>{
    const V=Array.from({length:n},(_,i)=>{const r=new Float64Array(n);r[i]=1;return r;});
    Ts(th).forEach((T,k)=>{const K=T.length,q=bt[k].q,c=terms[k].codes;const U=y.map((_,i)=>{const r=Array(K).fill(0);for(let j=0;j<K;j++)for(let l=j;l<K;l++)r[j]+=q[l][i]*T[l][j];return r;});
      for(let i=0;i<n;i++)for(let j=0;j<=i;j++)if(c[i]===c[j]){let s=0;for(let h=0;h<K;h++)s+=U[i][h]*U[j][h];V[i][j]+=s;}});
    const L=chol(V);if(!L)return;
    let ld=0;for(let i=0;i<n;i++)ld+=2*Math.log(L[i][i]);
    const sol=[...Xo.q,yo].map(b=>{const x=new Float64Array(n);for(let i=0;i<n;i++){let s=b[i];const a=L[i];for(let k=0;k<i;k++)s-=a[k]*x[k];x[i]=s/a[i];}return x;});
    let ldx=0;for(let j=0;j<=p;j++){for(let pass=0;pass<2;pass++)for(let k=0;k<j;k++){let s=0;for(let i=0;i<n;i++)s+=sol[k][i]*sol[j][i];for(let i=0;i<n;i++)sol[j][i]-=s*sol[k][i];}
      const d=sol[j].reduce((a,b)=>a+b*b,0);if(j===p)return {ld:ld+(reml?ldx+logR:0),prss:d};ldx+=Math.log(d);const r=Math.sqrt(d);for(let i=0;i<n;i++)sol[j][i]/=r;}
  };
  const crit=(th,yo)=>{const e=parts(th,yo);return e&&e.prss>0?e.ld+df*(1+Math.log(2*Math.PI*e.prss/df))-logw:Infinity;};
  // covariance (relative) in given columns: S = Rinv T T' Rinv'
  const back=th=>Ts(th).map((T,k)=>{const R=bt[k].R,K=T.length;const M=T.map(r=>r.slice());for(let c=0;c<K;c++)for(let i=K-1;i>=0;i--){for(let j=i+1;j<K;j++)M[i][c]-=R[i][j]*M[j][c];M[i][c]/=R[i][i];}return M.map(a=>M.map(b=>a.reduce((s,v,i)=>s+v*b[i],0)));});
  // theta (normalised) from relative covariance factor rows given T (any K x K factor in given units)
  const from=Tg=>Tg.flatMap((T,k)=>{const R=bt[k].R,K=T.length;const M=T.map((_,i)=>Array.from({length:K},(_,c)=>{let s=0;for(let j=i;j<K;j++)s+=R[i][j]*T[j][c];return s;}));
    // lower triangular of M by Givens on columns
    for(let i=0;i<K;i++)for(let j=i+1;j<K;j++){const a=M[i][i],b=M[i][j],h=Math.hypot(a,b);if(h===0)continue;for(let r=0;r<K;r++){const u=M[r][i],v=M[r][j];M[r][i]=(a*u+b*v)/h;M[r][j]=(a*v-b*u)/h;}}
    const o=[];for(let j=0;j<K;j++)for(let i=j;i<K;i++)o.push(M[i][j]);return o;});
  return {crit,parts,nt,n,p,df,back,from,Ts,bt,Xo,yy,sizes};
}
export function rng(seed){let a=seed>>>0;const u=()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};
  const z=()=>Math.sqrt(-2*Math.log(1-u()))*Math.cos(2*Math.PI*u());return {u,z,int:(a,b)=>a+Math.floor(u()*(b-a+1))};}
// BFGS with central differences
export function bfgs(f,x0,{it=200,h=1e-5}={}){const k=x0.length;let x=x0.slice(),fx=f(x);if(!Number.isFinite(fx))return{x,f:fx};
  const grad=x=>x.map((v,i)=>{const d=h*Math.max(1,Math.abs(v)),a=x.slice(),b=x.slice();a[i]+=d;b[i]-=d;return(f(a)-f(b))/(2*d);});
  let g=grad(x),H=null;
  for(let s=0;s<it;s++){const sz=Math.max(1,...x.map(Math.abs));let d=H?H.map(r=>-r.reduce((a,v,i)=>a+v*g[i],0)):g.map(v=>-v);let sl=d.reduce((a,v,i)=>a+v*g[i],0);if(!(sl<0)){H=null;d=g.map(v=>-v);sl=-g.reduce((a,v)=>a+v*v,0);}
    const len=Math.hypot(...d);if(len===0||!Number.isFinite(len))break;let c=Math.min(1,(H?3:.3)*sz/len),y,fy,ok=false;for(let q=0;q<30;q++,c*=.35){y=x.map((v,i)=>v+c*d[i]);fy=f(y);if(fy<=fx+1e-4*c*sl){ok=true;break;}}
    if(!ok){if(H){H=null;continue;}break;}
    const gy=grad(y),dx=y.map((v,i)=>v-x[i]),dg=gy.map((v,i)=>v-g[i]),cv=dx.reduce((a,v,i)=>a+v*dg[i],0);
    if(cv>1e-12*Math.hypot(...dx)*Math.hypot(...dg)){H=H??x.map((_,i)=>x.map((_,j)=>i===j?cv/dg.reduce((a,v)=>a+v*v,0):0));const Hy=H.map(r=>r.reduce((a,v,i)=>a+v*dg[i],0)),yy=dg.reduce((a,v,i)=>a+v*Hy[i],0);H=H.map((r,i)=>r.map((v,j)=>v+((1+yy/cv)*dx[i]*dx[j]-Hy[i]*dx[j]-dx[i]*Hy[j])/cv));}
    const gain=fx-fy;x=y;fx=fy;g=gy;if(gain<1e-10&&s>3)break;}
  return{x,f:fx};}
export function multistart(f,k,r,m,starts=[]){let best={f:Infinity};const all=[];for(const s of [...starts,...Array.from({length:m},()=>{const e=10**(r.u()*3-1);return Array.from({length:k},()=>e*r.z()*(r.u()<.25?0:1));})]){const e=bfgs(f,s);all.push(e);if(e.f<best.f)best=e;}return{...best,all};}
