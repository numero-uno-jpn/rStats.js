import * as m from "../lib/new.mjs";m.setWarningHandler?.(()=>{});
const n=30,g=Array.from({length:n},(_,i)=>"g"+i%6),x=g.map((_,i)=>(i*7)%10),y=x.map((v,i)=>1+.3*v+Math.sin(i*3.3)+(i%6)*.4+ (i%6)*v*.05);
const f=m.lmer("y~x+(x|g)",{y,x,g});const {frame,...r}=f;console.log(Object.keys(f).join(" "));for(const k of ["theta","sigma","logLik","varCorr","coefficients","REMLcrit","criterion","deviance","warnings","ranef","coefTable","vcov","optinfo"])console.log(k,JSON.stringify(f[k])?.slice(0,400));
const gg=m.glmer("z~x+(1|g)",{z:y.map(v=>v>3?1:0),x,g},{family:"binomial"});console.log(Object.keys(gg).join(" "));
const cm=m.coxme("Surv(y,s)~x+(1+x|g)",{y,s:y.map((_,i)=>i%4?1:0),x,g});console.log(Object.keys(cm).join(" "),JSON.stringify(cm.varCorr??cm.vcoef).slice(0,300));
console.log(JSON.stringify(m.confintLmer(f,{method:"Wald"})).slice(0,300));
