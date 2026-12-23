import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {R,Z,A,pick,T,near,shuffle,cov} from './lib.mjs';
let bad={};const B=(k,o)=>{(bad[k]??=[]).push(o)};let c={};
const num=r=>r.err?['E',r.err]:[r.value??r.statistic,r.pValue,r.power,r.ncases,r.ncontrols].filter(v=>v!==undefined);
const cmp=(k,a,b,info,tol=1e-9)=>{c[k]=(c[k]??0)+1;const x=num(a),y=num(b);if((x[0]==='E')!==(y[0]==='E')||x[0]!=='E'&&x.some((v,i)=>!near(v,y[i],tol)&&Math.abs(v-y[i])>1e-12))B(k,[x,y,info])};
let t0=Date.now();
while(Date.now()-t0<30000){const n=20+Math.floor(R()*40),lv=pick([0,3,8]);const g=A(n,i=>i%3?'a':'b');const q=v=>lv?Math.round(v*lv/3):v;const base=A(n,()=>Z());const s=pick([1,2.5]);
 const x=A(n,i=>q((g[i]=='b'?.8:0)+base[i]*(g[i]=='b'?s:1))),y=A(n,i=>q((g[i]=='b'?.4:0)+base[i]*.5+Z()));const neg=R()<.3;const y1=neg?y.map(v=>-v):y;
 const miss=v=>v.map(u=>R()<.1?pick([NaN,null,'']):u);const X=miss(x),Y=miss(y1);const gm=g.map(v=>R()<.05?null:v);
 const isM=v=>v===null||v===''||Number.isNaN(v);
 const d={g:gm,x:X,y:Y};const keep=A(n,i=>i).filter(i=>!isM(gm[i])&&!isM(X[i])&&!isM(Y[i]));const dk={g:keep.map(i=>gm[i]),x:keep.map(i=>X[i]),y:keep.map(i=>Y[i])};
 const mk=(L,d,opt={})=>T(()=>[L.roc('g ~ x',d,opt),L.roc('g ~ y',d,opt)]);
 const a=mk(N,d),b=mk(N,dk);if(a.err||b.err){B('roc err',[a.err,b.err]);continue}
 // direction may differ between subsets => skip
 if(a[0].direction!==b[0].direction||a[1].direction!==b[1].direction)continue;
 const v2=T(()=>[N.roc(d.g,d.x),N.roc(d.g,d.y)]);
 for(const m of ['delong','obuchowski']){cmp('cov '+m,T(()=>N.covRoc(...a,{method:m})),T(()=>N.covRoc(...b,{method:m})),d);
  if(!v2.err)cmp('covvec '+m,T(()=>N.covRoc(...v2,{method:m})),T(()=>N.covRoc(...b,{method:m})),d);
  cmp('pow '+m,T(()=>N.powerRocTest(...a,{method:m,power:.8,...(R()<.5?{kappa:2}:{})})),T(()=>N.powerRocTest(...b,{method:m,power:.8})).err?{err:1}:T(()=>N.powerRocTest(...a,{method:m,power:.8})),d,Infinity)}
 cmp('test',T(()=>N.rocTest(...a,{method:'delong'})),T(()=>N.rocTest(...b,{method:'delong'})),d);
 // order & monotone & neg & units
 const p=shuffle(A(keep.length,i=>i));const ds={g:p.map(i=>dk.g[i]),x:p.map(i=>dk.x[i]*pick.length*0+dk.x[i]),y:p.map(i=>-dk.y[i]*1e6)};const fl=b[1].direction==="<"?">":"<";const e=T(()=>[N.roc("g ~ x",ds,{direction:b[0].direction}),N.roc("g ~ y",ds,{direction:fl})]);
 for(const m of ['delong','obuchowski'])cmp('ord '+m,T(()=>N.covRoc(...e,{method:m})),T(()=>N.covRoc(...b,{method:m})),dk,1e-7);
 // venkatraman statistic invariance
 const ve=o=>T(()=>N.rocTest(...o,{method:'venkatraman',bootN:20}));cmp('venk E',(r=>r.err?r:{statistic:r.statistic})(ve(b)),(r=>r.err?r:{statistic:r.statistic})(ve(mk(N,{g:ds.g,x:ds.x,y:ds.y.map(v=>-v)}))),dk);
 cmp('venk miss',(r=>r.err?r:{statistic:r.statistic})(ve(a)),(r=>r.err?r:{statistic:r.statistic})(ve(b)),d);
 // sp/se tests
 for(const m of ['specificity','sensitivity']){}
 // no ties: same as old
 if(!lv){const o=mk(O,dk);N.setSeed(3);O.setSeed(3);cmp('venk old',T(()=>N.rocTest(...b,{method:'venkatraman',bootN:50})),T(()=>O.rocTest(...o,{method:'venkatraman',bootN:50})),dk);
  N.setSeed(3);O.setSeed(3);cmp('venk old unp',T(()=>N.rocTest(...b,{method:'venkatraman',bootN:50,paired:false})),T(()=>O.rocTest(...o,{method:'venkatraman',bootN:50,paired:false})),dk)}
 // kappa: controls repeated
}
console.log(c);for(const k in bad)console.log(k,bad[k].length,JSON.stringify(bad[k].slice(0,2)).slice(0,900));
