import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {R,Z,A,pick,T,near} from './lib.mjs';
console.log(JSON.stringify(N.gsdesignNormal([.3,.6,1],.3,{deltaFb:0})));
// MC of crossing (vectorised): boundaries from result
function mc(t,eb,fb,theta,two,M=400000){let up=0,lowr=0;const K=t.length;for(let m=0;m<M;m++){let b=0,p=0;for(let k=0;k<K;k++){b+=theta*(t[k]-p)+Math.sqrt(t[k]-p)*Z();p=t[k];const z=b/Math.sqrt(t[k]);if(two){if(Math.abs(z)>=eb[k]){z>0?up++:lowr++;break}if(fb&&Math.abs(z)<=fb[k])break}else{if(z>=eb[k]){up++;break}if(fb&&z<=fb[k])break}}}return [up/M,lowr/M]}
let t0=Date.now();
for(let k=0;k<14&&Date.now()-t0<45000;k++){const K=2+Math.floor(R()*3);let t=[];while(t.length<K-1){t=[...new Set([...t,+(0.05+.9*R()).toFixed(2)])]}t.sort((a,b)=>a-b);if(k%2)t[K-2]=1-pick([1e-3,1e-4,1e-5,.01]);t.push(1);if(k%4==3&&K>2)t[0]=t[1]*(1-pick([1e-4,.001,3e-6]));
 const alt=pick(['two.sided','one.sided']);const o={alternative:alt,sigLevel:pick([.05,.01]),power:pick([.8,.9]),deltaEb:pick([0,.25,.5]),...(R()<.6?{deltaFb:pick([0,.25,.5])}:{})};
 const s=Date.now();const r=T(()=>N.gsdesignNormal(t,.3,o));const el=Date.now()-s;const q=T(()=>O.gsdesignNormal(t,.3,o));if(r.err){console.log(t,o,r.err,q.err);continue}
 const eb=r.effBdry??r.efbdry??r.effBoundary,fb=r.futBdry;
 const n=(r.sampleSize?.total??r.sampleSize);
 const th=r.drift??0;
 console.log(JSON.stringify([t,o,el,r]).slice(0,600),'OLD',JSON.stringify([q.effBdry,q.sampleSize]));
 if(eb)console.log('  size',mc(t,eb,null,0,alt=='two.sided'),th?mc(t,eb,fb,th,alt=='two.sided'):'' );
}
