import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {R,Z,A,pick,T,near} from './lib.mjs';
for(const b of [1,1e-2,1e-3,1e-4,1e-5,3e-6,2e-6,1e-6,1e-7,1e-8]){const q={groups:3,n:30,betweenVar:b,withinVar:null,power:.9};const w=N.powerAnovaTest(q).withinVar;console.log('anova b',b,w/b,O.powerAnovaTest(q).withinVar/b,'back',N.powerAnovaTest({...q,withinVar:w,power:undefined}).power)}
for(const d of [1,1e-2,1e-3,1e-4,3e-5,1e-5,1e-6]){const q={n:500,delta:d,sd:null,power:.9};const w=N.powerTTest(q).sd;console.log('t sd d',d,w/d,O.powerTTest(q).sd/d,'back',N.powerTTest({...q,sd:w,power:undefined}).power)}
for(const d of [1,1e-3,1e-4,1e-5,1e-6,1e-8]){const q={n:3,delta:null,sd:d,power:.9};const w=N.powerTTest(q).delta;console.log('t delta sd',d,w/d,O.powerTTest(q).delta/d)}
for(const d of [1,1e-3,1e-4,1e-5,1e-6,1e-8]){const q={groups:3,n:3,betweenVar:null,withinVar:d,power:.9};const w=N.powerAnovaTest(q).betweenVar;console.log('anova between',d,w/d)}
for(const v of [100,1000,5000,20000,100000]){const r=N.pwrF2Test({u:3,v,power:.8}).f2;console.log('f2',v,r,N.pwrF2Test({u:3,v,f2:r}).power)}
for(const v of [100,10000,1e6]){const r=N.pwrTTest({n:v,power:.8}).d;console.log('d',v,r,N.pwrTTest({n:v,d:r}).power)}
for(const v of [1.9e-4,1.99e-4,2.01e-4,2.1e-4,2.5e-4]){const p=N.powerTTest({n:60,delta:.6,sigLevel:v}).power;const r=N.powerTTest({n:60,delta:.6,sigLevel:null,power:p}).sigLevel;console.log('lev',v,r)}
// pwrRTest 
for(const s of [.4,.49,.5,.51,.6,.9]) console.log('r',s,N.pwrRTest({n:20,r:.2,sigLevel:s,alternative:'greater'}).power,O.pwrRTest({n:20,r:.2,sigLevel:s,alternative:'greater'}).power,N.pwrRTest({n:20,r:0,sigLevel:s,alternative:'greater'}).power,T(()=>N.pwrRTest({n:20,r:-.2,sigLevel:s,alternative:'less'}).power));
console.log(T(()=>N.pwrRTest({n:20,r:.2,sigLevel:null,power:.6,alternative:'greater'})),T(()=>N.pwrChisqTest({df:2,w:0,power:.8})),T(()=>N.pwrChisqTest({df:2,w:-.2,power:.8})),T(()=>O.pwrChisqTest({df:2,w:-.2,power:.8})));
