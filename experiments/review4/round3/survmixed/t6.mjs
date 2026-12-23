import {N,M,O,rng,tr} from './lib.mjs';
const S=+process.argv[2]||1,st={},inc=k=>st[k]=(st[k]||0)+1;const t0=Date.now();let sh=0;
const rel=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])/(1e-9+Math.max(Math.abs(v),Math.abs(b[i])))));
for(let it=0;Date.now()-t0<40000;it++){const u=rng(S*1e6+it);const G=5+u.i(5),n=30+u.i(20);const g=Array.from({length:n},(_,i)=>i<G?i:u.i(G)),f=g.map(()=>u.pick(['a','b','c']));const x=g.map(()=>Math.round(u.n()*1024)/1024),x2=g.map(()=>u.n());
 const b0=g.map(()=>u.n()*2),b1=g.map(()=>u.n()*u.pick([0,1]));const y=g.map((q,i)=>b0[q]+x[i]*(1+b1[q])+u.n());const w=g.map(()=>.5+u());
 const fo=u.pick(['y~f+x+(1|g)','y~x*f+x2+(1|g)','y~x+f+(x|g)','y~x+f+(1|g)+(1|f)']);const c=/\*/.test(fo)?u.pick([1e4,45000,1e5]):u.pick([1e4,45000,1e6]);const reml=u()<.6;const o={REML:reml,...(u()<.3?{weights:w}:{})};
 const base={y,x,x2,f,g:g.map(String)};
 const run=(D,off)=>tr(()=>{const d={...base,x:x.map(v=>v+off)};const r=D.lmer(fo,d,o);const nd={x:[off,off+1,off-2],x2:[0,1,2],f:['a','b','c'],g:['0','1','2']};
  const out={};const add=(k,fn)=>{const T=performance.now();if(process.env.V)console.log('..',it,fo,off,D===N?'N':'O',k);out[k]=tr(fn);const dt=performance.now()-T;if(dt>3000)console.log('SLOW',it,fo,off,D===N?'new':'old',k,dt)};
  add('sesl',()=>{const j=r.fixefNames.indexOf('x');return[r.coefTable.stdError[j],r.fixef[j]]});
  add('L',()=>[r.logLik]);add('df',()=>{const j=r.fixefNames.indexOf('x');return[D.lmerSummary(r).df[j]]});
  if(reml)add('KR',()=>{const j=r.fixefNames.indexOf('x');const s=D.lmerSummary(r,{ddf:'Kenward-Roger'});return[s.df[j],s.stdError[j]]});
  add('anova',()=>{const a=D.lmerAnova(r);return[a.F.at(-1),a.denDF.at(-1)]});
  add('pred',()=>{const p=D.lmerPredict(r,{newdata:nd});return p.fit??p});
  add('em',()=>{const e=D.emmSummary(D.emmeans(r,'f',{lmerDf:'satterthwaite'}));return e.data?[...e.data.emmean,...e.data.SE,...e.data.df]:e.rows?e.rows.flatMap(q=>[q.estimate??q.emmean,q.SE??q.se,q.df]):[...(e.estimate??e.emmean),...(e.SE??e.se??e.stdError),...e.df]});
  add('ci',()=>(it%10||fo.includes('(x|'))?[0]:[...D.confintLmer(r,{parm:['x','.sigma','.sig01']}).lower]);
  return out});
 const a=run(N,0),b=run(N,c),ob=run(O,c),oa=run(O,0);inc('all');if(a.err||b.err){inc('err '+(a.err??b.err).slice(0,60));continue}
 for(const k in a){if(a[k].err||b[k].err){inc(k+' err '+(a[k].err??b[k].err).slice(0,50));if(sh++<6)console.log(it,fo,c,k,a[k].err,b[k].err,ob[k]?.err);continue}
  const e=rel(a[k],b[k]);const eo=ob.err||ob[k].err?NaN:rel(a[k],ob[k]);const e0=oa.err||oa[k].err?NaN:rel(a[k],oa[k]);if(e0>1e-5){inc(k+' old0 differs');if(sh++<12)console.log('OLD0',it,fo,k,a[k],oa[k])}
  if(e>1e-5&&k!=='L'||e>1e-6&&k==='L'){inc(k+' INV '+c);if(sh++<16)console.log(it,fo,reml,!!o.weights,c,k,e,'old',eo,a[k],b[k])}else if(eo>1e-5)inc(k+' repaired')}
}console.log(st)
