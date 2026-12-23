import {N,O,t} from './h.mjs';const J=N.localeJa();const sh=(k,f)=>{try{const r=f();console.log(k,(r.warnings??r).map?.(w=>[w.slice(0,200),N.translateWarning(w,J)===w?'UNTRANSLATED':'ok']))}catch(e){console.log(k,e.message)}};
const y=[5.1,4.8,6.2,5.9,5.5,6.8,4.9,5.3],g=['a','a','a','a','b','b','b','b'];
sh('f1w',()=>N.free1way(y,g,{mu:.5,B:100}));sh('f1w ex',()=>N.free1way(y,g,{mu:.5,exact:true}));sh('f1w old-kind',()=>N.free1way(y,g,{B:100,weights:[1.5,1,1,1,1,1,1,1]}));
const o=['1','2','1','3','2','3','1','2','3','2','1','3'],h=['a','b','c','a','b','c','a','b','c','a','b','c'],hb=[1,2,3,1,2,1.5,2,3,1,2,2.5,3];
sh('polr',()=>N.polr('o~h+hb',{o,h,hb}));sh('clm',()=>N.clm('o~h+hb',{o,h,hb}));
sh('roc',()=>N.powerRocTest(N.roc([0,0,0,0,1,1,1,1],[1,2,3,4,3,4,5,6]),{partialAuc:[1,.8]}));
