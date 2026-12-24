import {N,O,rng,tr,inv,rel} from './h.mjs';
const yr=[1991,1994,1996,1999,2001,2003,2006,2008,2011,2013,2016,2019],y=[.12,.31,.05,.22,.4,.18,.35,.51,.27,.44,.62,.39],v=[.02,.03,.015,.04,.02,.03,.025,.01,.03,.02,.015,.03];
for(const deg of [2,3]){const mk=o=>yr.map(t=>Array.from({length:deg},(_,d)=>(t-o)**(d+1)));
for(const l of [N,O]){const a=tr(()=>l.rma(y,v,{mods:mk(0)}));console.log(deg,l===N?'new':'old',typeof a==='string'?a:[a.beta.rows.length,a.warnings,a.tau2]);if(typeof a!=='string'){const p=l.predictRma(a);console.log(' raw years  pred',p.pred.map(z=>+z.toFixed(5)).join(' '),'\n  se',p.se.map(z=>+z.toFixed(5)).join(' '))}}
const b=N.predictRma(N.rma(y,v,{mods:mk(2005)}));console.log(' centred  pred',b.pred.map(z=>+z.toFixed(5)).join(' '),'\n  se',b.se.map(z=>+z.toFixed(5)).join(' '));
if(deg===2){const mv=N.rmaMv(y,v,{mods:mk(0),random:'~1|i',data:{i:yr}});const pm=N.predictRmaMv(mv);console.log(' rmaMv raw se',pm.se.map(z=>+z.toFixed(5)).join(' '),mv.warnings)}}
// linear moderators near the switch: 2 mods, one at 999 and 1001 times
for(const l of [N,O])for(const off of [2.9e3,3.1e3,2.9e4,2.9e5,3.1e5,1e7]){const xx=yr.map(t=>t-2005+off*14);const p=l.predictRma(l.rma(y,v,{mods:xx}));const q=N.predictRma(N.rma(y,v,{mods:yr.map(t=>t-2005)}));console.log(l===N?'new':'old',off,Math.max(...p.se.map((s,i)=>rel(s,q.se[i]))))}
