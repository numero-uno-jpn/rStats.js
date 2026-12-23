import * as m from "../stage1/lib/rstats.mjs";
const y=[2,3,5,9,4,7,12,20,6,8,15,30],g=[..."abc"].flatMap(k=>[k,k,k,k]),J=v=>JSON.stringify(v,(k,x)=>typeof x==="number"?+x.toFixed(3):x);
const f=m.lm("log(y) ~ g",{y,g}),e=m.emmeans(f,"g",{type:"response"}),b=m.emmeans(f,"g",{type:"response",biasAdjust:true,sigma:1});
console.log("P2 grid type",J(m.emmPlotData(e,{comparisons:true}).layers).slice(0,420));console.log("P2 option",J(m.emmPlotData(e,{comparisons:true,type:"response"}).layers).slice(0,420));console.log("P3 bias",J(m.emmPlotData(b,{comparisons:true,type:"response"}).layers).slice(0,420));
const d={t:[1,2,3,4,5,6,7,8],s:[1,1,0,1,1,0,1,1],x:[1,0,1,1,0,0,1,0]};console.log("P1",J(m.survPlotData(m.survfitCoxph(m.coxph("Surv(t,s) ~ x",d))).layers).slice(0,200));
