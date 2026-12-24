import * as m from "../../stage1/lib/rstats.mjs";
const t=(k,f)=>{try{console.log(k,JSON.stringify(f()).slice(0,300))}catch(e){console.log(k,"E",e.message.slice(0,150))}};
let s=4;const u=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return(s+.5)/2**32};
const A=[],B=[],y=[],w=[];for(let i=0;i<18;i++){const a=i%2,b=Math.floor(i/2)%3;A.push("a"+(a+1));B.push("b"+(b+1));y.push(2+a*3+b+u());w.push(a===1&&b===2?0:1)}
const keep=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,v.filter((_,i)=>w[i]>0)]));
for(const sp of ["~A*B","~A"]){t("E1 weights0 "+sp,()=>m.emmSummary(m.emmeans(m.lm("y ~ A*B",{A,B,y},{weights:w}),sp)).data.emmean);t("E1 removed  "+sp,()=>m.emmSummary(m.emmeans(m.lm("y ~ A*B",keep({A,B,y})),sp)).data.emmean)}
const g=[],lt=[],c=[];for(let i=0;i<40;i++){g.push(i%2?"b":"a");lt.push(Math.log(1+4*u()*(i%2?1:2)));c.push(Math.round(Math.exp(1+lt[i]-(i%2?.5:0))*(.6+.8*u())))}
t("E2 offset()",()=>m.emmSummary(m.refGrid(m.glm("c ~ g + offset(lt)",{c,g,lt},{family:"poisson"}),{counterfactuals:"g"})).data);t("E2 option  ",()=>m.emmSummary(m.refGrid(m.glm("c ~ g",{c,g},{family:"poisson",offset:lt}),{counterfactuals:"g"})).data);
const ag={y:[],A:[],B:[],n:[]};let k=0;for(const a of ["p","q"])for(const b of ["r","s"])for(const v of ["1","2","3"]){ag.y.push(v);ag.A.push(a);ag.B.push(b);ag.n.push([3,2,3,1,2,1,1,1,1,2,4,5][k++])}
const ex={y:[],A:[],B:[]};ag.n.forEach((n,i)=>{for(let j=0;j<n;j++)for(const v of ["y","A","B"])ex[v].push(ag[v][i])});
t("E3 weights ",()=>m.emmSummary(m.emmeans(m.clm("y ~ A + B",ag,{weights:ag.n}),"~A",{weights:"proportional"})).data.emmean);t("E3 expanded",()=>m.emmSummary(m.emmeans(m.clm("y ~ A + B",ex),"~A",{weights:"proportional"})).data.emmean);
