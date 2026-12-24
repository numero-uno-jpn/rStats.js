import {rng} from './rng.mjs';
const L={};for(const k of ['new','mid','old'])L[k]=await import(`../lib/${k}.mjs`);
const R=rng(4);const yr=Array.from({length:60},(_,i)=>i%16),y=yr.map(v=>Math.round((2+.8*v-.04*v*v+R.nrm())*100)/100),g=yr.map((v,i)=>i%3?'a':'b');
const W=console.warn;console.warn=(...a)=>console.log('   WARN',...a);
for(const lib of ['new','mid','old']){const N=L[lib];for(const o of [0,2005,45000]){console.log('---',lib,'x = year - 2005 +',o);const d={y,x:yr.map(v=>o+v),g};
 for(const f of ['y ~ x + I(x^2)','y ~ 0 + g + x']){
 try{const m=N.rq(f,d,{tau:.5});const nd={x:[2,8,14].map(v=>v+o),g:['a','a','b']};
 console.log(f,'rho',m.rho,'pred',N.rqPredict(m,nd).map(v=>v.toFixed(5)).join());
 const p=N.rqPredictInterval(m,nd,{interval:'confidence'});console.log('  pi',p.lower.map((v,i)=>v.toFixed(5)+'..'+p.upper[i].toFixed(5)).join('  '));
 for(const se of ['nid','ker'])console.log('  '+se,N.rqSummary(m,{se}).coefficients.at(-1).stdError);
 const a=N.rqAnova(N.rq(f,d,{tau:[.25,.5,.75]}));console.log('  anova taus',a.statistic??a.F,a.pValue);
 const b=N.rqAnova(m,N.rq(f.startsWith('y ~ 0')?'y ~ 0 + g':'y ~ 1',d,{tau:.5}));console.log('  anova models',b.statistic??b.F,b.pValue);
 }catch(e){console.log('  ERR',e.message)}}}}
