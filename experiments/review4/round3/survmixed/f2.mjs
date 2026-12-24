import {N,M,O,crit,tr} from './lib.mjs';
// n=6; 5 cities, city c seen twice; x = calendar year
const d={y:[1.2,3.4,2.2,5.1,4.0,2.9],x:[2001,2004,2003,2008,2006,2007],g:['a','b','c','d','e','c']};
for(const D of [N,M,O]){const f=tr(()=>D.lmer('y~x+(0+x|g)',d,{REML:false}));console.log(f.err??[f.theta,f.logLik,f.sigma,f.fixef,f.coefTable.stdError,f.messages,f.warnings])}
const c=crit(d.y,d.x.map(v=>[1,v-2001]),d.x,d.g,d.y.map(()=>1),false);console.log([1e-3,.01,1,10,1e2,1e3,1e4].map(t=>c(t)));
const d2={...d,x:d.x.map(v=>v-2000)};for(const D of [N,O]){const f=tr(()=>D.lmer('y~x+(0+x|g)',d2,{REML:false}));console.log('x-2000',f.err??[f.theta,f.logLik])}
