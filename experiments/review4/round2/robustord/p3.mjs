import {L,gen,tr} from './ord-lib.mjs';import {rng} from './rng.mjs';
const T0=Date.now(),cnt={},ex=[];const bump=k=>cnt[k]=(cnt[k]??0)+1;const N=L.new;
for(let seed=1;Date.now()-T0<54000;seed++){const R=rng(seed);const n=R.pick([60,100]);R.x2=0;const d=gen(R,n,4,'plain');const span=R.pick([10,30]);const yr=d.u.map(v=>Math.round(v*span/10));
 for(const link of ['logit','probit','cloglog','loglog'])for(const o of [60,1990]){const x=yr.map(v=>v+o);const D={x,y:d.y,g:d.g};
  for(const [lib,start] of [['new'],['old']]){const m=tr(()=>L[lib].clm('y ~ x + I(x^2)',D,{link}));if(typeof m==='string'){bump(`${lib} ${link} ${o} ${span} fit`);continue}
   const c=tr(()=>L[lib].clmConfint(m,{parm:'I(x^2)'}));if(typeof c==='string'){bump(`${lib} ${link} ${o} ${span} ${c.slice(0,40)}`);continue}
   const m0=N.clm('y ~ x + I(x^2)',{...D,x:yr},{link});const v=c.values[0];if(lib==='new'&&Math.abs(m.logLik-m0.logLik)>1e-6)bump('LL');
   const c0=N.clmConfint(m0,{parm:'I(x^2)'}).values[0];const bad=v.some((b,i)=>!(Math.abs(b-c0[i])<1e-3*(c0[1]-c0[0])));bump(`${lib} ${link} ${o} ${span} ${bad?'BAD':'ok'} code${m.convergence.code}`);if(bad&&lib==='new'&&ex.length<8)ex.push(['seed',seed,link,o,span,'est',m.beta['I(x^2)'],'got',v,'origin 0',c0,c.warnings])}}
}
console.log(Object.entries(cnt).sort().map(e=>e.join(': ')).join('\n'));ex.forEach(e=>console.log(JSON.stringify(e)));
