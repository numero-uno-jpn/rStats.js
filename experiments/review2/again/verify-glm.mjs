import * as m from "../stage1/lib/rstats.mjs";
const p=r=>[r.se??r.stdErr,r.pValue??r.p,r.dfResidual??r.df,r.dispersion];
const X=[[1],[2],[NaN],[4],[5],[6],[7]],y=[1,3,2,5,4,7,9],w=[1,2,1,3,1,2,1],k=[0,1,3,4,5,6];
const a=m.svyglm(X,y,{weights:w}),b=m.svyglm(k.map(i=>X[i]),k.map(i=>y[i]),{weights:k.map(i=>w[i])});console.log(Object.keys(a).join());console.log("G4",...p(a));console.log("G4 complete rows",...p(b));
let s=3;const u=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return(s+.5)/2**32};const dose=[],x=[],id=[],yy=[];for(let i=0;i<60;i++){dose.push(1+i%3);x.push(u());id.push(Math.floor(i/6));yy.push(Math.round([2,9,3][i%3]*(0.6+u())))}
const d={y:yy,x,id,dose},e={...d,dose:dose.map(String)};console.log("G3 levels",JSON.stringify(m.geeAnova(m.geeglm("y ~ dose + x",d,{id:"id",family:"poisson",levels:{dose:[1,2,3]}}))).slice(0,300));console.log("G3 strings",JSON.stringify(m.geeAnova(m.geeglm("y ~ dose + x",e,{id:"id",family:"poisson"}))).slice(0,300));
