import * as N from '../lib/new.mjs';
try{const r=N.roc([1,1,1,0,0,0],[3,4,1,2,0,1.5]);console.log(Object.keys(r));for(const f of [()=>N.smoothRoc(r,{method:'binormal'}),()=>N.varRoc(r,{method:'obuchowski'}),()=>N.varRoc(r,{method:'delong'})])try{const q=f();console.log(typeof q=='object'?Object.keys(q):q, q.auc)}catch(e){console.log(e.message)}}catch(e){console.log(e.message)}
