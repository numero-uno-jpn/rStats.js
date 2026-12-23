import {L,gen,tr,eq,flat} from './ord-lib.mjs';import {rng} from './rng.mjs';
const T0=Date.now(),cnt={},sh={};const bump=k=>cnt[k]=(cnt[k]??0)+1;const LIBS=(process.env.LIBS??'new').split(',');
for(let seed=+(process.argv[2]??1);Date.now()-T0<52000;seed++){const R=rng(seed);R.x2=0;const n=R.pick([64,96]);const d=gen(R,n,R.pick([3,4]),'plain');const span=R.pick([1,3]);d.u=d.u.map(v=>v*span);const sd=R.pick([0,.7,1.5]);
 // random intercept effect through shifting classes
 const re={};d.s.forEach(v=>re[v]??=R.nrm()*sd);const K=new Set(d.y).size;d.y=d.y.map((v,i)=>String(Math.min(K,Math.max(1,Math.round(+v+re[d.s[i]])))));
 const loc=R.pick(['x + I(x^2)','x*g','0 + g + x','x','g + x + I(x^2)','x + offset(of)']);const link=R.pick(['logit','probit']);const thr=R.pick(['flexible','flexible','equidistant','symmetric']);const oc=R.pick([0,1000]);const of=d.u.map(()=>oc+R.nrm()*.5);
 const f=`y ~ ${loc} + (1|s)`;const [o,s,nm]=R.pick([[60,1,'60'],[1990,1,'1990'],[20000,1,'20000'],[0,1000,'k']]);
 const run=(lib,o,s)=>{const N=L[lib],D={x:d.u.map(v=>o+s*v),y:d.y,g:d.g,s:d.s,of};const m=tr(()=>N.clmm(f,D,{link,threshold:thr}));if(typeof m==='string')return{err:m};const cn=Object.keys(m.beta);const deg=loc.includes('^2')?2:1;const pk=cn.flatMap((c,i)=>deg===2?(/\^2/.test(c)?[i]:[]):/x/.test(c)?[i]:[]);const V=N.clmmVcov(m).values,k=m.coefNames.length-cn.length;const mu=s**deg;
  if(cn.some(c=>Number.isNaN(m.beta[c])))return{err:'aliased'};
  return{m,ll:[m.logLik],sd:m.stDev,code:[m.convergence.code],top:pk.map(i=>m.beta[cn[i]]*mu),se:pk.map(i=>Math.sqrt(V[k+i][k+i])*mu),
   fit:m.fittedValues,ran:flat(m.ranef.map(r=>flat(r.values??r.modes??[]))),pred:tr(()=>flat(N.clmmPredict(m,{newdata:{x:[1,5].map(v=>o+s*v*span),g:['a','b'],y:['1','2'],s:['s1','s2'],of:[oc,oc]}}).values)),
   emm:tr(()=>{const e=N.emmSummary(N.emmeans(m,/g/.test(loc)?'~g+x':'~x',{at:{x:[2,6].map(v=>o+s*v*span)}}));return flat(e.data.emmean).concat(flat(e.data.SE))})}};
 const a=run('new',0,1);if(a.err){bump('base err '+a.err.slice(0,60));continue}
 for(const lib of LIBS){const b=run(lib,o,s);if(b.err){bump(`${lib} err ${nm} ${b.err.slice(0,60)}`);continue}
 for(const q in a){if(q==='m')continue;const p=a[q],r=b[q];const ok=typeof p==='string'||typeof r==='string'?p===r:p.length===r.length&&p.every((v,i)=>q==='sd'?Math.abs(v-r[i])<1e-4:eq(v,r[i],q==='ll'?1e-7:3e-4));bump(lib+' '+q+(ok?' ok':` DIFF ${nm} ${loc} sd${a.m.stDev[0]<1e-3?0:1}`));if(!ok&&(sh[lib+q]=(sh[lib+q]??0)+1)<5)console.log(lib,q,seed,f,link,thr,nm,'n',n,'span',span,'codes',a.code,b.code,JSON.stringify(p).slice(0,170),JSON.stringify(r).slice(0,170))}}
}
console.log(Object.entries(cnt).sort().map(e=>e.join(': ')).join('\n'));
