import {L,gen,tr,eq,flat} from './ord-lib.mjs';import {rng} from './rng.mjs';
const T0=Date.now(),cnt={},sh={};const bump=k=>cnt[k]=(cnt[k]??0)+1;
for(let seed=1;Date.now()-T0<52000;seed++){const R=rng(seed);R.x2=0;const n=R.pick([40,80,150]);const d=gen(R,n,R.pick([3,4,5]),'plain');const span=R.pick([1,3]);d.u=d.u.map(v=>v*span);
 const loc=R.pick(['x','x*g','x + I(x^2)','g*x + I(x^2)','poly(x,2)','x + I(x^2) + I(x^3)']);const method=R.pick(['logistic','probit','cloglog','loglog','cauchit']);const w=R.u()<.3?d.u.map(()=>R.int(0,3)):undefined;const oc=R.pick([null,null,0,1000,-30]);const of=d.u.map(()=>(oc??0)+R.nrm()*.5);
 const f='y ~ '+loc+(oc===null?'':' + offset(of)');const [o,s,nm]=R.pick([[60,1,'60'],[2000,1,'2000'],[45000,1,'45000'],[0,1000,'k'],[1.7e9,86400,'sec']]);
 const start=R.u()<.2;
 const run=(lib,o,s)=>{const N=L[lib],D={x:d.u.map(v=>o+s*v),y:d.y,g:d.g,of,...(w?{w}:{})};const opt={method,...(w?{weights:'w'}:{})};let m=tr(()=>N.polr(f,D,opt));if(typeof m==='string')return{err:m};
  if(start){const m2=tr(()=>N.polr(f,D,{...opt,start:[...Object.values(m.coefficients),...Object.values(m.zeta)].map(v=>v*(1+1e-9))}));if(typeof m2==='string')return{err:'start '+m2};m=m2}
  const nd={x:[1,4,9].map(v=>o+s*v*span),g:['a','b','a'],of:of.slice(0,3)};const cn=Object.keys(m.coefficients),deg=loc.includes('^3')?3:loc.includes('^2')?2:1;const pk=cn.flatMap((c,i)=>loc.startsWith('poly')?[i]:deg===3?(/\^3/.test(c)?[i]:[]):deg===2?(/\^2/.test(c)?[i]:[]):/x/.test(c)?[i]:[]);const mu=loc.startsWith('poly')?1:s**deg;
  const V=N.polrVcov(m).values;const out={m,ll:[m.logLik],top:pk.map(i=>m.coefficients[cn[i]]*mu),se:pk.map(i=>Math.sqrt(V[i][i])*mu),pred:tr(()=>flat(N.polrPredict(m,{newdata:nd,type:'probs'}).values)),fit:flat(m.fittedValues),
   emm:tr(()=>{const e=N.emmSummary(N.emmeans(m,'~y+x',{mode:'prob',at:{x:[2,6].map(v=>o+s*v*span)}}));return flat(e.data.prob).concat(flat(e.data.SE))}),lat:tr(()=>{const e=N.emmSummary(N.emmeans(m,'~x',{at:{x:[2,6].map(v=>o+s*v*span)}}));return flat(e.data.emmean).concat(flat(e.data.SE))}),
   conf:tr(()=>{const c=N.polrConfint(m);out0.w=c.warnings;return pk.flatMap(i=>c.values[i].map(v=>v*mu))}),w:[m.warnings.length]};return out};const out0={};
 const a=run('new',0,1),b=run('new',o,s);const K=`${nm}`;
 if(a.err||b.err){bump(`err base:${a.err?.slice(0,50)??'fine'} shifted:${b.err?.slice(0,50)??'fine'}`);if(!a.err!==!b.err&&(sh.e=(sh.e??0)+1)<6)console.log(seed,f,method,nm,oc,a.err,'|',b.err);continue}
 for(const q in a){if(q==='m')continue;const p=a[q],r=b[q];const ok=typeof p==='string'||typeof r==='string'?p===r:p.length===r.length&&p.every((v,i)=>eq(v,r[i],q==='ll'?1e-7:q==='conf'?1e-3:1e-4));bump(q+(ok?' ok':' DIFF '+nm+' '+loc));if(!ok&&(sh[q]=(sh[q]??0)+1)<4)console.log(q,seed,f,method,nm,'n',n,!!w,oc,JSON.stringify(p).slice(0,200),JSON.stringify(r).slice(0,200))}
 // against clm at base
 if(!loc.startsWith('poly')){const N=L.new;const c=tr(()=>N.clm(f,{x:d.u,y:d.y,g:d.g,of,...(w?{w}:{})},{link:{logistic:'logit'}[method]??method,...(w?{weights:'w'}:{})}));if(typeof c!=='string'&&c.convergence.code===0){bump('clm '+(Math.abs(c.logLik-a.m.logLik)<1e-6?'same':'DIFF ll'));const vc=N.clmVcov(c).values,V=N.polrVcov(a.m).values,p=Object.keys(a.m.coefficients).length,k=vc.length-p;let bad=false;for(let i=0;i<p;i++)if(Math.abs(Math.sqrt(vc[k+i][k+i])/Math.sqrt(V[i][i])-1)>1e-5)bad=true;bump('clm se '+(bad?'DIFF':'same'))}}
}
console.log(Object.entries(cnt).sort().map(e=>e.join(': ')).join('\n'));
