import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {rng,rd} from './lib.mjs';
const show=(...a)=>console.log(...a);
show('ncF weird',N.pf(1e300,223851453790388,2.7356e-8,{ncp:49.5}),O.pf(1e300,223851453790388,2.7356e-8,{ncp:49.5}),N.pf(1e300,223851453790388,2.7356e-8),N.pf(1e10,1e14,.29,{ncp:49.5}),N.pf(1e10,1e14,.29));
// limits: df1 huge vs inv-chisq; df2 huge vs chisq/df1
let bad=0;const r=rng(5);const lu=(a,b)=>10**(a+(b-a)*r());
let c={};
const say=(k,...a)=>{c[k]=(c[k]||0)+1;if(c[k]<=6)show(k,...a)};
for(let i=0;i<20000;i++){const n=lu(-2,6),m=lu(12,45)*Math.max(1,n*n);const q=lu(-3,3)*1; const lt=r()<.5;
 const a=N.pf(q,m,n,{lowerTail:lt}),b=N.pchisq(n/q,n,{lowerTail:!lt}); const tol=1e-11+ (n+n*n)*100/m; if(b>1e-250&&rd(a,b)>tol) say('pf big df1',q,m,n,lt,a,b,O.pf(q,m,n,{lowerTail:lt}));
 const p=r()<.5?r():lu(-100,0); const u=N.qf(p,m,n,{lowerTail:lt}), v=n/N.qchisq(p,n,{lowerTail:!lt}); if(isFinite(v)&&v>1e-300&&rd(u,v)>tol*Math.max(1,1e2/n)) say('qf big df1',p,m,n,lt,u,v,O.qf(p,m,n,{lowerTail:lt}));
 const u2=N.qf(p,n,m,{lowerTail:lt}), v2=N.qchisq(p,n,{lowerTail:lt})/n; const t2=1e-10+(n+1)*(n+v2*n+1)*100/m; if(isFinite(v2)&&v2>1e-290&&rd(u2,v2)>t2*Math.max(1,10/n)) say('qf big df2',p,n,m,lt,u2,v2,O.qf(p,n,m,{lowerTail:lt}));
 // noncentral, df2 huge -> nchisq
 const nn=lu(-1,3.5),ncp=lu(-2,3.5),mm=lu(13,40); const x=(nn+ncp)/nn*Math.exp((r()-.5)*2*Math.min(3,3/Math.sqrt(nn))); const a3=N.pf(x,nn,mm,{ncp,lowerTail:lt}),b3=N.pchisq(x*nn,nn,{ncp,lowerTail:lt}); if(b3>1e-200&&rd(a3,b3)>1e-9+1e4*(nn+ncp)**2/mm) say('pf ncp big df2',x,nn,mm,ncp,lt,a3,b3,O.pf(x,nn,mm,{ncp,lowerTail:lt}));
}
show(c);
