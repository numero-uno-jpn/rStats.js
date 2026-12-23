import * as N0 from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {rng,rd} from './lib.mjs';
const N={};for(const k of ['pf','qf','pbeta','pchisq','qchisq'])N[k]=(...a)=>{const t=Date.now();const v=N0[k](...a);const dt=Date.now()-t;if(dt>300){const t1=Date.now();const o=O[k](...a);console.log('SLOW',dt,k,JSON.stringify(a),v,'old',o,Date.now()-t1)}return v};const r=rng(19);const lu=(a,b)=>10**(a+(b-a)*r());
for(let e=12;e<42;e+=2){const T0=Date.now();let w=[0],w2=[0],w3=[0],w4=[0];for(let i=0;i<150&&Date.now()-T0<3000;i++){const m=lu(e,e+2),n=lu(-.5,4),ncp=lu(-2,3); const q=Math.exp((r()*6-3)*Math.min(1.5,Math.sqrt(2/n))); const lt=r()<.5;
 {const a=N.pf(q,m,n,{ncp,lowerTail:lt}),b=N.pf(q,m,n,{lowerTail:lt}); const d=Math.abs(a-b)-ncp*n/m*10; if(!(d<=w[0])) w=[d,q,m,n,ncp,lt,a,b,O.pf(q,m,n,{ncp,lowerTail:lt})];}
 {const nn=lu(-1,5),nc=lu(-2,5.5),x=(nn+nc)/nn*Math.exp((r()*8-4)*Math.min(1.5,Math.sqrt(2/(nn+nc)))); const a=N.pf(x,nn,m,{ncp:nc,lowerTail:lt}),b=N.pchisq(x*nn,nn,{ncp:nc,lowerTail:lt}); const d=Math.abs(a-b)-(nn+nc)**2*10/m; if(!(d<=w2[0])) w2=[d,x,nn,m,nc,lt,a,b,O.pf(x,nn,m,{ncp:nc,lowerTail:lt})];
  // pbeta ncp both tails and vs. beta form
  const y=nn*x/m, bx=y/(1+y); const c=N.pbeta(bx,nn/2,m/2,{ncp:nc,lowerTail:lt}); const d3=Math.abs(c-b)-(nn+nc)**2*10/m; if(!(d3<=w3[0])) w3=[d3,bx,nn/2,m/2,nc,lt,c,b,O.pbeta(bx,nn/2,m/2,{ncp:nc,lowerTail:lt})];
  const p=r(); const g=N.qf(p,nn,m,{ncp:nc}),h=N.qchisq(p,nn,{ncp:nc})/nn; const d4=rd(g,h)-(nn+nc)*(10+100/nn)/m; if(!(d4<=w4[0])) w4=[d4,p,nn,m,nc,g,h,O.qf(p,nn,m,{ncp:nc})];
 }} console.log('1e'+e,'\n A',...w,'\n B',...w2,'\n C',...w3,'\n D',...w4);}
