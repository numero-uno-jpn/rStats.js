import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';import{llt}from'./util.mjs';
const y=[0.907,1.123,-0.693,-6.535,-1.595,0.443,-0.633,-0.382,1.814],v=[0.358,6.96,0.0229,13.8,1.28,0.26,0.141,0.000223,0.529],X=y.map(()=>[1]);
for(const s of[1,1e6])for(const[nm,L]of[['new',N],['mid',M],['old',O]]){const f=L.rma(y.map(a=>a*s),v.map(a=>a*s*s),{method:'ML'});console.log(s,nm,'tau2/s^2',f.tau2/s/s,'b/s',f.beta.rows[0][0]/s,'se/s',f.se/s,'ll',llt(y,v,X,f.tau2/s/s,false),f.warnings)}
const g=N.rmaMv(y.map(a=>a*1e6),v.map(a=>a*1e12),{method:'ML',random:'~ 1 | id',data:{id:y.map((_,i)=>i)}});console.log('rmaMv',g.sigma2[0]/1e12);
const ai=[12,7,8,2,2],ci=[6,5,5,0,0],yr=[2019,2019,2019,2008,2005],nn=[20,20,20,20,20];
for(const[nm,L]of[['new',N],['mid',M],['old',O]])for(const s of[1990,2000,2019])try{const f=L.rmaGlmm({measure:'OR',model:'CM.EL',method:'EE',ai,n1i:nn,ci,n2i:nn,mods:yr.map(a=>a-s)});console.log(nm,s,f.beta[1],f.se[1],f['fit.stats'].ll,f.warnings)}catch(e){console.log(nm,s,e.message)}
