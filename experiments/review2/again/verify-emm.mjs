import * as m from "../stage1/lib/rstats.mjs";
const A=[],B=[],t=[],e=[];let i=0;for(const [a,b] of [["a1","b2"],["a2","b1"],["a2","b2"]])for(let k=0;k<8;k++,i++){A.push(a);B.push(b);t.push(1+(i*11)%23);e.push(i%6?1:0)}
const d={A,B,t,e};const show=g=>JSON.stringify(m.emmSummary(g)).slice(0,420);
console.log("E1 cox",show(m.emmeans(m.coxph("Surv(t,e) ~ A*B",d),["A","B"])));console.log("E1 lm",show(m.emmeans(m.lm("t ~ A*B",d),["A","B"])));
const x=[],g=[],y=[];for(const k of ["p","q"])for(let v=1;v<=6;v++){x.push(v);g.push(k);y.push(v*v*(k==="p"?1:.5)+((v*7)%5)*.1)}
const f=m.lm("y ~ g*poly(x,2)",{x,g,y});for(const D of [1,2,4])console.log("E3",D,JSON.stringify(m.emtrends(f,["g","x"],{var:"x",maxDegree:D,at:{x:[3,5]},deltaVar:.5}).grid.x));
