import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';
console.warn=()=>{};
let c={tot:0,out:0,oldOut:0,midOut:0,missOld:0},sh=0;
for(const p1 of [1e-5,5e-5,1e-4,3e-4,1e-3,.01])for(const n of [1e4,1e5,1e6,1e7,1e8])for(const power of [.2,.5,.8,.9])for(const sigLevel of [.05,.001])for(const alternative of ['two.sided','one.sided']){
 const q={n,p1,p2:null,power,sigLevel,alternative};const g=L=>{try{const r=L.powerPropTest(q);return [r.p2,L.powerPropTest({...q,power:null,p2:r.p2}).power,r.warnings]}catch(e){return [NaN,e.message]}};
 const [a,m,o]=[N,M,O].map(g);if(!(a[0]<=1))continue;c.tot++;if(a[0]<p1){c.out++;if(sh++<12)console.log(JSON.stringify(q),'N',a,'M',m,'O',o)} if(o[0]<p1)c.oldOut++;if(m[0]<p1)c.midOut++;
 const q1={n,p2:p1,p1:null,power,sigLevel,alternative};try{const r=N.powerPropTest(q1);if(r.p1>p1||r.p1<0){console.log('p1 out',JSON.stringify(q1),r.p1,JSON.stringify(r.warnings),O.powerPropTest(q1).p1)}}catch(e){console.log('p1err',e.message)}}
console.log(c);
// analytic solution inside
const q={n:1e7,p1:1e-4,p2:null,power:.8,sigLevel:.05};
let lo=1e-4,hi=1e-3;for(let i=0;i<100;i++){const m=(lo+hi)/2;N.powerPropTest({...q,power:null,p2:m}).power<.8?lo=m:hi=m}console.log('bisect in [p1,1]',lo);
