import {L,N,O,M,js,t,u,z,short} from "./common.mjs";
// normal check of pf huge: with both huge, exact log-scale: compare to Wilson/normal limit; identities
const g=(m,n)=>{};const D=[1e12,1e13,1e15,1e18,9.99e18,1e19,1.01e19,1e20,1e25,1e30,1e100,1e300,Infinity];
const p=[1e-300,1e-20,1e-5,.01,.3,.5,.7,.99,1-1e-9];
// roundtrip & continuity across thresholds, complement, reciprocal
let bad=0;
for(const a of D)for(const b of D){for(const pr of p){for(const lt of [true,false]){const q=N.qf(pr,a,b,{lowerTail:lt});const back=N.pf(q,a,b,{lowerTail:lt});
 const sig=Math.sqrt(2/a+2/b);const res=1.2e-16/sig; // resolution in deviates
 const zq=N.qnorm(pr,{lowerTail:lt}),zb=N.qnorm(back,{lowerTail:lt});
 if(!(Math.abs(zq-zb)<=res*2+1e-7)&&sig>1e-16){if(bad++<25)console.log("RT",a,b,pr,lt,q,back,"dz",zq-zb,"res",res)}
 // normal limit:
 const zl=(q-1)/sig;if(sig>1e-13&&!(Math.abs(zl-zq)<1e-4*(1+zq*zq)+res*2)){if(bad++<25)console.log("NL",a,b,pr,lt,q,zl,zq)}
}}
for(const zz of [-40,-8,-3,-1,-.1,0,.1,1,3,8,40]){const sig=Math.sqrt(2/a+2/b);const q=1+zz*sig;const zt=(q-1)/sig;if(!(sig>0))continue;const lo=N.pf(q,a,b),up=N.pf(q,a,b,{lowerTail:false}),ll=N.pf(q,a,b,{logP:true}),r=N.pf(1/q,b,a,{lowerTail:false});
 if(!(Math.abs(lo+up-1)<1e-12)||!(Math.abs(Math.exp(ll)-lo)<=1e-9*lo+1e-300)||!(Math.abs(N.qnorm(lo)-zt)<1e-4*(1+zt*zt)+3e-16/sig+(zt>0?1e-15*Math.exp(zt*zt/2):0))&&zt>-38)if(bad++<45)console.log("PF",a,b,q,lo,up,ll,"zt",zt);
 }}
console.log("bad",bad);
