import {L,N,js,t,u} from "./common.mjs";
const P=[[0,0],[3,.1],[1,2],[4,4.3],[2,1.7]];const D=P.map(a=>P.map(b=>Math.hypot(a[0]-b[0],a[1]-b[1])));
const A=D.map((r,i)=>r.map((v,j)=>i<j?v*(1+1e-15):v));const B=D.map((r,i)=>r.map((v,j)=>i<j?v*1.1:v));
for(const [lab,Q] of [["sym",D],["rounding",A],["asym",B],["diag",D.map((r,i)=>r.map((v,j)=>i===j?1e-17:v))],["nonsq",D.slice(1)],["str rows",D.map(r=>Float64Array.from(r))]])for(const [k,m] of Object.entries(L))console.log(lab,k,"matrix",js(t(()=>m.sammon(Q,{k:2}).stress)),"table",js(t(()=>m.sammon({values:Q,rows:["a","b","c","d","e"],cols:null},{k:2}).stress)),"bad labels",js(t(()=>m.sammon({values:Q,rows:["a"],cols:null},{k:2}).stress)).slice(0,60));
console.log(js(N.sammon({values:D,rows:["a","b","c","d","e"],cols:null},{k:2})).slice(0,300));
console.log(Object.keys(N).filter(k=>/sav|writeS|Sav/i.test(k)));
