import * as A from '../lib/new.mjs';import * as O from '../lib/old.mjs';import * as M from '../lib/mid.mjs';import{mk}from'./u.mjs';
const conv=(a,b)=>{const r=Array(a.length+b.length-1).fill(0);a.forEach((u,i)=>b.forEach((v,j)=>r[i+j]+=u*v));return r};
export function ref(y,phi,theta,d,D,s){const n=y.length;let del=[1];for(let i=0;i<d;i++)del=conv(del,[1,-1]);for(let i=0;i<D;i++)del=conv(del,[1,...Array(s-1).fill(0),-1]);const m=del.length-1;const N=n-m;
 // ARMA autocov by MA(inf)
 const K=6000;const psi=[1];for(let k=1;k<K;k++){let v=theta[k-1]||0;for(let i=1;i<=phi.length&&i<=k;i++)v+=phi[i-1]*psi[k-i];psi.push(v)}const g=Array.from({length:N},(_,h)=>{let a=0;for(let k=0;k+h<K;k++)a+=psi[k]*psi[k+h];return a});
 const sol=(w,init)=>{const r=init.slice();for(let t=m;t<n;t++){let v=w(t-m);for(let i=1;i<=m;i++)v-=del[i]*r[t-i];r.push(v)}return r};
 const Psi=Array.from({length:N},(_,j)=>sol(k=>+(k===j),Array(m).fill(0)));const E=Array.from({length:m},(_,j)=>sol(()=>0,Array.from({length:m},(_,i)=>+(i===j))));
 // Psi*Gamma
 const cov=(a,b)=>{let v=0;for(let i=0;i<=a-m;i++){const pa=Psi[i][a];if(!pa)continue;for(let j=0;j<=b-m;j++)v+=pa*g[Math.abs(i-j)]*Psi[j][b]}return v};
 // sequential Gram: work with innovations via incremental regression: observed rows -> Cholesky with diffuse regressors
 const ob=[...y.keys()].filter(t=>!Number.isNaN(y[t]));const C=ob.map(a=>ob.map(b=>b<=a?cov(a,b):0));const k=ob.length;const Lw=ob.map(()=>Array(k).fill(0));
 // pivot: cholesky with possibly singular first m (cov 0): use nugget-free diffuse through augmented big prior in exact QR => do elimination: add tau*E E' with tau exact limit through two-run Richardson
 const run=tau=>{const L=ob.map(()=>Array(k).fill(0));const e=Array(k);const S=Array(k);for(let i=0;i<k;i++){for(let j=0;j<=i;j++){let v=C[i][j];for(let q=0;q<m;q++)v+=tau*E[q][ob[i]]*E[q][ob[j]];for(let h=0;h<j;h++)v-=L[i][h]*L[j][h];if(i===j){S[i]=v;L[i][i]=Math.sqrt(v)}else L[i][j]=v/L[j][j]}let v=y[ob[i]];for(let h=0;h<i;h++)v-=L[i][h]*e[h];e[i]=v/L[i][i]}return{e,S}};
 return{ob,m,run,E}}
if(import.meta.url.endsWith('/'+process.argv[1].split('/').pop())){const t0=Date.now();let seed=+process.argv[2]||0;const S={};const ex=[];
while(Date.now()-t0<50000){seed++;const R=mk(seed);const s=R.pick([4,4,3,6]);const d=R.int(0,3),D=R.int(0,2);if(d+D<1)continue;const phi=[R.pick([0,.5,.9,.99,.999,.9999])],th=[R.pick([0,.4,-.5])];const m=d+D*s;const n=m+R.int(12,28);
let x=[];for(let i=0,p=0;i<n;i++)x.push(p=p*phi[0]+R.N());for(let k=0;k<d;k++){let a=0;x=x.map(v=>a+=v)}for(let k=0;k<D;k++)x.forEach((v,i)=>{if(i>=s)x[i]=v+x[i-s]});const y=x.slice();const gap=R.u()<.5;if(gap){const a=R.int(0,n-8),l=R.int(1,5);for(let i=a;i<a+l;i++)y[i]=NaN}
const op={order:[1,d,1],seasonal:{order:[0,D,0],period:s},fixed:[phi[0],th[0]],transformPars:false,method:'ML'};let f;try{f=[A,M,O].map(Z=>Z.arima(y,op))}catch(e){ex.push([seed,e.message]);continue}
const key='d+D'+(d+D)+' phi'+phi+(gap?' gap':'');const t=(S[key]??={n:0,sw:0,dev:0,devM:0,s2:0});t.n++;const q=f[0];const ssq=q.residuals.reduce((a,v)=>a+(Number.isNaN(v)?0:v*v),0);
const r=ref(y,phi,th,d,D,s);const a=r.run(1e7).e;const res=r.ob.map(i=>q.residuals[i]);const rm=r.ob.map(i=>f[1].residuals[i]);const sd=Math.sqrt(q.sigma2);
const switched=res.filter(v=>v===0).length>=1;if(switched)t.sw++;const b=r.run(1e7);const dv=(z)=>Math.max(...z.map((v,i)=>b.S[i]>1e4&&i<m+8&&b.S[i]>1e5?0:Math.abs(v-a[i])))/sd;t.dev=Math.max(t.dev,dv(res));t.devM=Math.max(t.devM,dv(rm));const s2=a.reduce((c,v,i)=>b.S[i]>1e5?c:c+v*v,0)/(r.ob.length-m);t.s2=Math.max(t.s2,Math.abs(s2/q.sigma2-1));if(dv(res)>.05)ex.push([seed,key,m,n,dv(res),ssq/(q.nobs*q.sigma2),s2/q.sigma2,switched])}
console.log(seed);console.table(S);ex.slice(0,20).forEach(e=>console.log(e.join(' ')))}
