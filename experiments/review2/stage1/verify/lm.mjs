import * as m from "../../stage1/lib/rstats.mjs";
const t=(k,f)=>{try{console.log(k,JSON.stringify(f()).slice(0,420))}catch(e){console.log(k,"E",e.message.slice(0,150))}};
const d={y:[12,14,19,22,30,29,37,41,44,52],x:[1,2,3,4,5,6,7,8,9,10],z:[3,1,4,1,5,9,2,6,5,3],o:[10,9,14,18,25,22,33,35,38,47]};
const full=m.lm("y ~ x + z + offset(o)",d),rss=f=>f.residuals.reduce((a,v)=>a+v*v,0);
console.log("explicit: full",rss(full),"-x",rss(m.lm("y ~ z + offset(o)",d)),"-z",rss(m.lm("y ~ x + offset(o)",d)));
t("M1 add1",()=>m.add1(m.lm("y ~ x + offset(o)",d),d,{scope:"~ x + z"}));t("M2 drop1",()=>m.drop1(full,d));t("M3 Anova",()=>m.Anova(full).table);
const g={c:[3,5,7,12,14,22,25,31,40,44],x:d.x,z:d.z,e:[1,2,1,3,2,4,3,4,5,4]};t("M1 step",()=>m.step(m.glm("c ~ x + z + offset(log(e))",g,{family:"poisson"}),g).fit.formula);
t("M4 T",()=>m.lm("y ~ log(T)",{y:[2.1,3.9,6.2,7.8,10.1,11.8],T:[1,2,3,4,5,6]}).coefficients);t("M4 U",()=>m.lm("y ~ log(U)",{y:[2.1,3.9,6.2,7.8,10.1,11.8],U:[1,2,3,4,5,6]}).coefficients);
const h={y:[5,6,9,10,20,23],g:["a","a","b","b","c","c"]};t("M5",()=>m.dummyCoef(m.lm("y ~ g",h,{levels:{g:["c","a","b"]}}),h));
