import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs';
const D=[[1,2,4,3,5,2],[2,1,3,5,4,6]],nw=[[9,3],[1,4]]; // 2 variables; 2 new rows: (9,1),(3,4)
const col=v=>v.map(z=>[z]);const T=A=>A[0].map((_,i)=>A.map(r=>r[i]));
for(const M of [N,O]){console.log(M.mqcc(T(D),{newdata:T(nw)}).newstatistics, M.mqcc(D.map(col),{type:'T2.single',newdata:nw.map(col)}).newstatistics,M.mqcc(D.map(col),{type:'T2.single',newdata:T(nw)}).newstatistics);}
