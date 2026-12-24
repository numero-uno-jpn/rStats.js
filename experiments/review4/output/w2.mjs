import {N,O,t} from './h.mjs';const J=N.localeJa();const sh=(k,r)=>console.log(k,(r.warnings??r).map?.(w=>[w.slice(0,140),N.translateWarning(w,J)===w?'UNTRANSLATED':'ok']));
const y=[5.1,4.8,6.2,5.9,5.5,6.8,4.9,5.3],g=['a','a','a','a','b','b','b','b'];
for(const a of [()=>N.free1way([y.slice(0,4),y.slice(4)],{mu:.5,B:100}),()=>N.free1way([y.slice(0,4),y.slice(4)],{mu:.5,exact:true})])try{sh('free1way',a())}catch(e){console.log(e.message)}
try{sh('lm',N.lm('y~g+gb',{y,g,gb:[1,2,3,4,2,3,1,5]}))}catch(e){console.log(e.message)}
