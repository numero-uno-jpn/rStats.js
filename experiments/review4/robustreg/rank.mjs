import{solve,comb,loss}from'./lib.mjs';
// brute rank-inversion limits. X rows, y, already weight-multiplied
export function rankLimits(X,y,j,tau,crit,start){const n=y.length,p=X[0].length,one=y.map(()=>1);
 let cand=[];for(const c of comb(n,p)){const b=solve(c.map(i=>X[i]),c.map(i=>y[i]));if(b)cand.push(b[j])}
 cand.sort((a,b)=>a-b);const u=[];for(const c of cand)if(!u.length||c-u[u.length-1]>1e-8*(1+Math.abs(c)))u.push(c);
 const R=X.map(r=>r.filter((_,k)=>k!==j)),xj=X.map(r=>r[j]);
 const subs=[...comb(n,p-1)];
 const V=b=>{const e=y.map((v,i)=>v-xj[i]*b);if(p===1)return loss(R,e,one,tau,[]);let m=Infinity;for(const c of subs){const g=solve(c.map(i=>R[i]),c.map(i=>e[i]));if(g)m=Math.min(m,loss(R,e,one,tau,g))}return m};
 // projection
 let xt=xj;if(p>1){const q=p-1,A=Array.from({length:q},(_,a)=>Array.from({length:q},(_,b)=>R.reduce((s,r)=>s+r[a]*r[b],0)));const g=solve(A,Array.from({length:q},(_,a)=>R.reduce((s,r,i)=>s+r[a]*xj[i],0)));xt=xj.map((v,i)=>v-R[i].reduce((s,r,k)=>s+r*g[k],0))}
 const scale=Math.sqrt(tau*(1-tau)*xt.reduce((s,v)=>s+v*v,0));
 const lim=dir=>{const ks=u.filter(c=>(c-start)*dir>1e-8*(1+Math.abs(start))).sort((a,b)=>(a-b)*dir);const pts=[start,...ks];let prevB,prevT;const T=(k)=>{const a=pts[k],b=k+1<pts.length?pts[k+1]:a+dir*(1+Math.abs(a));return -(V(b)-V(a))/(b-a)/scale};
  let last={b:start,t:0};for(let k=0;k<pts.length;k++){const t=T(k);if(dir<0?t>=crit-1e-9:t<=-crit+1e-9){const tg=dir<0?crit:-crit;if(k===0)return start;return last.b+(pts[k]-last.b)*(tg-last.t)/(t-last.t)}
   if(Math.abs(t-last.t)>1e-7||k===0)last={b:pts[k],t}}return dir*Infinity};
 return[lim(-1),lim(1)]}
