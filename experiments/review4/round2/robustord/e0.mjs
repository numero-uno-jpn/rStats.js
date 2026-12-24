import {L,gen,tr} from './ord-lib.mjs';import {rng} from './rng.mjs';const R=rng(3);const d=gen(R,80,4);const N=L.new;
const m=N.clm('y ~ x*g',{x:d.u,y:d.y,g:d.g});const e=N.emmeans(m,'~g',{mode:'prob',by:['y']});console.log(Object.keys(e));console.log(tr(()=>N.emmeans(m,'~ y|g',{mode:'prob'}).values??0),JSON.stringify(e).slice(0,600));
console.log(N.clmPredict(m,{newdata:{x:[1,2],g:['a','b']},seFit:true}));console.log(N.clmAnova(m,{type:2}));console.log(N.clmConfint(m));console.log(Object.keys(N).filter(k=>/emm|summaryE/i.test(k)).join());
