import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';
const t=(x,k,y)=>{for(const [n,L] of [['new',N],['mid',M],['old',O]]){const r=L.ckmeans(x,k,{y});console.log(n,JSON.stringify({x,k,y}),'cluster',r.cluster.join(),'centers',r.centers.join(),'size',r.size.join(),'tot',r.totWithinss)}};
t([1,2,9,9,10],2,[1,1,0,1,1]);t([1,2,9,9,10],2,[1,1,1,0,1]);t([1,2,9,9,10],[1,3],[1,1,0,1,1]);t([1,2,9,9,10],[1,3],[1,1,1,0,1]);t([1,2,8.9,9,10],2,[1,1,0,1,1]);
t([1,2,3,11,12,14],2,[2.5,2.5,2.5,2.5,2.5,2.5]);t([1,2,3,11,12,14],2,[2.5,2.5,2.5,2.5,2.5,0]);t([1,2,3,11,12,14],2,[1,1,1,1,1,0]);
