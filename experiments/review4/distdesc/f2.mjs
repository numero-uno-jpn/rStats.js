import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {rd} from './lib.mjs';
for(const [q,m,n] of [[1.05,9e31,60],[0.8,9.9e31,60],[1.1,9.9e31,1e4],[1.02,9.9e31,1e4],[1.02,5e31,1e4],[1.02,1e31,1e4],[1.02,1e30,1e4],[1.02,1e28,1e4],[1.005,1.2e32,1.1e6],[1.001,1e33,4e6],[1.001,1e36,2e8],[1.0001,1e36,2e8],[1.0001,1e40,2e10],[1.00001,1e40,2e10],[1.00001,Infinity,2e10]]){
 console.log(q,m,n,'new',N.pf(q,m,n),'old',O.pf(q,m,n),'inv chisq',N.pchisq(n/q,n,{lowerTail:false}),'q',N.qf(.95,m,n),n/N.qchisq(.05,n));}
