import * as m from "../../stage1/lib/rstats.mjs";
const x=Array.from({length:15},(_,i)=>i+1),g=x.map(v=>v<11?"a":v<13?"b":"c");
console.log("F1",JSON.stringify(m.manyOneUTest(x,g).statistic),JSON.stringify(m.manyOneUTest(x,g,{alternative:"greater"}).pValue),"wilcox",m.wilcoxTest([11,12],x.slice(0,10),{alternative:"greater",exact:false,correct:false}).pValue);
const y=[[1,2,3],[2,1,3],[1,3,2],[1,2,3],[3,1,2]],r=y.map(v=>[...v].reverse());
for(const [a,b] of [["greater","less"],["less","greater"],["two.sided","two.sided"]])console.log("F2",a,m.pageTest(y,{alternative:a}).pValue,"mirrored",b,m.pageTest(r,{alternative:b}).pValue);
console.log("F2 L=E",m.pageTest([[1,2,3],[3,2,1]]).pValue);
