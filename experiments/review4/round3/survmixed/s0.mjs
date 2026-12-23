import {N} from './lib.mjs';
const d={t:[1,2,3,4,5,6,7,8],s:[1,1,0,1,1,0,1,0],x:[1,0,2,1,3,1,0,2]};const f=N.coxph('Surv(t,s)~x',d);console.log(Object.keys(f));console.log(JSON.stringify(N.survfit(f,{newdata:{x:[0,3]}})));
console.log(JSON.stringify(N.survfit(f)));
