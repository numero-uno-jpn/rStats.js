import {N,O,M,rng,nor,direct,dot} from "./u.mjs";
const x=[58,57,40,40,40,40,40,40,40,33,57,62,40,40,23,40,40,40,54,40];
const y=x.map((v,i)=>+(20+.1*v+[.5,-.7,.3,-.2,.6,-.9,.1,.4,-.3,.8,-.1,-.6,.2,-.5,.7,0,-.4,.9,-.8,.35][i]).toFixed(2));console.log(JSON.stringify(y));
const F=[N,M,O].map(L=>L.loess(x,y)),D=N.loess(x,y,{surface:'direct'});
for(const o of F[0].loessState.vertices.ops.entries())console.log(F[0].loessState.vertices.v[o[0]]+F[0].loessState.centre[0],o[1].reduced,o[1].empty,o[1].value.reduce((a,v)=>a+Math.abs(v),0),o[1].slope.reduce((a,v)=>a+Math.abs(v),0));
const g=[25,30,33,36,38,39,39.9,40,40.1,41,42,44,46,48,50,51,52,53,54,55,56,57,58,60];const P=F.map((f,i)=>[N,M,O][i].predictLoess(f,g,{se:true}));const pd=N.predictLoess(D,g);
g.forEach((v,i)=>{const e=direct(x,x.map(()=>1),v,.75,2);console.log(v,...P.map(p=>p.fit[i].toFixed(3)),'surface direct',pd.fit[i].toFixed(3),'exact',e&&dot(e.row,y).toFixed(3),e?.growth.toFixed(1),e?.full,'se',...P.map(p=>p.se[i].toFixed(2)))});
console.log(F.map(f=>[f.enp,f.traceHat,f.s,f.oneDelta]));
console.log(N.loessSmooth(x,y,{degree:2,family:'gaussian',span:.75}).y.map(v=>v.toFixed(1)).join(' '));console.log(O.loessSmooth(x,y,{degree:2,family:'gaussian',span:.75}).y.map(v=>v.toFixed(1)).join(' '));
