export const M={};for(const f of ["old","mid","new"]){const m=await import("../lib/"+f+".mjs");m.setWarningHandler?.(()=>{});M[f]=m}
export const rng=s=>{s=(s*7919+12345)%2147483647;const u=()=>(s=(s*48271)%2147483647)/2147483647;for(let i=0;i<5;i++)u();const z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307179586*u());return{u,z}};
// exact local LS, 1..p predictors via Householder/MGS on scaled centred basis; returns {v, g(growth), rank deficient}
export function exact(X,y,w,x0,{span,degree,scale}){const n=y.length,p=x0.length;const sc=scale??x0.map(()=>1);
 const d=X.map(r=>Math.hypot(...r.map((v,j)=>(v-x0[j])/sc[j])));const q=Math.floor(n*Math.min(1,span)+1e-5);const s=[...d].sort((a,b)=>a-b);
 let h=span<=1?s[q-1]:s[n-1]*span**(1/p);
 const wt=d.map((di,i)=>{if(!(h>0))return di===0?w[i]:0;const u=di/h;return u<1-1e-12?(1-u**3)**3*w[i]:0});
 const idx=wt.flatMap((v,i)=>v>0?[i]:[]);if(!idx.length)return{v:NaN,g:NaN};
 const W=idx.map(i=>wt[i]),T=W.reduce((a,b)=>a+b);const mu=x0.map((_,j)=>idx.reduce((a,i,k)=>a+W[k]*X[i][j],0)/T);
 const sp=x0.map((_,j)=>Math.max(...idx.map(i=>Math.abs(X[i][j]-mu[j])))||1);
 const b=r=>{const t=r.map((v,j)=>(v-mu[j])/sp[j]);const o=[1];if(degree>=1)o.push(...t);if(degree>=2)for(let j=0;j<p;j++)for(let k=j;k<p;k++)o.push(t[j]*t[k]);return o};
 const e=b(x0),Z=idx.map((i,k)=>b(X[i]).map(v=>v*Math.sqrt(W[k])));const K=e.length;
 // MGS twice, Q R
 const Q=[],R=[];let def=false;for(let c=0;c<K;c++){let v=Z.map(r=>r[c]);const n0=Math.hypot(...v);const r=new Array(K).fill(0);for(let pass=0;pass<2;pass++)for(let a=0;a<c;a++){if(!Q[a])continue;const t=Q[a].reduce((s,q,i)=>s+q*v[i],0);r[a]+=t;v=v.map((z,i)=>z-t*Q[a][i])}const nn=Math.hypot(...v);if(nn<1e-9*n0||nn===0){def=true;Q.push(null);R.push(r);continue}r[c]=nn;Q.push(v.map(z=>z/nn));R.push(r)}
 if(def)return{v:NaN,g:Infinity,def:true};
 // c = R'^-1 e
 const c=[];for(let j=0;j<K;j++){let t=e[j];for(let a=0;a<j;a++)t-=R[j][a]*c[a];c.push(t/R[j][j])}
 const row=idx.map((_,i)=>Math.sqrt(W[i])*c.reduce((s,cv,a)=>s+cv*Q[a][i],0));
 return{v:row.reduce((s,r,k)=>s+r*y[idx[k]],0),g:row.reduce((s,r)=>s+Math.abs(r),0),row,idx}}
export const st=a=>JSON.stringify(a,(k,v)=>typeof v==="number"?+v.toPrecision(7):v);
