import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {R,Z,A,pick,T,near} from './lib.mjs';
const d={r:[0,1,0,1,1],x:[1,2,3,4,5],y:[2,1,null,3,4]};
for(const L of [N,O])console.log(T(()=>L.roc('r ~ log(x)',d).auc),T(()=>L.lm('y ~ log(x)',d).coefficients));
// where does withinVar fail: random plausible, in metres
let f=0,k=0,ex;for(let i=0;i<400;i++){const n=10+Math.floor(R()*90),g=2+Math.floor(R()*4),b=Math.exp(Math.log(1e-7)+R()*Math.log(1e4));const q={groups:g,n,betweenVar:b,withinVar:null,power:.8};const w=N.powerAnovaTest(q).withinVar;k++;if(Math.abs(N.powerAnovaTest({...q,withinVar:w,power:undefined}).power-.8)>.02){f++;ex=[g,n,b,w]}}console.log('anova fails',f,k,ex);
console.log(N.powerAnovaTest({groups:3,n:40,betweenVar:4e-6,withinVar:null,power:.8}),N.powerAnovaTest({groups:3,n:40,betweenVar:4,withinVar:null,power:.8}).withinVar,O.powerAnovaTest({groups:3,n:40,betweenVar:4e-6,withinVar:null,power:.8}).withinVar);
console.log(N.powerTTest({n:1000,delta:1e-5,sd:null,power:.8}).sd,N.powerTTest({n:1000,delta:1,sd:null,power:.8}).sd,O.powerTTest({n:1000,delta:1e-5,sd:null,power:.8}).sd);
// one-sided negative delta
for(const dl of [-1e-3,-1e-2])console.log('neg',T(()=>N.powerTTest({n:20,delta:dl,sd:null,power:.02,alternative:'one.sided'}).sd));
