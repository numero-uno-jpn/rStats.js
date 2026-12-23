import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {rng,rd} from './lib.mjs';
const r=rng(29);const lu=(a,b)=>10**(a+(b-a)*r()); let cnt=0,ch=0,tot=0;
const T0=Date.now();
while(Date.now()-T0<50000){const nn=lu(-2,5.3),nc=lu(-3,5.3),m=lu(15.3,30),lt=r()<.5; const s=(nn+nc), x=lt?s*lu(-6,0):s*lu(0,2); const lg=true;
 const b=N.pchisq(x,nn,{ncp:nc,lowerTail:lt,logP:lg}); if(!isFinite(b)||b>-1e-3||b<-1e6)continue; tot++;
 const a=N.pf(x/nn,nn,m,{ncp:nc,lowerTail:lt,logP:lg}); const o=O.pf(x/nn,nn,m,{ncp:nc,lowerTail:lt,logP:lg});
 if(rd(a,o)>1e-12) ch++; const tol=1e-10+ (s*s+x*x+100)*10/m/Math.max(1e-3,Math.abs(b)); if(!(rd(a,b)<tol)&&cnt++<20) console.log(x/nn,nn,m,nc,lt,'new',a,'lim',b,'old',o);
}
console.log({tot,cnt,ch});
