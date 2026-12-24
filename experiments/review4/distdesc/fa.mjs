import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {rng,rd} from './lib.mjs';
N.setSeed(3);const n=300;const L=[[.8,0],[.7,.1],[.75,0],[0,.8],[.1,.7],[0,.65],[.3,.4]];const f1=N.rnorm(n),e=N.rnorm(n),f2=f1.map((v,i)=>.5*v+Math.sqrt(.75)*e[i]);
const X=f1.map((v,i)=>L.map(l=>10+3*(l[0]*v+l[1]*f2[i]+.6*N.rnorm(1)[0])));
const mm=(A,B)=>A.map(r=>B[0].map((_,j)=>r.reduce((s,v,k)=>s+v*B[k][j],0)));const tr=A=>A[0].map((_,j)=>A.map(r=>r[j]));
const arr=l=>Array.isArray(l)?l:l.values;
const none=N.factanal(X,2,{rotation:'none',scores:'regression'}),p=N.factanal(X,2,{rotation:'promax',scores:'regression'}),b=N.factanal(X,2,{rotation:'promax',scores:'Bartlett'}),v=N.factanal(X,2,{rotation:'varimax',scores:'regression'});
const U=arr(p.rotmat);const d=mm(arr(none.loadings),U).flat().map((z,i)=>z-arr(p.loadings).flat()[i]);console.log('L U - Lrot',Math.max(...d.map(Math.abs)));
// scores_rot = f_unrot U^-T
const inv=([[a,b],[c,e]])=>{const D=a*e-b*c;return[[e/D,-b/D],[-c/D,a/D]]};const want=mm(arr(none.scores),tr(inv(U)));console.log('diff',Math.max(...want.flat().map((z,i)=>Math.abs(z-arr(p.scores).flat()[i]))));
const V=arr(v.rotmat??[[1,0],[0,1]]);const wv=mm(arr(none.scores),V);console.log('varimax diff',Math.max(...wv.flat().map((z,i)=>Math.abs(z-arr(v.scores).flat()[i]))));
console.log('cors with truth',[0,1].map(j=>[f1,f2].map(f=>N.cor(tr(arr(p.scores))[j],f).toFixed(3))));
const p32=N.factanal(X.map(r=>Float64Array.from(r)),2,{rotation:'promax',scores:'regression'});console.log(rd(arr(p32.scores)[0][0],arr(p.scores)[0][0]));
const p1=N.factanal(X,1,{rotation:'promax',scores:'regression'}),v1=N.factanal(X,1,{rotation:'varimax',scores:'regression'});console.log('1 factor',arr(p1.scores)[0],arr(v1.scores)[0]);
// column order/unit
const pu=N.factanal(X.map(r=>r.map(z=>z*1e6+45000)),2,{rotation:'promax',scores:'regression'});console.log(rd(arr(pu.scores)[5][1],arr(p.scores)[5][1]));
// mqcc
const D=Array.from({length:3},(_,k)=>Array.from({length:10},()=>N.rnorm(4)));const nd=Array.from({length:3},()=>Array.from({length:2},()=>N.rnorm(4)));
const t=f=>{try{return JSON.stringify(f()).length+':'+JSON.stringify(f().newstats??f().newstatistics??Object.keys(f())).slice(0,150)}catch(e){return e.message}};
for(const M of [N,O])console.log(t(()=>M.mqcc(D,{type:'T2',newdata:nd})),t(()=>M.mqcc(X,{type:'T2.single',newdata:X.slice(0,2)})),t(()=>M.mqcc(D.map(d=>d.map(r=>r.slice(0,1))),{type:'T2.single'})),t(()=>M.mqcc(D.map(d=>d.map(r=>r.slice(0,1))),{type:'T2.single',newdata:nd.map(d=>d.map(r=>r.slice(0,1)))})),t(()=>M.mqcc(D.map(d=>d.map(r=>r.slice(0,1))),{type:'T2.single',newdata:X.slice(0,2).map(r=>r.slice(0,3))})),t(()=>M.mqcc(D.map(d=>d.map(r=>r[0])),{type:'T2.single',newdata:X.slice(0,2).map(r=>r.slice(0,3))})));
