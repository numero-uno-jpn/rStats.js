import * as N from '../lib/new.mjs';import * as O from '../lib/old.mjs';import {rng,LL} from './h.mjs';
{const s=28,R=rng(s*13+3),k=R.i(5,14),TE=[],se=[];for(let i=0;i<k;i++){const q=.1+.3*R.u();se.push(q);TE.push(.2+.2*R.n()+q*R.n());R.n()}
const s2=28;}
// re-create e2 seed 28, group b
const R=rng(28*13+3),k=R.i(5,14),TE=[],se=[];for(let i=0;i<k;i++){const q=.1+.3*R.u();se.push(q);TE.push(.2+.2*R.n()+q*R.n())}
const idx=TE.map((_,i)=>i).filter(i=>i%2===1),y=idx.map(i=>TE[i]),v=idx.map(i=>se[i]**2);const ll=t=>LL(y,v.map((a,i)=>v.map((_,j)=>i===j?a+t:0)),y.map(()=>[1]),true).ll;let b=[-1/0];for(let t=0;t<3;t+=.0005){const l=ll(t);if(l>b[0])b=[l,t]}
const a=N.metagen(y,idx.map(i=>se[i]),{methodTau:'REML'}),o=O.metagen(y,idx.map(i=>se[i]),{methodTau:'REML'});console.log(y,v,'grid max',b,'new',a.tau2,ll(a.tau2),'old',o.tau2,ll(o.tau2));
// trimfill side
const t=[.1,.2,.25,.3,.5,.7,.9,1.1],e=[.05,.08,.1,.12,.2,.28,.33,.4];for(const L of [N,O]){const f=L.trimfill(L.metagen(t,e));console.log(f.side,f.k0,JSON.stringify(f.filled??f.TE??Object.keys(f)).slice(0,300))}
// large m missing-pair free fit; robust df
{const R=rng(3),yy=[],vv=[],s=[],x=[];for(let q=0;q<9;q++)for(let j=0;j<R.i(1,3);j++){yy.push(R.n()*.3);vv.push(.02+.05*R.u());s.push('s'+q);x.push(R.i(2000,2012))}
 for(const cs of [false,true])for(const nw of [[2003],[2003,2007],[null,2007],[[2003],[2007]]]){const q=[N,O].map(L=>{try{const f=L.rmaMv(yy,vv,{mods:x,random:'~ 1 | s',data:{s}});const r=L.robustRma(f,s,{clubSandwich:cs});const p=L.predictRmaMv(f,{robust:r,newmods:nw});return JSON.stringify([p.pred,p.se,p['ci.lb']])}catch(e){return e.message.slice(0,80)}});console.log(cs,JSON.stringify(nw),...(q[0]===q[1]?['same',q[0]]:q))}}
