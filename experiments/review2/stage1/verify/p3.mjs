import * as m from "../../stage1/lib/rstats.mjs";
let s=7;const u=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return(s+.5)/2**32};
const x=[],dose=[],y=[];for(let i=0;i<150;i++){const a=u()*3,b=1+i%3,l=a+(b===1?0:b===2?-1:1)+Math.log(u()/(1-u()));x.push(a);dose.push(b);y.push(l<1?"a":l<2.5?"b":"c")}
const k=m.clm("y ~ x + factor(dose)",{y,x,dose});for(const at of [undefined,{dose:1},{dose:2}])console.log("P3",JSON.stringify(at),Object.values(m.ordinalProbData(k,"x",{n:2,at}).layers)[0].slice(0,3).map(r=>r.prob));
