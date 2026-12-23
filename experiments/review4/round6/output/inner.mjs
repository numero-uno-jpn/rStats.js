// profile likelihood of a cumulative link model with one scale covariate: for a fixed scale coefficient the likelihood is concave in (theta, beta)
const lg={F:t=>t>0?1/(1+Math.exp(-t)):Math.exp(t)/(1+Math.exp(t)),f:t=>{const e=Math.exp(-Math.abs(t));return e/(1+e)**2},d:(t,f)=>f*(-Math.tanh(t/2))};
function Pn(t){const x=Math.abs(t);let q;if(x<6){let s=x,a=x;for(let k=1;k<200;k++){a*=x*x/(2*k+1);s+=a;if(a<1e-17*s)break}q=.5-s*Math.exp(-x*x/2)/Math.sqrt(2*Math.PI);if(x>3.5)q=tail(x)}else q=tail(x);return t>0?1-q:q}
function tail(x){let f=0;for(let k=80;k>0;k--)f=k/(x+f);return Math.exp(-x*x/2)/Math.sqrt(2*Math.PI)/(x+f)}
const pb={F:Pn,f:t=>Math.exp(-t*t/2)/Math.sqrt(2*Math.PI),d:(t,f)=>-t*f};
export const links={logit:lg,probit:pb};
// d:{y,X,s,g|null}; p = [thresholds (per group), beta]; fixed: {j:value}
export function inner(d,K,link,zeta,fix,start){const L=links[link],ng=d.g?2:1,nt=ng*(K-1),q=d.X[0].length,m=nt+q,n=d.y.length;const free=[...Array(m).keys()].filter(j=>!fix||fix.j!==j);let p=start.slice();if(fix)p[fix.j]=fix.v;
 const ev=(p,der)=>{let v=0;const G=new Float64Array(m),H=der?Array.from({length:m},()=>new Float64Array(m)):null;for(let i=0;i<n;i++){const e=Math.exp(-zeta*d.s[i]);let xb=0;for(let j=0;j<q;j++)xb+=d.X[i][j]*p[nt+j];const o=d.g?d.g[i]*(K-1):0,y=d.y[i];const hi=y<K-1?(p[o+y]-xb)*e:Infinity,lo=y>0?(p[o+y-1]-xb)*e:-Infinity;if(!(hi>lo))return {v:Infinity};
   let pr=lo>0?L.F(-lo)-L.F(-hi):L.F(hi)-L.F(lo);if(!(pr>0))return {v:Infinity};v-=Math.log(pr);if(!der)continue;
   const fh=hi<Infinity?L.f(hi):0,fl=lo>-Infinity?L.f(lo):0,dh=fh?L.d(hi,fh):0,dl=fl?L.d(lo,fl):0;const A=fh/pr,B=fl/pr;const ah=dh/pr-A*A,al=-dl/pr-B*B,ab=A*B;
   const jh=y<K-1?[[o+y,e]]:[],jl=y>0?[[o+y-1,e]]:[];const xs=[];for(let j=0;j<q;j++)xs.push([nt+j,-d.X[i][j]*e]);const rh=y<K-1?[...jh,...xs]:[],rl=y>0?[...jl,...xs]:[];
   for(const [a,c] of rh)G[a]-=A*c;for(const [a,c] of rl)G[a]+=B*c;for(const [a,c] of rh)for(const [b,c2] of rh)H[a][b]-=ah*c*c2;for(const [a,c] of rl)for(const [b,c2] of rl)H[a][b]-=al*c*c2;for(const [a,c] of rh)for(const [b,c2] of rl){H[a][b]-=ab*c*c2;H[b][a]-=ab*c*c2}}return {v,G,H}};
 let r=ev(p,true);if(r.v===Infinity)return {v:Infinity,p};
 for(let t=0;t<150;t++){const S=free.map(j=>1/Math.sqrt(Math.max(r.H[j][j],1e-300)));const A=free.map((a,i)=>[...free.map((b,j)=>r.H[a][b]*S[i]*S[j]+(i===j?1e-11:0)),-r.G[a]*S[i]]);const k=free.length;for(let i=0;i<k;i++){let w=i;for(let c=i;c<k;c++)if(Math.abs(A[c][i])>Math.abs(A[w][i]))w=c;[A[i],A[w]]=[A[w],A[i]];for(let c=i+1;c<k;c++){const f=A[c][i]/A[i][i];for(let j=i;j<=k;j++)A[c][j]-=f*A[i][j]}}const x=Array(k);for(let i=k-1;i>=0;i--){let s=A[i][k];for(let j=i+1;j<k;j++)s-=A[i][j]*x[j];x[i]=s/A[i][i]}
  const dir=x.map((v,i)=>v*S[i]);const dec=-free.reduce((s,a,i)=>s+r.G[a]*dir[i],0);if(!(dec>1e-12))break;let a=1,np,nv;for(let c=0;c<60;c++){np=p.slice();free.forEach((j,i)=>np[j]+=a*dir[i]);nv=ev(np,false).v;if(nv<=r.v-1e-4*a*dec)break;a/=2}if(!(nv<r.v))break;p=np;r=ev(p,true)}
 return {v:r.v,p}}
// profile of beta j at b over a grid of zeta, refined; k=null: of zeta itself
export function profB(d,K,link,j,b,zs=Array.from({length:161},(_,i)=>-20+i*.25)){let best={v:Infinity};const ng=d.g?2:1,nt=ng*(K-1);const at=z=>{const sg=[1,10,100,.1].map(sc=>{const xb=d.X.map(r=>r[j]*b);const lo=Math.min(...xb),hi=Math.max(...xb),w=(hi-lo||1)*0+sc;const th=[];for(let g=0;g<ng;g++)for(let k=0;k<K-1;k++)th.push((lo+hi)/2+w*(k-(K-2)/2));return [...th,...d.X[0].map((_,q)=>q===j?b:0)]});let o={v:Infinity};for(const s of sg){const r=inner(d,K,link,z,{j:nt+j,v:b},s);if(r.v<o.v)o=r;if(o.v<1e8&&s===sg[1])break}return {...o,z}};
 for(const z of zs){const r=at(z);if(r.v<best.v)best=r}let h=.25;for(let t=0;t<14;t++){h/=1.8;for(const z of [best.z-h,best.z+h]){const r=at(z);if(r.v<best.v)best=r}}return best}
export function profZ(d,K,link,z){let o={v:Infinity};const ng=d.g?2:1;for(const sc of [1,10,.1,100,.01]){const th=[];for(let g=0;g<ng;g++)for(let k=0;k<K-1;k++)th.push(sc*(k-(K-2)/2));const r=inner(d,K,link,z,null,[...th,...d.X[0].map(()=>0)]);if(r.v<o.v)o=r}return o}
