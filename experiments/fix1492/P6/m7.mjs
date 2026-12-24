import {N,O,rng,tr} from './h5.mjs';
const t=[1991,1993,1994,1997,2000,2002,2005,2008,2011,2014,2017,2019];const r=rng(8);const y=t.map(z=>+(.2+.02*(z-2005)+.15*r.n()).toFixed(3)),v=t.map(()=>+(.01+.02*r.u()).toFixed(4)),id=t.map((_,i)=>i),cl=t.map((_,i)=>i>>1);
const P=(c,d)=>t.map(z=>Array.from({length:d},(_,j)=>(z-c)**(j+1)));
const cmp=(a,b)=>Math.max(...a.map((z,i)=>Math.abs(z/b[i]-1)));
for(const d of [1,2,3]){for(const [nm,f] of Object.entries({
 rma:(l,c)=>{const g=l.rma(y,v,{mods:P(c,d)});const p=l.predictRma(g,{newmods:P(c,d)});return{pred:p.pred,se:p.se,QM:[g.QM],tau2:[g.tau2],ll:[g.zval.at(-1)]}},
 knha:(l,c)=>{const g=l.rma(y,v,{mods:P(c,d),test:'knha'});const p=l.predictRma(g);return{pred:p.pred,se:p.se,QM:[g.QM],tau2:[g.tau2]}},
 weights:(l,c)=>{const g=l.rma(y,v,{mods:P(c,d),weights:v.map((_,i)=>1+i%3)});const p=l.predictRma(g);return{pred:p.pred,se:p.se,QM:[g.QM]}},
 mv:(l,c)=>{const g=l.rmaMv(y,v,{mods:P(c,d),random:'~1|id',data:{id}});const p=l.predictRmaMv(g);return{pred:p.pred,se:p.se,QM:[g.QM],ll:[g['fit.stats'].REML.ll+0],z:[g.zval.at(-1)]}},
 rob:(l,c)=>{const g=l.rmaMv(y,v,{mods:P(c,d),random:'~1|id',data:{id}});const R=l.robustRma(g,cl);const p=l.predictRmaMv(g,{robust:R});return{pred:p.pred,se:p.se,QM:[R.QM],z:[R.zval.at(-1)]}},
 cr2:(l,c)=>{const g=l.rmaMv(y,v,{mods:P(c,d),random:'~1|id',data:{id}});const R=l.robustRma(g,cl,{clubSandwich:true});const p=l.predictRmaMv(g,{robust:R});return{pred:p.pred,se:p.se,ub:p['ci.ub'],QM:[R.QM]}},
 rmarob:(l,c)=>{const g=l.rma(y,v,{mods:P(c,d)});const R=l.robustRma(g,cl);return{QM:[R.QM],z:[R.zval.at(-1)]}},
}))for(const [ln,l] of [['new',N],['old',O]]){const a=tr(()=>f(l,2005)),b=tr(()=>f(l,0));console.log(d,nm,ln,typeof a==='string'?a:typeof b==='string'?b:Object.keys(a).map(k=>k+' '+cmp(a[k],b[k]).toExponential(1)).join('  '))}}
