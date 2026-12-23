import {N,O,rng,T,show} from "./u.mjs";
// matching: brute-force reference: greedy in row order, decimal-integer exact ties
const u=rng(7);let cnt={};const bump=k=>cnt[k]=(cnt[k]??0)+1;const ex={};
for(let it=0;it<3000;it++){const n=6+u.i(14),tr=Array.from({length:n},()=>+(u()<.4));if(!tr.includes(1)||!tr.includes(0))continue;
 const xi=Array.from({length:n},()=>u.i([20,100,5000][it%3]));const f=[10,100,1000,3][it%4];const off=[0,45000,2000][it%3];
 const x=xi.map(v=>(v+off*f)/f);const est=["ATT","ATC","ATE"][u.i(3)],M=1+u.i(2);const o={estimand:est,M};if(u()<.4)o.caliper=[.1,.25,.5,1][u.i(4)];
 const r=(L,x)=>T(()=>{L.setSeed(9);const m=L.match(tr,x,o);return JSON.stringify([m.indexTreated,m.indexControl,m.indexDropped,m.weights])});
 const a=r(N,x),b=r(N,xi.map(v=>v+off*f)),c=r(O,xi.map(v=>v+off*f)),d=r(O,x),e=r(N,x.map(v=>v*1e-6)),g=r(N,x.map(v=>-v)),h=r(N,x.map(v=>v+2000));
 bump("n");if(a!==b){bump("new dec!=int");ex.a??=[tr,x,o,a,b]}if(b!==c)bump("int new!=old");if(d!==c)bump("old dec!=int");if(a!==e){bump("scale");ex.e??=[tr,x,o,a,e]}if(a!==g){bump("neg");ex.g??=[tr,x,o,a,g]}if(a!==h){bump("shift");ex.h??=[tr,x,o,a,h]}
}
show(cnt);for(const k in ex)show(k,...ex[k]);
