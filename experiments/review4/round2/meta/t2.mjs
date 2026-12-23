import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';import{llt}from'./util.mjs';
const y=[-226724.9332941271,-30.205633102780478,-10715.645635269211],v=[4914000000,420300,17590000],X=y.map(()=>[1]);
for(const L of[N,M,O]){const f=L.rma(y,v,{method:'ML'});console.log(f.tau2,f['se.tau2'],f.beta.rows[0][0],f.se,llt(y,v,X,f.tau2,false))}
for(const c of [{tau2Init:0},{maxiter:1000},{maxiter:10000}]) try{console.log(c,N.rma(y,v,{method:'ML',control:c}).tau2)}catch(e){console.log(e.message)}
const g=N.rmaMv(y,v,{random:'~ 1 | id',data:{id:[1,2,3]},method:'ML'});console.log(g.sigma2,g.b??g.beta,g.se,llt(y,v,X,g.sigma2[0],false));
for(let t=1e3;t<1e11;t*=1.6)console.log(t.toExponential(2),llt(y,v,X,t,false).toFixed(5));
for(const s of [1e-6,1e-4,1e-2,1,100]) console.log(s,N.rma(y.map(a=>a*s),v.map(a=>a*s*s),{method:'ML'}).tau2/s/s)
