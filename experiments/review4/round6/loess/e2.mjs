import {N,O,M,direct,dot} from "./u.mjs";
const show=(t,x,f,op,g)=>{const y=x.map(f),one=x.map(()=>1);const F=[N,M,O].map(L=>L.loess(x,y,op));const P=F.map((q,i)=>[N,M,O][i].predictLoess(q,g,{se:true}).fit);console.log('\n'+t,'obs err',F.map((q)=>Math.max(...q.fitted.map((v,i)=>Math.abs(v-y[i]))).toExponential(1)).join());
 console.log('x\ttrue\tnew\tmid\told\tdirect(new)\texact\tgrowth full');const pd=N.predictLoess(N.loess(x,y,{...op,surface:'direct'}),g).fit;g.forEach((v,i)=>{const D=direct(x,one,v,op.span??.75,op.degree??2);console.log([v,f(v).toFixed(3),...P.map(p=>p[i].toFixed(3)),pd[i].toFixed(3),D?dot(D.row,y).toFixed(3):'-',D?.growth.toFixed(0),D?.full].join('\t'))})};
show('two groups, line',[1,2,3,4,5,21,22,23,24,25],v=>v,{},[5,7,9,11,13,15,17,19,21]);
show('two groups close, line',[1,2,3,4,5,12,13,14,15,16],v=>v,{},[5,6,7,8,8.5,9,10,11,12]);
show('three visits months, line',[0,.5,1,1.5,2,12,12.5,13,13.5,24,24.5,25],v=>50+2*v,{},[2,4,6,7,8,10,12,14,16,18,20,22]);
show('log dose, line',[.01,.01,.1,.1,1,1,10,10,100,100],v=>v,{},[10,20,30,40,50,60,70,80,90]);
show('log dose deg1',[.01,.01,.1,.1,1,1,10,10,100,100],v=>v,{degree:1},[10,20,30,40,50,60,70,80,90]);
show('1 outlier',[1,2,3,4,5,6,7,8,9,60],v=>v,{},[9,10,12,15,20,25,30,35,40,45,50,55]);
