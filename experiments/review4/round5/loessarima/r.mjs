import * as A from '../lib/new.mjs';import * as O from '../lib/old.mjs';import * as M from '../lib/mid.mjs';
// F1, exact rational check: at x=7, span .75, q=19: only doses 4..7 matter; compare ties merged
const x=[1,1.00001,1.99999,2,2,2,2,3,3.00001,3.00001,3.00001,3.00001,3.99999,3.99999,4,4,4,4,4,4,4.00001,5,5,7,7,7],y=[33.8,32.5,35.1,34.4,33.5,35.2,32,35.8,33.2,36.1,36.2,36.4,32.4,33.4,34,34.6,34.8,33.8,34.4,34.6,35.1,33,33.2,28.5,26.3,27.7];
const last=f=>f.fitted[25].toFixed(3);for(const[t,Z]of[['new',A],['mid',M],['old',O]])console.log(t,last(Z.loess(x,y)),'rounded x',last(Z.loess(x.map(v=>Math.round(v)),y)),'direct',last(Z.loess(x,y,{surface:'direct'})),'mean of y at 7',(82.5/3).toFixed(3));
const f=A.loess(x,y);f.loessState.vertices.ops.forEach((o,i)=>console.log((f.loessState.vertices.v[i]+f.loessState.centre[0]).toFixed(5),'slope',o.slope.reduce((a,l,j)=>a+l*y[j],0).toPrecision(4),'growth',o.slope.reduce((a,l)=>a+Math.abs(l),0).toPrecision(3)));
// F3 
const a=[24.2,23.6,18.5,19.2,23.2,16.7,18.7,21.3,23.2,20.3,20.9,19.2,21.2,20.7,15.8,21.8,15.4,25.1,20.1,19.2,20,19.7,22.7,22.2,22.8,22.2,16.1,18.9,26.6,24],yy=[47.9,46,43.9,40.7,42.4,39.8,39.9,40.2,41.2,39.7,39.3,39.7,40.3,40.2,37.4,40.6,37.1,42.9,39.9,38.7,39.5,40.1,41.3,44.1,43.4,41.7,36.7,40.5,43.3,42.6];
for(const c of[0,1,2,5]){const g=A.loess(a.map((v,i)=>[v,(i<3?1:0)+c]),yy,{degree:1});console.log('dummy coded',c,c+1,g.fitted.slice(0,4).map(v=>v.toFixed(4)).join(' '),'scale',g.loessState.model.scale.join(' '))}
