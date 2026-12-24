import {L,gen,tr} from './ord-lib.mjs';import {rng} from './rng.mjs';
const T0=Date.now(),cnt={},ex=[];const bump=k=>cnt[k]=(cnt[k]??0)+1;const N=L.new;
for(let seed=1;Date.now()-T0<52000;seed++){const R=rng(seed);R.x2=1;const n=R.pick([40,60,100]);const d=gen(R,n,R.pick([3,4]),'plain');const link=R.pick(['logit','probit','cloglog']);
 const [F,f0,rx,pw]=R.pick([['y ~ x + I(x^2)','y ~ x + offset(oo)',/\^2/,v=>v*v],['y ~ x + g + x:g','y ~ x + g + offset(oo)',/:/,null],['y ~ g + x + I(x^2)','y ~ g + x + offset(oo)',/\^2/,v=>v*v]]);
 for(const o of [0,20,40,60,100,150,200,300,500,1000]){const x=d.u.map(v=>Math.round((o+v)*10)/10);const D={x,y:d.y,g:d.g};
  const go=(fn,conf)=>{const m=tr(()=>fn(F,D));if(typeof m==='string')return 'fiterr';const c=tr(()=>conf(m));if(typeof c==='string')return 'conferr '+c.slice(0,60);const i=c.rows.findIndex(r=>rx.test(r));const v=c.values[i];if(!v)return 'aliased';
   let worst=0;const lr=v.map(b=>{if(!Number.isFinite(b))return 'inf';const r=tr(()=>N.clm(f0,{...D,oo:d.u.map((u,k)=>b*(pw?((x[k]-o)**2):(d.g[k]==='b'?x[k]-o:0)))},{link}));return 2*((m.logLik)-r.logLik)});
   const bad=lr.filter(z=>typeof z==='number'&&Math.abs(z-3.8414588)>.02);return bad.length?['BAD',lr,v,m.convergence?.code??m.convergence,c.warnings]:lr.includes('inf')?'inf':'ok'};
  const lk={logit:'logistic',probit:'probit',cloglog:'cloglog'}[link];
  for(const [nm,r] of [['clm',go((f,D)=>N.clm(f,D,{link}),m=>N.clmConfint(m))],['polr',seed%3?undefined:go((f,D)=>N.polr(f,D,{method:lk}),m=>N.polrConfint(m))]]){if(!r)continue;const t=Array.isArray(r)?'BAD':r;bump(`${nm} ${String(o).padStart(4)} ${t}`);if(t==='BAD'&&ex.length<14)ex.push([nm,seed,o,n,link,F,...r.slice(1).map(z=>JSON.stringify(z))].join(' '))}}
}
console.log(Object.entries(cnt).sort().map(e=>e.join(': ')).join('\n'));console.log(ex.join('\n'));
