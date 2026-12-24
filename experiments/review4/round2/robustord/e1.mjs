import {L,gen,tr} from './ord-lib.mjs';import {rng} from './rng.mjs';const R=rng(3);R.x2=1;const d=gen(R,80,4);const N=L.new;
const m=N.clm('y ~ x*g',{x:d.u,y:d.y,g:d.g});console.log(JSON.stringify(N.emmSummary(N.emmeans(m,'~g|x',{mode:'prob',at:{x:[2,3]}}))).slice(0,700));
for(const o of [0,45000])for(const lib of ['new','old']){const m=L[lib].clm('y ~ x+I(x^2)',{x:d.u.map(v=>v+o),y:d.y,g:d.g});console.log(lib,o,m.logLik,m.beta,m.warnings,m.convergence.code);if(o){const p=L[lib].polr('y ~ x+I(x^2)',{x:d.u.map(v=>v+o),y:d.y});console.log('polr',p.logLik,p.coefficients,p.warnings)}}
