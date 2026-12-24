import * as A from '../lib/new.mjs';import * as O from '../lib/old.mjs';import * as M from '../lib/mid.mjs';import{mk}from'./u.mjs';
const conv=(a,b)=>{const r=Array(a.length+b.length-1).fill(0);a.forEach((u,i)=>b.forEach((v,j)=>r[i+j]+=u*v));return r};
function solve(A,b){A=A.map((r,i)=>[...r,b[i]]);const n=b.length;for(let i=0;i<n;i++){let p=i;for(let j=i;j<n;j++)if(Math.abs(A[j][i])>Math.abs(A[p][i]))p=j;[A[i],A[p]]=[A[p],A[i]];for(let j=0;j<n;j++)if(j!==i){const f=A[j][i]/A[i][i];for(let k=i;k<=n;k++)A[j][k]-=f*A[i][k]}}return A.map((r,i)=>r[n]/r[i])}
export function ref(y,phi,theta,d,D,s){const n=y.length;let del=[1];for(let i=0;i<d;i++)del=conv(del,[1,-1]);for(let i=0;i<D;i++)del=conv(del,[1,...Array(s-1).fill(0),-1]);const m=del.length-1,N=n-m;
const g=[(1+2*phi*theta+theta**2)/(1-phi**2),(1+phi*theta)*(phi+theta)/(1-phi**2)];for(let h=2;h<N;h++)g.push(phi*g[h-1]);
const sol=(w,init)=>{const r=init.slice();for(let t=m;t<n;t++){let v=w(t-m);for(let i=1;i<=m;i++)v-=del[i]*r[t-i];r.push(v)}return r};
const Psi=Array.from({length:N},(_,j)=>sol(k=>+(k===j),Array(m).fill(0)));const E=Array.from({length:m},(_,j)=>sol(()=>0,Array.from({length:m},(_,i)=>+(i===j))));
const det=[];const basis=[];const rows=[];// contrasts as vectors over w
const res=Array(n).fill(NaN);const ech=[];
for(let t=0;t<n;t++){if(Number.isNaN(y[t]))continue;const e=E.map(c=>c[t]);const r=e.slice();for(const{v,p}of ech){const f=r[p]/v[p];v.forEach((q,i)=>r[i]-=f*q)}const p=r.findIndex(v=>Math.abs(v)>1e-6);if(p>=0){ech.push({v:r,p});det.push(t);res[t]=0;continue}
// e = sum c_k E_det_k ; least squares through ech rows
let c;{const k=det.length;const G=det.map(a=>det.map(b=>E.reduce((z,q)=>z+q[a]*q[b],0)));const b=det.map(a=>E.reduce((z,q)=>z+q[a]*q[t],0));c=solve(G,b).map(v=>Math.abs(v-Math.round(v))<1e-6?Math.round(v):v)}
rows.push({t,z:y[t]-c.reduce((a,v,k)=>a+v*y[det[k]],0),w:Psi.map(P=>P[t]-c.reduce((a,v,k)=>a+v*P[det[k]],0))})}
const L=[],e=[];let ssq=0,ld=0;rows.forEach((r,i)=>{L.push([]);const gw=r.w.map((_,a)=>r.w.reduce((z,v,b)=>z+v*g[Math.abs(a-b)],0));for(let j=0;j<=i;j++){let v=rows[j].w.reduce((z,q,a)=>z+q*gw[a],0);for(let h=0;h<j;h++)v-=L[i][h]*L[j][h];L[i][j]=i===j?Math.sqrt(v):v/L[j][j]}let v=r.z;for(let h=0;h<i;h++)v-=L[i][h]*e[h];e[i]=v/L[i][i];res[r.t]=e[i];ssq+=e[i]**2});return{res,ssq,nobs:rows.length,det}}
if(process.argv[1].endsWith('a3.mjs')){const t0=Date.now();let seed=+process.argv[2]||0;const S={};const ex=[];
while(Date.now()-t0<50000){seed++;const R=mk(seed);const s=R.pick([4,4,3,6]);const d=R.int(0,2),D=R.int(0,2);if(d+D<1)continue;const phi=[R.pick([0,.5,.9,.99,.999,-.8])],th=[R.pick([0,.4,-.5])];const m=d+D*s;const n=m+R.int(12,28);
let x=[];for(let i=0,p=0;i<n;i++)x.push(p=p*phi[0]+R.N());for(let k=0;k<d;k++){let a=0;x=x.map(v=>a+=v)}for(let k=0;k<D;k++)x.forEach((v,i)=>{if(i>=s)x[i]=v+x[i-s]});const lev=R.pick([0,0,50,1e4]);x=x.map(v=>v+lev);const y=x.slice();const gap=R.pick([0,0,1,2]);if(gap===1){const a=R.int(0,n-8),l=R.int(1,5);for(let i=a;i<a+l;i++)y[i]=NaN}else if(gap)y.forEach((_,i)=>{if(R.u()<.2)y[i]=NaN});
const X=R.u()<.3?Array.from({length:n},()=>R.N()):undefined;const yy=y.map((v,i)=>v+(X?3*X[i]:0));
const op={order:[1,d,1],seasonal:{order:[0,D,0],period:s},fixed:[phi[0],th[0],...(X?[3]:[])],transformPars:false,method:'ML',...(X&&{xreg:[X]})};let f;try{f=[A,M,O].map(Z=>Z.arima(yy,op))}catch(e){ex.push([seed,e.message]);continue}
const key='d+D'+(d+D)+' phi'+phi+(gap?' gap':'');const t=(S[key]??={n:0,sw:0,dev:0,devM:0,devO:0,first:0,sum:0,s2:0,fc:0});t.n++;const q=f[0];const r=ref(y,phi[0],th[0],d,D,s);const sd=Math.sqrt(q.sigma2);if(r.det.length<m)continue;
const dv=z=>Math.max(...z.map((v,i)=>Number.isNaN(y[i])||r.det.includes(i)?0:Math.abs(v-r.res[i])))/sd;const up=(k,v)=>{if(!(v<=t[k]))t[k]=v};
if(r.det.every(i=>q.residuals[i]===0))t.sw++;up('dev',dv(q.residuals));up('devM',dv(f[1].residuals));up('devO',dv(f[2].residuals));up('first',Math.max(...r.det.map(i=>Math.abs(q.residuals[i])))/sd);up('s2',Math.abs(q.sigma2/(r.ssq/r.nobs)-1));const ss=q.residuals.reduce((a,v)=>a+(v*v||0),0)/(q.nobs*q.sigma2);up('sum',Math.abs(ss-1));
if(q.residuals.some((v,i)=>Number.isNaN(v)!==Number.isNaN(y[i])))ex.push(['nan',seed]);if(dv(q.residuals)>.05||Math.abs(ss-1)>.012)ex.push([seed,key,m,n,'lev',lev,dv(q.residuals),dv(f[2].residuals),ss])}
console.log(seed);console.table(S);console.log(ex.length);ex.slice(0,20).forEach(e=>console.log(e.join(' ')))}
