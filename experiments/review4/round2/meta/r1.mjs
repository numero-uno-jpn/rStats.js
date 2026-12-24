import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';import{gls,diagM,inv}from'./util.mjs';
const x=[4,-4,1,-3,2,4,4],y=[0.351,-0.207,0.428,-0.285,0.615,-0.037,-0.122],v=[0.0296,0.242,0.0199,0.052,1.14,0.488,0.0656],g=[0,1,0,0,1,0,0];
const id=x.map((_,i)=>i),cl=id.map(i=>i%6);
for(const T of[0,1,5,2000]){const X=x.map((a,i)=>[a+T,(a+T)**2,(a+T)**3,g[i]]);for(const[nm,L]of[['new',N],['mid',M],['old',O]]){try{const f=L.rmaMv(y,v,{random:'~ 1 | id',data:{id},method:'ML',mods:X});const r=L.robustRma(f,cl,{clubSandwich:true});console.log(T,nm,f.sigma2,r.se.slice(3),r.ddf.slice(3),r.QM,r.QMp)}catch(e){console.log(T,nm,e.message)}}}
// own CR2: psi = v (sigma2=0?), A_g = Phi^{1/2}(Phi^{1/2}(I-H)_gg Phi Phi^{1/2})^{+1/2}Phi^{1/2} ; singletons except cluster 0 = {0,6}
const f=N.rmaMv(y,v,{random:'~ 1 | id',data:{id},method:'ML',mods:x.map((a,i)=>[a,a*a,a**3,g[i]])}),t=f.sigma2[0];
const w=v.map(a=>1/(a+t)),X=x.map((a,i)=>[1,a/4,a*a/16,a**3/64,g[i]]);const C=inv(X[0].map((_,a)=>X[0].map((_,b)=>X.reduce((s,r,i)=>s+w[i]*r[a]*r[b],0))));
const lev=X.map((r,i)=>w[i]*r.reduce((s,a,j)=>s+a*r.reduce((q,b,l)=>q+C[j][l]*b,0),0));console.log('leverages',lev);
