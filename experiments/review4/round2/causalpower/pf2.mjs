import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';
// identities: pf(q,m,n)=1-pf(1/q,n,m); qf inversion; chi2 limits: pf(q,m,inf)=pchisq(qm,m); m huge: 1-pchisq(n/q,n); monotonic across thresholds
const LL=[['N',N],['M',M],['O',O]];
let c={};const nt=(k,m)=>{(c[k]??=[]).push(m)};
for(const m of process.argv[2]?[1.1e20,1e25,1e30,1e37,1e60]:[1e8,1e15,1e19,9e19,1.1e20,1e22,1e25,1e27,1e30,1e33,1e36,1e40,1e60,1e300])for(const n of process.argv[2]?[3,1e4,1e11,1e16]:[.5,1,3,60,1e4,1e8,2e9,1e11,1e13,1e16,1e20,1e25,1e30])for(const z of [-30,-5,-1,-.01,0,.5,3,8]){
 const sd=Math.sqrt(2/m+2/n);const q=n>1e3?1+z*sd:Math.exp(z*Math.min(sd,.8)); if(q<=0||q===1&&z)continue;
 for(const lower of [true,false]){const p=N.pf(q,m,n,{lowerTail:lower});
 // reference: when n << m by 1e12: chisq limit
 if(n<m*1e-14){const ref=N.pchisq(n/q,n,{lowerTail:!lower});if(ref>1e-290&&Math.abs(p-ref)>1e-9*ref*(1+Math.abs(Math.log(ref))))nt('lim',{m,n,q,z,lower,p,ref,o:O.pf(q,m,n,{lowerTail:lower})})}
 // normal/wilson-hilferty only for both >1e13
 if(n>=1e13&&m>=1e15){const x=(q-1)/sd;const ref=N.pnorm(x,{lowerTail:lower});if(Math.abs(p-ref)>1e-5*(ref)*(1+Math.abs(x)**3)&&ref>1e-300)nt('norm',{m,n,q,z,lower,p,ref,o:O.pf(q,m,n,{lowerTail:lower})})}
 const inv=N.pf(1/q,n,m,{lowerTail:!lower});if(Math.abs(1/q*q-1)==0&&Math.abs(p-inv)>1e-9*p&&p>1e-300)nt('recip',{m,n,q,z,lower,p,inv});
 if(p>1e-12&&p<1-1e-9){const qq=N.qf(p,m,n,{lowerTail:lower});const p2=N.pf(qq,m,n,{lowerTail:lower});const ulp=N.df(qq,m,n)*qq*4e-16;if(Math.abs(p2-p)>1e-9*p+3*ulp)nt('qf',{m,n,q,lower,p,qq,p2})}
 if(process.argv[2])for(const ncp of [1e-5,1,50,1e4,m*1e-3,m*.99,m,m*1.01,m*50]){if(!(ncp<1e290))continue;
   const pn=N.pf(q*(1+ncp/m),m,n,{ncp,lowerTail:lower});
   // F'(m huge): num = 1+ncp/m with rel var ~ 2/m => limit
   if(n<m*1e-14){const ref=N.pchisq(n/q,n,{lowerTail:!lower});if(ref>1e-200&&!(Math.abs(pn-ref)<=1e-7*ref*(1+Math.abs(Math.log(ref)))))nt('ncp '+(ncp>m?'big':'small'),{m,n,q:q*(1+ncp/m),ncp,lower,pn,ref,o:O.pf(q*(1+ncp/m),m,n,{ncp,lowerTail:lower}),mid:M.pf(q*(1+ncp/m),m,n,{ncp,lowerTail:lower})})}
 }}}
for(const [k,v] of Object.entries(c)){console.log(k,v.length);v.filter((_,i)=>i%Math.ceil(v.length/6)==0).forEach(x=>console.log('  ',JSON.stringify(x)))}
