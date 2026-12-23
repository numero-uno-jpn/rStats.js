import * as m from "../../stage1/lib/rstats.mjs";
const t=(k,f)=>{try{const v=f();console.log("##",k,"\n"+(typeof v==="string"?v:JSON.stringify(v)).slice(0,700))}catch(e){console.log("##",k,"E",e.message.slice(0,150))}};
const g=[..."aaaabbbbcccc"],ex=[2,3,4,5,3,2,5,4,4,3,2,5],cnt=[3,4,7,9,6,5,13,10,12,9,8,17];
const f=m.glm("cnt ~ g + offset(log(ex))",{cnt,g,ex},{family:"poisson"}),e=m.emmeans(f,["g"]);t("F1 grid",()=>m.format(e));t("F1 summary",()=>m.format(m.emmSummary(e)));
const d={y:[1,2,3,4,5,7,6,8,9],G:[..."aaaaaabbb"],h:[..."uuuvvvuuu"]};const l=m.lm("y ~ G*h",d),k=m.emmeans(l,["G","h"]);t("F2 grid",()=>m.format(k));t("F2 summary",()=>m.format(m.emmSummary(k)));
t("F3",()=>m.format(m.coxph([1,2,3,4,5,6,7,8],[1,1,0,1,1,1,0,1],[[1,3],[3,1],[2,2],[5,4],[4,1],[2,5],[6,3],[3,3]])));
t("F4",()=>m.format(m.selectionDesign({p:.2,D:.15,k:3,n:40})));
t("F5",()=>m.report(m.wilcoxTest([1.1,2.2,3.3,4.1,5.7],[2.5,3.1,4.6,5.2,6.9,1.7],{confInt:true})));
