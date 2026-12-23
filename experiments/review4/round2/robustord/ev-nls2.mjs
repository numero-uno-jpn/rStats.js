import {rng} from './rng.mjs';import * as N from '../lib/new.mjs';
// seed 22 of nls2.mjs
const seed=22;const R=rng(seed);const mk=R.pick(['expc','expc','mm','sinc','sin']);const n=R.pick([6,8,12,20]);const x=Array.from({length:n},(_,i)=>.3+i*6/n+(R.u()*.3)),sd=R.pick([.3,.8,1.5]);const y=x.map(v=>4*Math.sin(1.1*v)+1+sd*R.nrm());const level=R.pick([.95,.8,.9]);
const m=N.nls('y ~ a*sin(b*x)+c',{x,y},{start:{a:4,b:1.1,c:1}});const c=N.nlsConfint(m,{level,parm:['a']});const T=m.deviance*(1+N.qt((1+level)/2,m.dfResidual)**2/m.dfResidual);
const a=c.values[0][1];console.log(mk,n,level,'limit a',a,'target SS',T,c.warnings);for(const b of [.2,.3,.5,.8,1.1,1.5]){const f=N.tryNls;try{const q=N.nls('z ~ sin0*0 + '+a+'*sin(b*x)+c'.replace(''  ,''),{x,z:y,sin0:x},{start:{b,c:0}});console.log(' start b',b,'SS with a held at the limit',q.deviance,q.coefficients)}catch(e){console.log(b,e.message)}}
console.log(JSON.stringify({x,y}));
