import * as m from "../../stage1/lib/rstats.mjs";
const y=[0,0,0,0,0,1,1,1,1,1,1],a=[NaN,2,3,4,6,3.5,5,7,8,9,6.5],b=[2,NaN,4,3,5,6,4.5,8,9,7,3],d={y,a,b},b2=b.map((v,i)=>i===1?2.5:v);
const p=r=>[r.method,JSON.stringify(r.estimate),r.pValue,r.warnings];
console.log("formula",...p(m.rocTest(m.roc("y ~ a",d),m.roc("y ~ b",d))));console.log("vectors",...p(m.rocTest(y,a,b)));
const k=y.map((_,i)=>i).filter(i=>i>1);console.log("complete rows",...p(m.rocTest(k.map(i=>y[i]),k.map(i=>a[i]),k.map(i=>b[i]))));
console.log("one missing, formula",...p(m.rocTest(m.roc("y ~ a",{y,a}),m.roc("y ~ b2",{y,b2}))));console.log("one missing, vectors",...p(m.rocTest(y,a,b2)));
