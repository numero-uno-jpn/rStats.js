// own likelihood of a cumulative model: F((theta_j - x'b)/exp(s'zeta)); nominal ~ binary group: thresholds per group
export const cdf={logit:t=>t>0?1/(1+Math.exp(-t)):Math.exp(t)/(1+Math.exp(t)),
 probit:t=>{const z=Math.abs(t)/Math.SQRT2;const q=1/(1+z/2);const r=q*Math.exp(-z*z-1.26551223+q*(1.00002368+q*(.37409196+q*(.09678418+q*(-.18628806+q*(.27886807+q*(-1.13520398+q*(1.48851587+q*(-.82215223+q*.17087277)))))))));return t>0?1-r/2:r/2},cloglog:t=>-Math.expm1(-Math.exp(t)),cauchit:t=>.5+Math.atan(t)/Math.PI};
// d: {y:0.., X:[[..]], S:[[..]], g:null|[0/1], w}
export function make(d,K,link){const F=cdf[link],ng=d.g?2:1,p=d.X[0].length,q=d.S?d.S[0].length:0,nt=ng*(K-1);
 const nll=v=>{const th=[];for(let g=0;g<ng;g++){const t=[-Infinity];let a=v[g*(K-1)];t.push(a);for(let k=1;k<K-1;k++){a+=Math.exp(v[g*(K-1)+k]);t.push(a)}t.push(Infinity);th.push(t)}
  let s=0;for(let i=0;i<d.y.length;i++){let m=0,l=0;for(let j=0;j<p;j++)m+=d.X[i][j]*v[nt+j];for(let j=0;j<q;j++)l+=d.S[i][j]*v[nt+p+j];const e=Math.exp(-l),t=th[d.g?d.g[i]:0];let a=(t[d.y[i]]-m)*e,b=(t[d.y[i]+1]-m)*e;if(link!=="cloglog"&&a>0){[a,b]=[-b,-a]}const pr=F(b)-F(a);s-=(d.w?d.w[i]:1)*Math.log(pr>1e-300?pr:1e-300)}return Number.isFinite(s)?s:1e10};
 return {nll,nt,p,q}}
export function bfgs(f,x0,free,it=300){const n=free.length;let x=x0.slice(),fx=f(x);const gr=x=>free.map(k=>{const h=1e-5*Math.max(1,Math.abs(x[k])),a=x.slice(),b=x.slice();a[k]+=h;b[k]-=h;return (f(a)-f(b))/2/h});
 let g=gr(x),H=free.map((_,i)=>free.map((_,j)=>+(i===j)));
 for(let t=0;t<it;t++){let dir=H.map(r=>-r.reduce((s,v,j)=>s+v*g[j],0));let sl=dir.reduce((s,v,j)=>s+v*g[j],0);if(!(sl<0)){H=H.map((r,i)=>r.map((_,j)=>+(i===j)));dir=g.map(v=>-v);sl=-g.reduce((s,v)=>s+v*v,0)}
  const mx=Math.max(...dir.map(Math.abs));let a=mx>5?5/mx:1,nx,nf;for(let k=0;k<40;k++){nx=x.slice();free.forEach((q,j)=>nx[q]+=a*dir[j]);nf=f(nx);if(nf<=fx+1e-4*a*sl)break;a/=2.5}
  if(!(nf<fx-1e-13))break;const ng=gr(nx),s=dir.map(v=>v*a),y=ng.map((v,j)=>v-g[j]),sy=s.reduce((q,v,j)=>q+v*y[j],0);
  if(sy>1e-14){const Hy=H.map(r=>r.reduce((q,v,j)=>q+v*y[j],0)),yHy=y.reduce((q,v,j)=>q+v*Hy[j],0);H=H.map((r,i)=>r.map((v,j)=>v+(1+yHy/sy)*s[i]*s[j]/sy-(Hy[i]*s[j]+s[i]*Hy[j])/sy))}
  x=nx;fx=nf;g=ng}return {x,f:fx}}
export function profile(m,k,b,starts,rnd=()=>0){const idx=starts[0].map((_,i)=>i).filter(i=>i!==k);let best={f:Infinity};for(const s of starts)for(const z of m.q?[0,-5,5,-2,2,-10,10]:[0]){const v=s.slice();v[k]=b;if(m.q)for(let j=0;j<m.q;j++)if(m.nt+m.p+j!==k)v[m.nt+m.p+j]+=z;else if(z)continue;const r=bfgs(m.nll,v,idx);if(r.f<best.f)best=r}
 const r=bfgs(m.nll,best.x,idx);return r.f<best.f?r:best}
