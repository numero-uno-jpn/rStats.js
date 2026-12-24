import {N,O,rng,tr} from './lib.mjs';
const u=rng(8);let two=0,bad=0;for(let it=0;it<2500&&two<25;it++){const G=3+u.i(3),n=G+4+u.i(6);const g=Array.from({length:n},(_,i)=>i<G?i:u.i(G)),x=g.map(()=>u.n()*(u()<.15?8:1)),y=g.map(()=>u.n()*(u()<.15?8:1));const d={y,x,g:g.map(String)};const a=tr(()=>N.lmer('y~x+(1|g)',d,{REML:false})),b=tr(()=>O.lmer('y~x+(1|g)',d,{REML:false}));if(a.err||b.err||a.logLik<b.logLik+1e-4)continue;two++;
 const R=tr(()=>N.lmer('y~x+(1|g)',d));if(R.err)continue;const ra=tr(()=>N.ranova(R));if(ra.err||Math.abs(ra.logLik[0]-R.logLik)>1e-8){bad++;console.log(it,ra)}
 const la=tr(()=>N.lmerStep(R));if(la.err){console.log('step',la.err)}
 if(two<4){const bt=tr(()=>N.bootMerLmer(R,q=>[q.logLik],{nsim:20,seed:1}));const sims=tr(()=>N.simulateLmer(R,{nsim:20,seed:1}));const S=Object.values(sims).find(v=>Array.isArray(v)&&Array.isArray(v[0]));let w=0;console.log(Object.keys(sims).join(),S?.length,bt.err??bt.t.length);if(!bt.err&&S?.length===20)S.forEach((ys,i)=>{const q=tr(()=>N.lmer('y~x+(1|g)',{...d,y:ys}));if(!q.err&&Math.abs(q.logLik-bt.t[i][0])>1e-6){w++;if(w<3)console.log('boot',i,q.logLik,bt.t[i])}});console.log('boot mism',w)}}
console.log({two,bad});
const dd={t:[1,2,3,4,5,6,7,8],s:[1,1,0,1,1,0,1,0],x:[1,0,2,1,3,1,0,2]};const cf=N.coxph('Surv(t,s)~x',dd);
new Set([cf]).forEach(N.coxZph);new Set([cf]).forEach(N.survfit);[cf].map(q=>N.coxZph(q));console.log('Set ok',tr(()=>N.survfit(cf,'x')).err);
const B=['',null,NaN,undefined];
console.log(B.map(v=>tr(()=>N.survfit(cf,{newdata:{x:[1,v]}}).surv.map(r=>r[3]))));
const sr=N.survreg('Surv(t,s)~x',dd);console.log(B.map(v=>tr(()=>JSON.stringify(N.survregPredict(sr,{newdata:{x:[1,v]}})))));
const lf=N.lmer('y~x+(1|g)',{y:[1,2,3.5,4,6,5,7,9,8],x:[1,2,3,4,5,6,7,8,9],g:['a','a','b','b','c','c','d','d','']});console.log(lf.nObs,B.map(v=>tr(()=>N.lmerPredict(lf,{newdata:{x:[1,v,2],g:['a','b','']},allowNewLevels:true}).fit)));
const cr=N.crr([1,2,3,4,5,6,7,8],[1,2,0,1,2,1,1,0],[[1],[0],[2],[1],[3],[1],[0],[2]]);console.log(B.map(v=>tr(()=>N.predictCrr(cr,[[1],[v]]).slice(0,2))));
