import * as m from "../../stage1/lib/rstats.mjs";
const t=(k,f)=>{try{console.log(k,JSON.stringify(f()).slice(0,260))}catch(e){console.log(k,"E",e.message.slice(0,150))}};
for(const r of [.5,-.5])t("P1 r="+r,()=>m.wpCorrelation({n:100,r,rho0:.3}).power);
console.log("P1 by formula",[.5,-.5].map(r=>{const d=(Math.atanh(r)-Math.atanh(.3))*Math.sqrt(97);return m.pnorm(d-1.959964)+m.pnorm(-d-1.959964)}));
for(const o of [{},{strict:true}])t("P2 "+JSON.stringify(o),()=>m.powerPaired2x2(.4,.2,100,{nullOddsRatio:5,...o}).power);
t("P3 n",()=>m.epiSssupb(.5,.6,0,{power:.8}));t("P3 power",()=>m.epiSssupb(.3,.7,.05,{n:200}));t("P3 seq",()=>m.epiSsequb(.3,.6,.1,{power:.8}));
