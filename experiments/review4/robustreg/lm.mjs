import{solve}from'./lib.mjs';
// LM minimiser of sum w (y-f(p))^2, numeric derivatives
export function lmfit(f,x,y,w,p0,it=300){let p=[...p0],lam=1e-3;const res=q=>x.map((v,i)=>Math.sqrt(w[i])*(y[i]-f(q,v)));const ss=r=>r.reduce((a,b)=>a+b*b,0);let r=res(p),S=ss(r);if(!isFinite(S))return{S:Infinity,p};
for(let k=0;k<it;k++){const J=p.map((v,j)=>{const h=1e-6*(Math.abs(v)||1e-3);const a=[...p],b=[...p];a[j]+=h;b[j]-=h;const ra=res(a),rb=res(b);return ra.map((q,i)=>-(q-rb[i])/(2*h))});
const sc=J.map(c=>Math.sqrt(c.reduce((a,b)=>a+b*b,0))||1);const A=J.map((a,i)=>J.map((b,j)=>a.reduce((s,v,m)=>s+v*b[m],0)/sc[i]/sc[j])),g=J.map((a,i)=>a.reduce((s,v,m)=>s+v*r[m],0)/sc[i]);
let ok=false;for(let t=0;t<30;t++){const d=solve(A.map((q,i)=>q.map((v,j)=>i===j?v+lam:v)),g);if(d){const n=p.map((v,j)=>v+d[j]/sc[j]);const rn=res(n),Sn=ss(rn);if(Sn<S){const rel=(S-Sn)/S;p=n;r=rn;S=Sn;lam=Math.max(lam/10,1e-14);ok=rel>1e-15;break}}lam*=8}
if(!ok)break}return{S,p}}
