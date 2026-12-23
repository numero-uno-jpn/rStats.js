import * as A from '../lib/new.mjs';import * as O from '../lib/old.mjs';import * as M from '../lib/mid.mjs';import{mk}from'./u.mjs';
const tsd=v=>{const s=[...v].sort((a,b)=>a-b),t=Math.ceil(.1*s.length),k=s.slice(t,s.length-t),m=k.reduce((a,b)=>a+b)/k.length;return Math.sqrt(k.reduce((a,b)=>a+(b-m)**2,0)/(k.length-1))||1};
function ref(X,y,w,x0,o){const p=x0.length,n=y.length;const sc=x0.map((_,j)=>o.normalize!==false&&p>1?tsd(X.map(r=>r[j])):1);const dv=x0.map((_,j)=>j).filter(j=>!(o.parametric||[]).includes(j));
const d=X.map(r=>Math.hypot(...dv.map(j=>(r[j]-x0[j])/sc[j])));const h=o.span<=1?[...d].sort((a,b)=>a-b)[Math.floor(n*o.span+1e-5)-1]:Math.max(...d)*o.span**(1/dv.length);
const k=d.map((v,i)=>h>0?(v/h<1-1e-12?(1-(v/h)**3)**3*w[i]:0):v===0?w[i]:0);const id=k.map((v,i)=>i).filter(i=>k[i]>0);if(!id.length)return{v:NaN,g:NaN,cond:NaN};
const S=id.reduce((a,i)=>a+k[i],0);const m=x0.map((_,j)=>id.reduce((a,i)=>a+k[i]*X[i][j],0)/S),sp=x0.map((_,j)=>Math.sqrt(id.reduce((a,i)=>a+k[i]*(X[i][j]-m[j])**2,0)/S)||1);
const bas=r=>{const u=r.map((v,j)=>(v-m[j])/sp[j]);const z=[1];if(o.degree>=1)z.push(...u);if(o.degree>=2)for(let a=0;a<p;a++)for(let b=a;b<p;b++)if(!(a===b&&(o.dropSquare||[]).includes(a)))z.push(u[a]*u[b]);return z};
const Z=id.map(i=>bas(X[i])),c=bas(x0),rt=id.map(i=>Math.sqrt(k[i]));const Q=[],R=[];let mn=1;for(let j=0;j<c.length;j++){let q=Z.map((z,i)=>z[j]*rt[i]);const nn=Math.hypot(...q);const rr=Array(j).fill(0);for(let t=0;t<3;t++)Q.forEach((b,a)=>{const s=b.reduce((e,v,i)=>e+v*q[i],0);rr[a]+=s;q=q.map((v,i)=>v-s*b[i])});const l=Math.hypot(...q);mn=Math.min(mn,l/nn);if(!(l>1e-9*nn))return{v:NaN,g:NaN,cond:0};Q.push(q.map(v=>v/l));R.push([...rr,l])}
const z=[];R.forEach((r,j)=>z.push((c[j]-z.reduce((s,v,a)=>s+v*r[a],0))/r[j]));let v=0,g=0,se=0;const row=Array(n).fill(0);id.forEach((i,t)=>{const l=rt[t]*z.reduce((s,zz,a)=>s+zz*Q[a][t],0);v+=l*y[i];g+=Math.abs(l);se+=l*l/w[i];row[i]=l});return{v,g,cond:mn,se:Math.sqrt(se),row}}
const t0=Date.now();let seed=+process.argv[2]||0;const S={};const out=[];
while(Date.now()-t0<50000){seed++;const R=mk(seed);const p=R.pick([1,1,2,2,3,4]),n=R.int(12,45);const kind=R.pick(['norm','disc','corr','skew','mix']);
const X=Array.from({length:n},()=>{const b=R.N();return Array.from({length:p},(_,j)=>kind==='norm'?R.N()*10**j:kind==='disc'?R.int(0,4):kind==='corr'?b+.01*R.N():kind==='skew'?Math.exp(1.3*R.N()):j%2?R.int(0,1):R.N())});
const y=X.map(r=>30+r.reduce((a,v,j)=>a+Math.sin(v)*(j+1),0)+R.N());const w=R.u()<.3?y.map(()=>R.pick([0,1,2,.5])):y.map(()=>1);
const o={span:R.pick([.3,.5,.75,1,1.4,2]),degree:R.pick([0,1,1,2,2]),surface:'direct',normalize:R.pick([true,false])};if(p>1&&R.u()<.3)o.parametric=[R.int(0,p-1)];if(o.degree===2&&R.u()<.3)o.dropSquare=[R.int(0,p-1)];const oo={...o,weights:w};
let f;try{f=[A,M,O].map(Z=>Z.loess(X,y,oo))}catch(e){let k=0;try{O.loess(X,y,oo);k=1}catch{}if(k)console.log('ERR',seed,e.message);continue}
const nd=Array.from({length:6},()=>{const a=R.pick(X),b=R.pick(X);const t=R.pick([0,.5,.5,1.3]);return a.map((v,j)=>v+t*(b[j]-v))});const pr=[A,M,O].map((Z,i)=>Z.predictLoess(f[i],nd,{se:true}));
const key='p'+p+' '+kind+' d'+o.degree;S[key]??={n:0,cmp:0,bad:0,badM:0,badO:0,se:0,stat:0};const s=S[key];s.n++;
const chk=(pt,vn,vm,vo,sn)=>{const e=ref(X,y,w,pt,o);if(!(e.cond>1e-4)||!(e.g<50))return e;s.cmp++;if(!(Math.abs(vn-e.v)<1e-5)){s.bad++;out.push([seed,key,JSON.stringify(o),vn,vm,vo,e.v,e.cond,e.g])}if(!(Math.abs(vm-e.v)<1e-5))s.badM++;if(!(Math.abs(vo-e.v)<1e-5))s.badO++;if(sn!==undefined&&!(Math.abs(sn-f[0].s*e.se)<1e-5*(1+f[0].s*e.se)))s.se++;return e};
const E=X.map((r,i)=>chk(r,f[0].fitted[i],f[1].fitted[i],f[2].fitted[i]));nd.forEach((r,i)=>chk(r,pr[0].fit[i],pr[1].fit[i],pr[2].fit[i],pr[0].se[i]));
if(E.every(e=>e.cond>1e-4)&&w.every(v=>v===1)){const L=E.map(e=>e.row);const tr=L.reduce((a,r,i)=>a+r[i],0),ss=L.flat().reduce((a,v)=>a+v*v,0);if(!(Math.abs(f[0].enp-ss)<1e-5*(1+ss))||!(Math.abs(f[0].traceHat-tr)<1e-5*(1+tr)))s.stat++}}
console.log(seed);console.table(S);out.sort((a,b)=>b[8]<a[8]?1:-1);out.slice(0,25).forEach(r=>console.log(r.join(' ')));
