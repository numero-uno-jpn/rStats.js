import * as m0 from "../../stage1/lib/rstats.mjs"; import {readdirSync} from "node:fs";
const J=v=>JSON.stringify(v)?.slice(0,420),t=(k,f)=>{try{console.log(k,J(f()))}catch(e){console.log(k,"E",e.message.slice(0,150))}};
const m=m0; console.log("plot in bundle",typeof m.survPlotData);
const d={time:[1,2,3,4,5,6,7,8],status:[1,1,0,1,1,1,0,1],x:[1,3,2,5,4,2,6,3]};
const c=m.coxph("Surv(time,status) ~ x",d),s=m.survfitCoxph(c);t("P1",()=>{const p=m.survPlotData(s);return {steps:p.layers.steps?.length,groups:p.meta?.groups,surv0:s.surv[0]}});
const g=["a","a","a","a","b","b","b","b","c","c","c","c"],y=[5,8,6,8,12,10,14,12,9,11,8,11],f=m.glm("y ~ g",{y,g},{family:"poisson"});
t("P2 grid",()=>m.emmPlotData(m.emmeans(f,"g",{type:"response"}),{comparisons:true}).layers);t("P2 opt",()=>m.emmPlotData(m.emmeans(f,"g"),{type:"response",comparisons:true}).layers);
const yy=[],xx=[],dose=[];for(let i=0;i<60;i++){xx.push((i*7%13)/5);dose.push(1+i%3);yy.push("abc"[(i*5+(i%3)+(i*7%13>6?1:0))%3])}
const k=m.clm("y ~ x + factor(dose)",{y:yy,x:xx,dose});for(const at of [undefined,{dose:1},{dose:2}])t("P3 at "+J(at),()=>Object.values(m.ordinalProbData(k,"x",{n:2,at}).layers)[0].slice(0,3).map(r=>r.y??r));
const r=m.rmaPeto({ai:[4,0,3,2,5],bi:[119,300,228,50,10],ci:[11,0,11,7,6],di:[128,274,209,60,11],slab:["a","b","c","d","e"]});
t("P4",()=>Object.values(m.forestPlotData(r).layers)[0].map(v=>[v.label,v.estimate??v.x]));t("P4 yi",()=>r.yi);
