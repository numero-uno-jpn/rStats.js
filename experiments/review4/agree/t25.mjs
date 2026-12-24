import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {T} from './lib.mjs';
const x1=[0,1,0,1,0,1,0,1],x2=[1,2,3,5,2,1,4,6],f=[0,1,1,0,1,1,0,1];
for(const [n,L] of [['new',N],['old',O]])for(const m of [null,NaN,'',undefined])for(const w of ['x1','x2','failureFlag']){const p={x1:[...x1],x2:[...x2],failureFlag:[...f]};p[w][2]=m;console.log(n,w,String(m)||"''",JSON.stringify(T(()=>L.powerEpi(p,100,2))))}
const q=v=>v.filter((_,i)=>i!==2);console.log(JSON.stringify(N.powerEpi({x1:q(x1),x2:q(x2),failureFlag:q(f)},100,2)));
