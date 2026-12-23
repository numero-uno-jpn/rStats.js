import {N} from './lib.mjs';const d={y:[1,2,3.5,4,6,5,7,9,8],x:[1,2,3,4,5,6,7,8,9],g:['a','a','b','b','c','c','d','d','d']};
const f=N.lmer('y~x+(1|g)',d);for(const k of ['lmerSummary','lmerAnova','confintLmer','drop1','lmerStep','ranova'])try{console.log(k,JSON.stringify(N[k](f)).slice(0,500))}catch(e){console.log(k,e.message)}
console.log(JSON.stringify(N.lmerSummary(f,{ddf:'Kenward-Roger'})).slice(0,300));
