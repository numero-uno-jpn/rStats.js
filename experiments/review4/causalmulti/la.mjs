import {N,O,rng,T,show,rel} from "./u.mjs";const u=rng(41);
const p0=Z=>Z[0].length;const st={};const b=k=>st[k]=(st[k]??0)+1;const ex={};
// qr rank vs svd rank, random near-dependent, various tol
for(let it=0;it<3000;it++){const n=5+u.i(12),p=2+u.i(4),X=Array.from({length:n},()=>Array.from({length:p},()=>it%3?u.n():u.i(4)));const sc=X[0].map(()=>10**(u.i(7)-3)),of=X[0].map(()=>it%4==0?2000:0);for(const r of X)for(let j=0;j<p;j++)r[j]=r[j]*sc[j]+of[j];let dep=0;if(it%2){dep=1;const c=X[0].map(()=>u.i(5)-2);for(const r of X)r.splice(u.n()>9?0:p,0,r.reduce((s,v,j)=>s+c[j]*v,0));}
 const Z=X.map(r=>[1,...r]);for(const tol of [1e-7,1e-11]){const q=N.qr(Z,{tol}),o=O.qr(Z,{tol});b("n");if(q.rank!==o.rank){b("rank diff tol"+tol+" dep"+dep);ex["rk"+dep+tol]??=[q.rank,o.rank]}
 // reconstruct
 const XX=N.qrX(q,{ncol:Math.max(p0(Z),1)}),piv=q.pivot;let e=0;for(let i=0;i<n;i++)for(let j=0;j<XX[0].length;j++)e=Math.max(e,Math.abs(XX[i][j]-Z[i][piv[j]-1])/(Math.max(...Z.map(r=>Math.abs(r[piv[j]-1])))||1));if(e>1e-10){b("recon");ex.recon??=[Z,e]}
 const y=Z.map(()=>u.n());const fi=N.qrFitted(q,y),fo=O.qrFitted(o,y);if(q.rank===o.rank&&fi.some((v,i)=>Math.abs(v-fo[i])>1e-8))b("fitted differ")}}
// tol 0 with zero col
{const q=N.qr([[1,0,2],[2,0,1],[3,0,5],[1,0,1]],{tol:0});show("tol0",q.rank,N.qrX(q))}
// eigen general: residual tr/det, compare old
for(let it=0;it<500;it++){const n=2+u.i(5),A=Array.from({length:n},()=>Array.from({length:n},()=>it%2?u.n():u.i(5)-2));const g=it%5==0?A.map((r,i)=>r.map((v,j)=>v*10**(-60*(i+j)))):A;const e=T(()=>N.eigen(g,{symmetric:false})),o=T(()=>O.eigen(g,{symmetric:false}));if(typeof e=="string"){b("eig "+(typeof o)+e.slice(0,60));continue}if(typeof o!="string"&&it%5&&JSON.stringify(e.values)!==JSON.stringify(o.values))b("eigen ordinary changed");
 const K=it%5?1:0;if(K){const tr=g.reduce((s,r,i)=>s+r[i],0),su=e.values.reduce((a,b)=>a+b,0);if(Math.abs(tr-su)>1e-9*(1+Math.abs(tr)))b("trace")}}
// tiny matrices eigen scaled
for(let it=0;it<200;it++){const n=2+u.i(4),A=Array.from({length:n},()=>Array.from({length:n},()=>u.n()));const s=2**-(400+u.i(500));const e=N.eigen(A,{symmetric:false}).values,t=T(()=>N.eigen(A.map(r=>r.map(v=>v*s)),{symmetric:false}).values);if(typeof t=="string"||t.some((v,i)=>rel(v/s,e[i])>1e-8))b("eig tiny scale")}
// determinant
for(let it=0;it<500;it++){const n=1+u.i(5),E=()=>10**((u()*2-1)*(it%2?150:300)),r=Array.from({length:n},E),c=Array.from({length:n},()=>it%2?E():1),A0=Array.from({length:n},()=>Array.from({length:n},()=>u.n()));const A=A0.map((q,i)=>q.map((v,j)=>v*r[i]*c[j]));if(A.flat().some(v=>!Number.isFinite(v)||v===0||Math.abs(v)<1e-300))continue;b("det n");const d=N.determinant(A),d0=N.determinant(A0);const ref=d0.modulus+[...r,...c].reduce((s,v)=>s+Math.log(v),0);if(d.sign!==d0.sign||Math.abs(d.modulus-ref)>1e-9*(1+Math.abs(ref))){b("det bad");ex.det??=[A,d,ref,d0.sign]}}
// chol pivot
show("chol",T(()=>N.chol([[4,2],[2,1]],{pivot:true})),T(()=>N.chol([[4,2],[2,1+1.2e-15]],{pivot:true}).rank));
// kappa invZ scale
const A=[[1,2],[3,5]];for(const s of [1,1e200,1e-200]){const Z=A.map(r=>r.map(v=>v*s));show("kappa",T(()=>N.kappa(Z,{exact:true,norm:"1",invZ:N.solve(Z)})),T(()=>N.kappa(Z,{exact:true,norm:"1"})),T(()=>N.kappa(Z)))}
show(T(()=>N.kappa(A,{triangular:true,uplo:"l"})),T(()=>N.kappa(A,{method:"direct",uplo:"L"})),T(()=>O.kappa(A,{method:"direct",uplo:"L"})));
show(T(()=>N.rbind([1,null],["",3])),T(()=>N.cbind([1,null],["",3])));
show(T(()=>N.prcomp([[1,2,1],[2,3.5,1],[3,3,1]],{scale:[1,2,0]})),T(()=>N.prcomp([[1,2],[2,3.5],[3,3]],{scale:[1,2]}).sdev),T(()=>O.prcomp([[1,2],[2,3.5],[3,3]],{scale:[1,2]}).sdev));
show(st);for(const k in ex)show(k,...ex[k]);
