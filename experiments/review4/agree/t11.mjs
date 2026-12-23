import * as N from '../lib/new.mjs'; import {R,Z,A,pick,T,near} from './lib.mjs';
N.setSeed(1);
for(const paired of [true,false])for(const [n,m,lv] of [[40,40,0],[40,40,2],[60,20,1],[30,30,.5]]){let r1=0,r5=0,K=350;for(let k=0;k<K;k++){const f=v=>lv?Math.round(v*lv):v;const b=A(n+m,Z);const g=A(n+m,i=>i<n?0:1);const x=A(n+m,i=>f((g[i]?1:0)+.6*b[i]+.8*Z())),y=A(n+m,i=>f((g[i]?1:0)+(paired?.6*b[i]:.6*Z())+.8*Z()));
 const p=N.rocTest(N.roc(g,x,{direction:'<'}),N.roc(g,y,{direction:'<'}),{method:'venkatraman',bootN:99,paired}).pValue;if(p<=.05)r5++;if(p<=.2)r1++}
 console.log(paired,n,m,lv,(r5/K).toFixed(3),(r1/K).toFixed(3))}
