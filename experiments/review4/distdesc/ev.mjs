import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs';
for(const [q,m,n] of [[1.0000506954380888,7.118283265762541e37,2042443876.5917652],[1.000035787603737,1.1009072880490642e40,14049559129.186394],[1.2434139055102833,4.383720739369414e30,243.0811820771804]])console.log(N.pf(q,m,n),O.pf(q,m,n),N.pchisq(n/q,n,{lowerTail:false}),N.pf(q,Infinity,n));
