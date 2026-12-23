import {G,L,tr} from './getd.mjs';
for(const [seed,f0] of [[1099,'y ~ g*x + offset(oo)'],[1116,'y ~ x + g + offset(oo)']]){const q=G(seed);console.log(seed,q.f,JSON.stringify(q.opt),q.o);
 const D=q.D(0,1);const N=L.new;const hasOf=q.f.includes('offset');
 const m=N.clm(q.f,D,q.opt);const nm=Object.keys(m.beta).find(k=>/\^2/.test(k));const mid=m.beta[nm];
 const LR=b=>{const r=tr(()=>N.clm(f0,{...D,oo:D.x.map((v,i)=>b*v*v+(hasOf?q.of[i]:0))},q.opt));return typeof r==='string'?r:[2*(m.logLik-r.logLik),r.convergence.code]};
 for(const lib of ['new','mid','old'])for(const o of [0,100]){const c=tr(()=>L[lib].clmConfint(L[lib].clm(q.f,q.D(o,1),q.opt),{parm:nm}));console.log(lib,o,typeof c==='string'?c:[JSON.stringify(c.values),...c.values[0].map(LR),c.warnings])}
 for(const t of [-.07,-.06,-.05,-.02,0,.01,.015,.0185,.02,.03,.04,.0464,.06])console.log(t,LR(t));console.log('chisq',N.qchisq(.95,1));console.log(JSON.stringify({x:D.x,y:D.y.join(''),g:D.g.join(''),of:hasOf?q.of:0,w:q.w}).slice(0,2500))}
