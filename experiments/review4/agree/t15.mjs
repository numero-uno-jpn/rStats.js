import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {T} from './lib.mjs';
const g=r=>r.err??[r.results.map(q=>q.ICC),r.variances];
for(const y of [[[-4,0],[-4,0],[-4,0]],[[-4,0],[-4,0],[-4,0],[NaN,0]],[[1,2,3],[2,3,4],[5,6,7]],[[1,2,3],[2,3,4],[5,6,NaN]]])for(const L of [N,O])console.log(JSON.stringify(y),JSON.stringify(g(T(()=>L.ICC(y)))));
