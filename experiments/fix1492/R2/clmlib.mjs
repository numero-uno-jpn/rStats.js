export const F={logit:[x=>x>0?1/(1+Math.exp(-x)):Math.exp(x)/(1+Math.exp(x)),x=>{const e=Math.exp(-Math.abs(x));return e/(1+e)**2}],
 probit:[x=>pn(x),x=>Math.exp(-x*x/2)/2.5066282746310002],cloglog:[x=>-Math.expm1(-Math.exp(x)),x=>Math.exp(x-Math.exp(x))],loglog:[x=>Math.exp(-Math.exp(-x)),x=>Math.exp(-x-Math.exp(-x))],cauchit:[x=>x<-1?Math.atan(-1/x)/Math.PI:.5+Math.atan(x)/Math.PI,x=>1/Math.PI/(1+x*x)]};
let pn;export const setPn=f=>{pn=f};
// upper tail by symmetry where possible
const S={logit:x=>F.logit[0](-x),probit:x=>pn(-x),cloglog:x=>Math.exp(-Math.exp(x)),loglog:x=>-Math.expm1(-Math.exp(-x)),cauchit:x=>F.cauchit[0](-x)};
// m: {y:int[],J,N:[n][a],X,S,w,link}; psi: alpha by (threshold j: a coefs) order [j*a+c], beta, zeta
export function nllg(m,psi,G){const {y,J,N,X,S:Z,w,link}=m,a=N[0].length,nA=(J-1)*a,pX=X[0].length,pS=Z[0].length,[P,f]=F[link],Q=S[link];let v=0;if(G)G.fill(0);
 for(let i=0;i<y.length;i++){if(!(w[i]>0))continue;let loc=0,sc=0;for(let k=0;k<pX;k++)loc+=X[i][k]*psi[nA+k];for(let k=0;k<pS;k++)sc+=Z[i][k]*psi[nA+pX+k];const es=Math.exp(-sc);
  const th=j=>{let t=0;for(let c=0;c<a;c++)t+=N[i][c]*psi[j*a+c];return t};
  const hi=y[i]<J-1?(th(y[i])-loc)*es:Infinity,lo=y[i]>0?(th(y[i]-1)-loc)*es:-Infinity;if(!(hi>lo))return Infinity;
  const p=hi===Infinity?Q(lo):lo===-Infinity?P(hi):(lo>0?Q(lo)-Q(hi):P(hi)-P(lo));if(!(p>0))return Infinity;v-=w[i]*Math.log(p);
  if(G){const fh=hi===Infinity?0:f(hi),fl=lo===-Infinity?0:f(lo),r=w[i]/p;
   if(hi<Infinity)for(let c=0;c<a;c++)G[y[i]*a+c]-=r*fh*es*N[i][c];if(lo>-Infinity)for(let c=0;c<a;c++)G[(y[i]-1)*a+c]+=r*fl*es*N[i][c];
   for(let k=0;k<pX;k++)G[nA+k]+=r*(fh-fl)*es*X[i][k];const q=(fh?fh*hi:0)-(fl?fl*lo:0);for(let k=0;k<pS;k++)G[nA+pX+k]+=r*q*Z[i][k]}}
 return v}
export function minim(m,start,fixed=-1,it=400){const n=start.length,free=[...Array(n).keys()].filter(i=>i!==fixed);let x=start.slice(),g=new Array(n).fill(0),v=nllg(m,x,g);if(!Number.isFinite(v))return null;
 let H=free.map((_,i)=>free.map((_,j)=>+(i===j)*.1));
 for(let k=0;k<it;k++){const gf=free.map(i=>g[i]);let d=H.map(r=>-r.reduce((t,h,j)=>t+h*gf[j],0)),sl=d.reduce((t,q,j)=>t+q*gf[j],0);if(!(sl<0)){H=free.map((_,i)=>free.map((_,j)=>+(i===j)*.05));d=gf.map(q=>-.05*q);sl=-.05*gf.reduce((t,q)=>t+q*q,0);if(!(sl<0))break}
  let a=1,nx,nv,ng=new Array(n);for(let q=0;q<50;q++,a/=2.5){nx=x.slice();free.forEach((i,j)=>nx[i]+=a*d[j]);nv=nllg(m,nx,ng);if(nv<=v+1e-4*a*sl)break}
  if(!(nv<v))break;const s=free.map(i=>nx[i]-x[i]),yv=free.map(i=>ng[i]-g[i]),sy=s.reduce((t,q,j)=>t+q*yv[j],0);const dv=v-nv;x=nx;v=nv;g=ng.slice();
  if(sy>1e-14){const Hy=H.map(r=>r.reduce((t,h,j)=>t+h*yv[j],0)),yHy=yv.reduce((t,q,j)=>t+q*Hy[j],0);H=H.map((r,i)=>r.map((h,j)=>h+(1+yHy/sy)*s[i]*s[j]/sy-(Hy[i]*s[j]+s[i]*Hy[j])/sy))}
  if(dv<1e-11&&Math.max(...free.map(i=>Math.abs(g[i])))<1e-6)break}
 return {x,v}}
// profile at b: from starts; first moved so that it stays valid
export function profile(m,psi,k,b,extra=[],r=Math.random){const {J,N,X,S:Z}=m,a=N[0].length,nA=(J-1)*a,pX=X[0].length;let best=null;const tryIt=st=>{const s=st.slice();s[k]=b;let q=minim(m,s,k);if(q&&(!best||q.v<best.v))best=q};
 tryIt(psi);for(const e of extra)tryIt(e);
 // scaled versions: everything of the location in proportion to b
 if(k>=nA&&k<nA+pX&&psi[k]!==0){const f=b/psi[k];tryIt(psi.map((v,i)=>i<nA+pX?v*f:v))}
 // equal-spaced thresholds, and random ones
 for(let t=0;t<2;t++){const s=psi.map(()=>0);const h=Math.exp(r()*3-1.5);for(let j=0;j<J-1;j++)s[j*a]=(j-(J-2)/2)*h;if(k<nA+pX&&k>=nA){const mean=X.reduce((t,q)=>t+q[k-nA],0)/X.length;for(let j=0;j<J-1;j++)s[j*a]+=b*mean}
  for(let q=nA+pX;q<s.length;q++)s[q]=(r()-.5)*3;tryIt(s)}
 return best}
// followed from psi in steps to b, then with other starts
export function pathProfile(m,psi,k,b,r,steps=8,rnd=2){let p=psi.slice(),prev=null;const all=[];for(let i=1;i<=steps;i++){const at=psi[k]+(b-psi[k])*i/steps;let st=[p.slice()];if(prev)st.push(p.map((v,j)=>2*v-prev[j]));let q=null;for(const s of st){s[k]=at;const t=minim(m,s,k);if(t&&(!q||t.v<q.v))q=t}if(!q)break;prev=p;p=q.x;if(i===steps)all.push(q)}
 const c=profile(m,psi,k,b,[p],r);if(c)all.push(c);return all.length?all.reduce((x,y)=>y.v<x.v?y:x):null}
