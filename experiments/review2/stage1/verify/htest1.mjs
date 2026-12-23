import * as m from "../../stage1/lib/rstats.mjs";
const y=[1.1,2.3,2.9,3.4,4.8,5.2,6.7,2.2,3.8,5.9,6.4,8.0],g=[1,1,1,1,1,1,1,2,2,2,2,2],f=m.free1way(y,g,{exact:true});
for(const alternative of ["two.sided","less","greater"])console.log("F1",alternative,m.free1waySummary(f,{test:"Permutation",alternative}).test.pValue,"wilcox",m.wilcoxTest(y.slice(0,7),y.slice(7),{alternative,exact:true}).pValue);
const p=r=>[r.estimate?.value??r.estimate,r.confInt,r.warnings];
for(const t of [[[900,100],[100,900]],[[1000,10],[10,1000]]])console.log("F2",JSON.stringify([p(m.mantelhaenTest([t,[[3,0],[2,0]]],{exact:true})),p(m.fisherTest(t))]));
