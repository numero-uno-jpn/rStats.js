export const load=async f=>{const m=await import("../lib/"+f+".mjs");m.setWarningHandler?.(()=>{});return m};
export const rng=s=>()=>(s=(s*48271)%2147483647)/2147483647;
export const norm=u=>()=>Math.sqrt(-2*Math.log(u()))*Math.cos(2*Math.PI*u());
// independent: Householder-free MGS QR least squares (twice reorth), columns scaled; returns value of polynomial at x0 & cond proxy
export function lsRow(Z,w,e){const n=Z.length,k=e.length;const Q=[],R=[];let minr=1;
 for(let j=0;j<k;j++){let c=Z.map((z,i)=>z[j]*Math.sqrt(w[i]));const n0=Math.hypot(...c);const r=new Array(k).fill(0);
  for(let pass=0;pass<3;pass++)for(let l=0;l<j;l++){const d=c.reduce((a,v,i)=>a+v*Q[l][i],0);r[l]+=d;c=c.map((v,i)=>v-d*Q[l][i])}
  const nn=Math.hypot(...c);minr=Math.min(minr,n0>0?nn/n0:0);r[j]=nn;R.push(r);Q.push(c.map(v=>nn>0?v/nn:0))}
 // value = e' R^-1 Q' sqrt(w) y ; solve R' a = e
 const a=[];for(let j=0;j<k;j++){let s=e[j];for(let l=0;l<j;l++)s-=R[j][l]*a[l];a.push(s/R[j][j])}
 return {row:w.map((wi,i)=>Math.sqrt(wi)*a.reduce((s,v,j)=>s+v*Q[j][i],0)),minr}}
export function basis(r,x0,s,deg,drop){const u=r.map((v,j)=>(v-x0[j])/s[j]);const z=[1];if(deg>0)z.push(...u);if(deg>1)for(let j=0;j<u.length;j++)for(let k=j;k<u.length;k++)if(!(j===k&&drop.includes(j)))z.push(u[j]*u[k]);return z}
export function refLoess(X,wp,x0,{span,degree=2,parametric=[],dropSquare=[],normalize=true}){
 const p=x0.length,n=X.length;const sc=x0.map((_,j)=>{if(!normalize||p===1)return 1;const s=X.map(r=>r[j]).sort((a,b)=>a-b),t=Math.ceil(.1*n),k=s.slice(t,n-t),m=k.reduce((a,b)=>a+b,0)/k.length;return Math.sqrt(k.reduce((a,b)=>a+(b-m)**2,0)/(k.length-1))||1});
 const dv=x0.map((_,j)=>j).filter(j=>!parametric.includes(j));const d=X.map(r=>Math.hypot(...dv.map(j=>(r[j]-x0[j])/sc[j])));
 let h;if(span<=1)h=d.slice().sort((a,b)=>a-b)[Math.min(n,Math.floor(n*span+1e-5))-1];else h=Math.max(...d)*span**(1/dv.length);
 const w=d.map((v,i)=>v<h*(1-1e-12)?(1-(v/h)**3)**3*wp[i]:0);const idx=w.flatMap((v,i)=>v>0?[i]:[]);
 if(!idx.length)return null;const xx=idx.map(i=>X[i]),ww=idx.map(i=>w[i]);const tw=ww.reduce((a,b)=>a+b);const mid=x0.map((_,j)=>xx.reduce((a,r,i)=>a+ww[i]*r[j],0)/tw);const s=mid.map((m,j)=>Math.max(...xx.map(r=>Math.abs(r[j]-m)))||1);
 const q=lsRow(xx.map(r=>basis(r,mid,s,degree,dropSquare)),ww,basis(x0,mid,s,degree,dropSquare));const row=new Array(n).fill(0);idx.forEach((i,k)=>row[i]=q.row[k]);return {row,minr:q.minr,m:idx.length,idx,w}}
