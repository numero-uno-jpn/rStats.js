import * as m from "../stage1/lib/rstats.mjs";
const show=(k,f)=>{try{console.log("## "+k+"\n"+String(f()).split("\n").slice(0,14).join("\n"))}catch(e){console.log(k,"ERR",e.message.slice(0,160))}};
m.setSeed(2);const n=24,g=Array.from({length:n},(_,i)=>"abc"[i%3]),y=g.map((v,i)=>3+(i%5)+(v==="a"?2:0)),e=y.map((_,i)=>2+i%4);
const F=m.format;show("F1 emmeans offset",()=>F(m.emmeans(m.glm("y ~ g + offset(log(e))",{y,g,e},{family:"poisson"}),"g")));show("F1 emmSummary",()=>F(m.emmSummary(m.emmeans(m.glm("y ~ g + offset(log(e))",{y,g,e},{family:"poisson"}),"g"))));
const s=[0,0];for(let i=2;i<80;i++)s.push(.5*s[i-2]+m.rnorm(1)[0]);const a=m.arima(s,{order:[2,0,0],fixed:[0,null,null],transformPars:false});show("F4 arima",()=>F(a));console.log("sqrt diag",a.varCoef.map((r,i)=>Math.sqrt(r[i])));
show("F5 report",()=>m.report(m.wilcoxTest([1,4,2,6,3,8,5],[3,7,9,6,8,12,10],{confInt:true})));
