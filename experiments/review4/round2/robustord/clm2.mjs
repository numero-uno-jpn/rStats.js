import {L,gen,tr,eq,flat} from './ord-lib.mjs';import {rng} from './rng.mjs';
let cnt={},shown={};const bump=(k,v=1)=>cnt[k]=(cnt[k]??0)+v;const T0=Date.now();const MODE=process.argv[2]??'all';const SEED0=+(process.argv[3]??1);const ONE=process.argv[4];
const LIBS=(process.env.LIBS??'new').split(',');
for(let seed=SEED0;Date.now()-T0<(ONE?1:50000)||seed===SEED0;seed++){const R=rng(seed);R.x2=R.pick([0,1]);const n=R.pick([40,80,80,150]),J=R.pick([3,4,5]);const kind=R.pick(['plain','scale','nominal','scale','both']);const d=gen(R,n,J,kind==='both'?'scale':kind);const um=R.pick([1,3]);d.u=d.u.map(v=>v*um);
 const loc=R.pick(['x','x*g','x + I(x^2)','x + I(x^2) + g','g*x + I(x^2)','g']);const sc=kind==='scale'||kind==='both'?R.pick(['~x','~x*g','~g','~x + I(x^2)']):undefined;const nom=kind==='nominal'||kind==='both'?R.pick(['~g','~x','~x*g']):undefined;
 const thr=R.pick(['flexible','flexible','equidistant','symmetric']);const link=R.pick(['logit','logit','probit','cloglog','loglog']);
 const w=R.u()<.3?d.u.map(()=>R.int(1,3)):undefined;const off=!sc&&R.u()<.35;const oC=off?R.pick([0,0,1000,-30]):0;const of=d.u.map(()=>R.nrm()*.5+oC);
 if(thr.startsWith('sym')&&oC)continue;
 const f='y ~ '+loc+(off?' + offset(of)':'');const [o,s,nm]=R.pick([[2000,1,'2000'],[20000,1,'20000'],[45000,1,'45000'],[0,1000,'k'],[100,1,'100']]);
 const X=(o,s)=>v=>o+s*v;const opt={link,threshold:thr,...(sc?{scale:sc}:{}),...(nom?{nominal:nom}:{}),...(w?{weights:'w'}:{})};
 const run=(lib,o,s)=>{const N=L[lib],xf=X(o,s);const D={x:d.u.map(xf),y:d.y,g:d.g,of,...(w?{w}:{})};const m=tr(()=>N.clm(f,D,opt));if(typeof m==='string')return{err:m};
  const nd={x:[0,3,5,9].map(v=>xf(v*um)),g:['a','b','a','b'],of:[oC,oC,oC+.3,oC]};const q=loc.includes('^2');const top=(nms,vals)=>{const r=[];nms.forEach((nm,i)=>{const nn=nm;const keep=q?/\^2/.test(nn)||nn==='gb'&&!/g\*|\*g/.test(loc):/x/.test(nn)||nn==='gb'&&loc!=='x*g';if(keep){const c=/\^2/.test(nn)?s*s:/x/.test(nn)?s:1;r.push(...[vals[i]].flat().map(v=>v*c))}});return r};
  const mj=N.emmeans;const out={m,code:[m.convergence.code],ll:[m.logLik]};
  const pr=t=>tr(()=>{const p=N.clmPredict(m,{newdata:nd,type:t,seFit:true,interval:true});return flat([p.fit,p.seFit,p.cprob1,p.seCprob1,p.eta1,p.seEta1,p.lwr,p.upr].filter(v=>v))});
  out.prob=pr('prob');out.lp=pr('linear.predictor');out.cum=pr('cum.prob');out.train=tr(()=>flat(N.clmPredict(m,{seFit:true}).seFit));
  const b=Object.values(m.beta),nb=Object.keys(m.beta);
  if(!sc||sc==='~g'){out.top=top(nb,b);}
  if(sc){const zq=sc.includes('^2');out.zeta=Object.entries(m.zeta).flatMap(([k,v])=>zq?(/\^2/.test(k)?[v*s*s]:[]):sc==='~x*g'?(/x/.test(k)?[v*s]:[]):[v*(/x/.test(k)?s:1)])}
  const at={at:{x:[2,6].map(v=>xf(v*um))}};for(const md of [seed%2?'prob':'linear.predictor','mean.class',...(sc?['scale']:[]),...(sc||nom||off?[]:['latent'])])out['emm-'+md]=tr(()=>{const e=N.emmSummary(N.emmeans(m,md==='scale'?(sc==='~g'?'~g':'~x'):md==='prob'?(loc==='x'||loc==='x + I(x^2)')&&(!sc||!sc.includes('g'))&&(!nom||!nom.includes('g'))?'~y+x':'~g+y+x':md==='linear.predictor'||md==='cum.prob'?'~g+cut+x':'~g+x',{mode:md,...(md==='scale'&&sc==='~g'?{}:at)}));return Object.entries(e.data).filter(([k])=>k!=='x'&&k!=='df').flatMap(([k,v])=>flat(v)).filter(v=>typeof v==='number'&&!Number.isNaN(v)).concat(JSON.stringify(e).length>5?[]:['none'])});
  if(MODE==='prof'||MODE==='all'&&n<=80){out.conf=tr(()=>{const c=N.clmConfint(m,{});out.confw=[c.warnings.length];
     const sel=c.rows.flatMap((r,i)=>i<nb.length?((!sc||sc==='~g')&&top([r],[c.values[i]]).length?[i]:[]):(sc.includes('^2')?/\^2/.test(r):sc==='~x*g'?/x/.test(r):true)?[i]:[]);
     return sel.flatMap(i=>c.values[i].map(v=>v*(/\^2/.test(c.rows[i])?s*s:/x/.test(c.rows[i])?s:1)))})}
  if(MODE==='tests'||MODE==='all'&&n<=80&&seed%3===0){if(!nom)out.nomt=tr(()=>flat(N.clmNominalTest(m).values));if(!sc)out.sct=tr(()=>flat(N.clmScaleTest(m).values));
   out.conv=tr(()=>{const c=N.clmConvergence(m);return [c.convergence.code]})}
  if(loc!=='g')out.an=tr(()=>flat(N.clmAnova(m,N.clm('y ~ 1'+(off?' + offset(of)':''),D,opt)).values));
  return out};
 const a=run('new',0,1);
 if(a.err){bump('base err '+a.err.slice(0,70));if(!(shown.be>3)){shown.be=(shown.be??0)+1;console.log('BASEERR',seed,f,JSON.stringify(opt),a.err)}continue}
 if(Object.values(a.m.beta).concat(Object.values(a.m.zeta??{})).some(Number.isNaN))continue;bump('base code '+a.m.convergence.code);
 for(const lib of LIBS){const b=run(lib,o,s);if(b.err){bump(`${lib} ${nm} ERR ${b.err.slice(0,80)}`);if((shown.e=(shown.e??0)+1)<6)console.log('ERR',seed,lib,nm,f,JSON.stringify(opt),b.err,'base code',a.m.convergence.code);continue}
  if(Object.values(b.m.beta).concat(Object.values(b.m.zeta??{})).some(Number.isNaN)){bump(lib+' '+nm+' aliased'+(b.m.warnings.length?'':' SILENT'));continue}
  for(const q in a){if(q==='m')continue;const p=a[q],r=b[q];if(p===undefined&&r===undefined)continue;let ok;const tol=q==='conf'?1e-3:q==='code'?0:q==='ll'?1e-9:q==='conv'?0:1e-4;
   if(typeof p==='string'||typeof r==='string'||!r)ok=typeof p===typeof r;else ok=p.length===r.length&&p.every((v,i)=>q==='ll'?Math.abs(v-r[i])<1e-6*Math.max(1,Math.abs(v)):eq(v,r[i],tol));
   const bc=a.m.convergence.code;bump(`${lib} ${q} ${ok?'ok':'DIFF basecode'+bc}`);
   if(ONE)console.log(q,ok,JSON.stringify(p)?.slice(0,900),'\n   ',JSON.stringify(r)?.slice(0,900));
   if(!ok&&bc===0){const kk=lib+q;shown[kk]=(shown[kk]??0)+1;if(shown[kk]<=4&&!ONE){const bad=typeof p==='string'||typeof r==='string'?-1:!r?-1:p.findIndex((v,i)=>!eq(v,r[i],tol));console.log('DIFF',seed,lib,q,nm,'n'+n,f,JSON.stringify(opt),'off',oC,bad>=0?`[${bad}] ${p[bad]} vs ${r[bad]}`:`${String(p).slice(0,80)} // ${String(r).slice(0,80)}`,'codes',bc,b.m.convergence.code)}}}
  if(ONE)console.log(JSON.stringify(D0(d,of,w)),b.m.warnings);}
}
function D0(d,of,w){return{u:d.u.map(v=>+v.toFixed(3)),y:d.y.join(''),g:d.g.join('')}}
console.log(Object.entries(cnt).sort().map(e=>e.join(': ')).join('\n'));
