import {L,gen,tr} from './ord-lib.mjs';import {rng} from './rng.mjs';
const R=rng(5);R.x2=0;const d=gen(R,100,4,'plain');const yr=d.u.map(v=>Math.round(3*v));const days=d.u.map(v=>Math.round(v*3));
console.log('A clmConfint years');
for(const lib of ['new','mid','old'])for(const o of [0,1990]){const N=L[lib];const m=N.clm('y ~ x + I(x^2)',{x:yr.map(v=>v+o),y:d.y},{link:'cloglog'});console.log(lib,o,m.logLik.toFixed(8),m.beta['I(x^2)'],JSON.stringify(N.clmConfint(m,{parm:'I(x^2)'}).values),JSON.stringify(N.clmConfint(m,{parm:'I(x^2)',method:'wald'}).values),m.convergence.code)}
{const N=L.new,m=N.clm('y ~ x + I(x^2)',{x:yr,y:d.y},{link:'cloglog'});for(const o of [0,1990]){const mm=N.clm('y ~ x + I(x^2)',{x:yr.map(v=>v+o),y:d.y},{link:'cloglog'});const c=N.clmConfint(mm,{parm:'I(x^2)'}).values[0];console.log('  LR statistic at the limits of origin',o,c.map(b=>2*(m.logLik-N.clm('y ~ x + offset(oo)',{x:yr,y:d.y,oo:yr.map(v=>b*v*v)},{link:'cloglog'}).logLik)))}}
console.log('B emmeans polr dates');
for(const lib of ['new','mid','old'])for(const o of [0,20000,45000]){const N=L[lib];for(const fn of ['polr','clm']){const m=tr(()=>N[fn]('y ~ x + I(x^2)',{x:days.map(v=>v+o),y:d.y}));if(typeof m==='string'){console.log(lib,fn,o,m);continue}const e=tr(()=>N.emmSummary(N.emmeans(m,'~x',{at:{x:[5,25].map(v=>v+o)}})));console.log(lib,fn,o,e.data?JSON.stringify([e.data.emmean,e.data.SE]):e,e.warnings,Object.values(m.beta??m.coefficients),'w',m.warnings)}}
console.log('C clmm warn');{const m=L.new.clmm('y ~ x + I(x^2) + (1|s)',{x:days.map(v=>v+45000),y:d.y,s:d.s});console.log(m.beta,m.warnings);
 console.log(tr(()=>L.new.clmmPredict(m,{newdata:{x:[45001],y:['1'],s:['s1']}})))}
console.log('D scale confint, x 60..90');const R2=rng(2);R2.x2=0;const q=gen(R2,100,4,'scale');const v=q.u.map(a=>Math.round(3*a));
for(const lib of ['new','mid','old'])for(const o of [0,60,100])for(const [f,sc] of [['y ~ g','~x*g'],['y ~ x + I(x^2)','~x']]){const N=L[lib];const m=N.clm(f,{x:v.map(a=>a+o),y:q.y,g:q.g},{scale:sc});const c=tr(()=>N.clmConfint(m));console.log(lib,o,f,sc,'code',m.convergence.code,typeof c==='string'?c:JSON.stringify(Object.fromEntries(c.rows.map((r,i)=>[r,c.values[i].map(z=>+z.toFixed(6))]))))}
console.log('E clm emmeans SE, scale, 2000');
