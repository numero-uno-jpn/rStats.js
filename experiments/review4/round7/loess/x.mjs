import {old,mid,nw,seed,u,z,gens} from "./lib.mjs";
seed(1);const x=gens.seq(20),y=x.map(v=>50+v+z());
for(const k of [1,1e100,1e150,1e160,1e-150,1e-170]){const r=[old,mid,nw].map(m=>{const f=m.loess(x.map(v=>v*k),y);return [f.s,f.oneDelta,f.twoDelta].map(v=>v.toPrecision(6)).join()});console.log("unit",k,r.join(" | "))}
// saturated default two predictors, handed to anova
seed(2);const X=Array.from({length:10},()=>[u(),u()]),Y=X.map(()=>50+z());
for(const m of [old,mid,nw]){const f=m.loess(X,Y),g=m.loess(X,Y,{degree:1});console.log(f.s,f.oneDelta,f.enp,Math.max(...f.residuals.map(Math.abs)),m.predictLoess(f,[[.5,.5]],{se:true}),m.anovaLoess(g,f).fValue,m.anovaLoess(g,f).pValue)}
// how common, two predictors default
for(const n of [8,10,11,12,13,14]){let c=0;for(let k=0;k<30;k++){const X=Array.from({length:n},()=>[u(),u()]),Y=X.map(()=>50+z());const f=nw.loess(X,Y),m=mid.loess(X,Y);if(Number.isFinite(f.s)&&!Number.isFinite(m.s))c++}console.log("n",n,c+"/30")}
// untrue warning, integer x symmetric
seed(5);let c=0,t=0;const ex=[];for(let k=0;k<3000;k++){const n=20,x=gens[["int10","bmi","age","uniform"][k%4]](n),y=x.map(v=>50+z());const o={family:"symmetric",span:[.2,.3,.5][k%3],degree:1};const f=nw.loess(x,y,o);const g=nw.loess(x,y,{...o,family:"gaussian"});t++;if(f.surface==="direct"&&g.surface!=="direct"){c++;if(f.fitted.some(v=>v!==v))ex.push([k%4,o.span,f.fitted.filter(v=>v!==v).length,mid.loess(x,y,o).fitted.filter(v=>v!==v).length,old.loess(x,y,o).fitted.filter(v=>Math.abs(v)<20).length].join())}}console.log(c,t,ex.slice(0,12));
