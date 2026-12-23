import * as O from './or.mjs';
const L={old:await import('../lib/old.mjs'),new:await import('../lib/new.mjs')};
function max1(S,z){let b=[-1,-1e9];for(let f=-.98;f<.99;f+=.01){const r=O.evalAt(S,[f],[],z);if(r.ll>b[1])b=[f,r.ll,r]}return b}
for(const [seed,ph,gl] of [[1,.5,22],[2,.5,22],[3,.4,24],[4,.6,20],[5,.5,24],[6,.3,28]]){const g=O.gauss(O.rng(seed));const n=90;const y=[];let w=0;for(let t=0;t<n;t++){w=ph*w+g();y.push(t<2?w:2*y[t-1]-y[t-2]+w)}
 for(let t=40;t<40+gl;t++)y[t]=NaN;const S=O.setup(y,2,0,1,0);const b=max1(S,y);
 const r=[];for(const k in L){const f=L[k].arima(y,{order:[1,2,0]});const o=O.evalAt(S,f.model.phi,[],y);r.push(`${k} ar1 ${f.coef[0].toFixed(4)} se ${Math.sqrt(f.varCoef[0][0]).toFixed(4)} s2 ${f.sigma2.toFixed(4)} ll ${f.loglik.toFixed(3)} nobs ${f.nobs} (exact ll there ${o.ll.toFixed(3)})`)}
 console.log(`seed ${seed} gap ${gl}: exact max ar1 ${b[0].toFixed(2)} ll ${b[1].toFixed(3)} s2 ${b[2].s2.toFixed(4)} nu ${b[2].nu} |`,r.join(' | '))}
