import * as m from "../lib/rstats.mjs";
let s=9;const u=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return(s+.5)/2**32},g=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(2*Math.PI*u());
const show=(k,f)=>{const r=f();console.log(k,"order",JSON.stringify(r.arma??r.order),"d",r.d??r.arma?.[5],"sigma2",r.sigma2?.toFixed(3),"coef",JSON.stringify(r.coef?.map?.(v=>+v.toFixed(3))??r.coef))};
let d1=0;for(let rep=0;rep<5;rep++){let w=0;const x=Array.from({length:120},()=>w+=g()),y=x.map(v=>10+3*v+g());
const fit=m.lm(x,y);console.log("rep",rep,"ndiffs(y)",m.ndiffs(y),"ndiffs(residuals)",m.ndiffs(fit.residuals));show(" auto",()=>m.autoArima(y,{xreg:[x]}));show(" d:0 ",()=>m.autoArima(y,{xreg:[x],d:0}))}
const yy=Array.from({length:120},(_,i)=>Math.exp(.06*(i+1)+.4*g()));show("lambda 0",()=>m.autoArima(yy,{lambda:0}));show("log y",()=>m.autoArima(yy.map(Math.log)));
