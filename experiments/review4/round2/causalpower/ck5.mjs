import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';
const x=[1,0.5,0.4,1.1,1,0.2,0.4],w=[3,3,2,1,0,0,1];
for(const [n,L] of [['new',N],['mid',M],['old',O]]){const a=L.ckmeans(x,[1,6],{y:w}),b=L.ckmeans(x.slice(0,4).concat(.4),[1,6],{y:[3,3,2,1,1]}),k=L.ckmeans(x,3,{y:w});console.log(n,'with 0s:',a.cluster.join(),JSON.stringify(a.bic.map(b=>+b.bic.toFixed(3))),'| without:',b.cluster.join(),JSON.stringify(b.bic.map(b=>+b.bic.toFixed(3))),'| withinss k=3',k.withinss.join(),k.centers.join())}
