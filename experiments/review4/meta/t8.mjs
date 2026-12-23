import {N,O,rng,tr,inv,rel} from './h.mjs';
const y=[.1,.5,.9,.2,.7,1.1,.4,.8],v=[.02,.05,.03,.04,.02,.06,.03,.05],x=[1,3,5,2,4,6,2,7],z=[3,1,4,1,5,9,2,6];
console.log('--- own intercept column last, newmods in the user\'s order');
const M=x.map(q=>[q,1]);
for(const [n,l] of [['new',N],['old',O]]){const f=l.rma(y,v,{mods:M,intercept:false});console.log(n,f.beta.rowNames,f.beta.rows.flat(),'pred [[4,1]]',tr(()=>l.predictRma(f,{newmods:[[4,1]]}).pred),'fitted-row pred',tr(()=>l.predictRma(f).pred.slice(4,5)));}
const f0=N.rma(y,v,{mods:x});console.log('truth at 4',N.predictRma(f0,{newmods:[4]}).pred, f0.warnings);
for(const [n,l] of [['new',N],['old',O]]){const f=tr(()=>l.rmaMv(y,v,{mods:M,intercept:false,random:'~1|id',data:{id:y.map((_,i)=>i)}}));console.log(n,'mv',f.beta,f.names,tr(()=>l.predictRmaMv(f,{newmods:[[4,1]]}).pred),JSON.stringify(tr(()=>l.predictRmaMv(f,{newmods:[[4,1]]}))).slice(0,200))}
const M2=x.map((q,i)=>[q,1,z[i]]);for(const [n,l] of [['new',N],['old',O]]){const f=l.rma(y,v,{mods:M2,intercept:false});console.log(n,'3 cols',f.beta.rowNames,'pred [[4,1,5]]',tr(()=>l.predictRma(f,{newmods:[[4,1,5]]}).pred),'QM',f.QM,f.warnings)}
console.log('truth',N.predictRma(N.rma(y,v,{mods:x.map((q,i)=>[q,z[i]])}),{newmods:[[4,5]]}).pred);
console.log('--- predict se invariance');
for(const test of ['z','knha','t'])for(const w of [undefined,[1,2,3,1,2,3,1,2]])for(const quad of [0,1]){const mk=o=>x.map((q,i)=>quad?[q+o,z[i]*1e3]:[q+o]);const base=N.predictRma(N.rma(y,v,{mods:mk(0),test,...(w?{weights:w}:{})}),{newmods:quad?[[4,5000],[9,0]]:[[4],[9]]});
 for(const o of [100,2000,3000,4500,45000,1e6,1e8]){const p=N.predictRma(N.rma(y,v,{mods:mk(o),test,...(w?{weights:w}:{})}),{newmods:quad?[[4+o,5000],[9+o,0]]:[[4+o],[9+o]]});const e=Math.max(...['pred','se','pi.lb'].flatMap(k=>base[k].map((b,i)=>rel(b,p[k][i]))));if(e>1e-6)console.log(test,!!w,quad,o,e,p.se,base.se)}}
console.log('--- polynomials of a year');
{const yr=[2001,2003,2005,2002,2004,2006,2002,2007];const c=yr.map(q=>q-2004);const a=N.rma(y,v,{mods:yr.map(q=>[q,q*q])}),b=N.rma(y,v,{mods:c.map(q=>[q,q*q])});console.log(a.tau2,b.tau2,a.QE,b.QE,a.QM,b.QM,a.beta.rows[2],b.beta.rows[2],N.predictRma(a,{newmods:[[2005,2005**2]]}),N.predictRma(b,{newmods:[[1,1]]}));
 const pop=x.map(q=>q*1e6+12345);const e=N.rma(y,v,{mods:pop.map((q,i)=>[q,z[i]])}),g=N.rma(y,v,{mods:pop.map((q,i)=>[q/1e6,z[i]])});console.log(e.tau2,g.tau2,e.QM,g.QM,e.pval,g.pval);
 for(const L of [N,O]){const r=tr(()=>L.regtest(y,v,{mods:0}));void r}}
console.log('--- user weights 0 making the design singular');
for(const u of [1,1000,1e6]){const xx=[2,2,2,2,2,2,3,4].map(q=>q*u);const w=[1,1,1.3,1,.7,1,0,0];for(const l of [N,O]){const f=tr(()=>l.rma(y,v,{mods:xx,weights:w}));console.log(u,typeof f==='string'?f:[f.beta.rows.flat(),f.se])}}
