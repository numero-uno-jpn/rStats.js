import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {rd} from './lib.mjs'; import fs from 'fs';
const [b,dg]=JSON.parse(fs.readFileSync('bes.json'));const f=z=>z==='Inf'?Infinity:z==='-Inf'?-Infinity:z;const c={};
for(const [v,x,...r] of b)['besselI','besselK','besselJ','besselY'].forEach((n,i)=>{const t=f(r[i]);let a,o;try{a=N[n](x,v)}catch(e){a=e.message}try{o=O[n](x,v)}catch(e){o='E'}
 if(!(rd(a,t)<1e-11)&&!(Math.abs(t)<1e-300&&Math.abs(a-t)<1e-310)){c[n]=(c[n]||0)+1;if(c[n]<15)console.log(n,x,v,'new',a,'true',t,'old',o)}});
let w=0;for(const [x,t] of dg){const a=N.digamma(x);w=Math.max(w,Math.abs(a-t)/Math.max(1,Math.abs(t)));if(rd(a,t)>1e-13&&Math.abs(a-t)>1e-13){c.dg=(c.dg||0)+1;if(c.dg<6)console.log('digamma',x,a,t,O.digamma(x))}}
console.log(c,w);
