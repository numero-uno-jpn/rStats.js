import {L,run,rng,norm,J,S} from "./h.mjs";
const vs=["new","mid","old"];
const T=(name,f,n=170)=>{const o=vs.map(v=>run(()=>f(L[v])));const s=o.map(x=>S(x,n));console.log(name+(s[0]===s[1]&&s[1]===s[2]?" SAME "+s[0]:"\n   new "+s[0]+"\n   mid "+(s[1]===s[0]?"=":s[1])+"\n   old "+(s[2]===s[0]?"=":s[2])))};
const c=r=>({x2:r.statistic,df:r.parameter,p:r.pValue});
const xs=["a","b","a","b","a","","b","a"],ys=["u","v","u","u","v","v",null,"v"];
T("chi strings",m=>c(m.chisqTest(xs,ys)));
T("chi x num",m=>c(m.chisqTest([1,2,1,2],["a","b","a","a"])));
T("chi y Float64",m=>c(m.chisqTest([1,2,1,2],Float64Array.from([1,2,1,2]))));
T("chi y []",m=>c(m.chisqTest([10,20,30],[])));
T("chi typed x",m=>c(m.chisqTest(Float64Array.from([10,20,30]))));
T("chi typed rows",m=>c(m.chisqTest([Int32Array.from([10,20]),Int32Array.from([15,9])])));
T("chi mixed rows",m=>c(m.chisqTest([[10,20],Int32Array.from([15,9])])));
T("chi typed p",m=>c(m.chisqTest([10,20,30],{p:Float64Array.from([.2,.3,.5])})));
T("chi p []",m=>c(m.chisqTest([10,20,30],{p:[.2,.3,.5]})));
T("chi null second",m=>c(m.chisqTest([10,20,30],null)));
T("chi '' count",m=>c(m.chisqTest([[10,""],[3,4]])));
T("chi bool",m=>c(m.chisqTest([true,false,true,false],[true,false,false,false])));
T("chi levels opt",m=>c(m.chisqTest(["a","b","a"],["u","v","v"],{levels:{x:["b","a"],y:["v","u"]},correct:false})));
T("chi DataView",m=>c(m.chisqTest(["a","b"],new DataView(new ArrayBuffer(8)))));
// labels in group tests
const y=[1.1,2.3,3.2,4.4,2.2,3.9,5.5,1.7,2.8,3.3,4.1,6.0];
const g=[1,1,1,1,2,2,2,2,3,3,3,3];
const w=(a,i,v)=>a.map((q,k)=>k===i?v:q);
const rm=(a,i)=>a.filter((_,k)=>k!==i);
const gs=g.map(q=>["","u","v"][q-1]), gr=g.map(q=>["A","u","v"][q-1]);
for(const fn of ["kruskalTest","gamesHowellTest","kwAllPairsDunnTest","dunnettTest","kwManyOneDunnTest","manyOneUTest","pairwiseTTest","pairwiseWilcoxTest","bartlettTest","flignerTest","leveneTest","onewayTest","oneway","tukeyHSD","dscfAllPairsTest","jonckheereTest","moodMedianTest","tukeyTest","scheffeTest","welchAnova"]){
 for(const v of ["new"]){const m=L[v];if(!m[fn]){console.log("no",fn);continue}
 const pick=r=>typeof r==="string"?r:J([r.statistic,r.pValue,r.p,r.table]);
 const q=(a,b)=>pick(run(()=>m[fn](a,b)));
 const e=q(y,w(g,5,"")),n=q(y,w(g,5,null)),x=q(rm(y,5),rm(g,5)),ey=q(w(y,5,""),g);
 const l1=q(y,gs),l2=q(y,gr);const la=pick(run(()=>m[fn](y,gs.map((z,i)=>i===5?null:z)))),lb=pick(run(()=>m[fn](y,gr.map((z,i)=>i===5?null:z))));
 console.log(fn,e===x,n===x,ey===x,"label",l1===l2,la===lb,e===x?"":S(e,100)+"|"+S(x,100),l1===l2?"":S(l1,90)+"|"+S(l2,90))}}
