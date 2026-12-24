import {N,O,rng,tr} from './lib.mjs';
// runnable evidence: profile via the library's own global fits
const d={"y":[-3.2,7,2.2,-0.2,1.4,0.3,-2,0.1,1.1,-1.5,0,0.9,-1.3,-1.8,0.5,-3.5,1.1,-0.2,-3.3],"x":[-1.1,5.2,-0.9,8.6,0.1,2.7,-5.7,5.5,2.5,-1.6,0.1,-1.9,-2.3,0.8,-2.8,4.4,5,-0.2,-3],"g":["0","1","2","3","4","5","6","5","5","3","0","3","3","6","3","5","5","4","3"]};
const f=N.lmer('y~x+(1|g)',d,{REML:false});const ci=N.confintLmer(f,{parm:'x'});console.log(f.theta,f.fixef,ci.lower,ci.upper,ci.warnings,'old',O.confintLmer(O.lmer('y~x+(1|g)',d,{REML:false}),{parm:'x'}).lower);
for(const b of [ci.lower[0],-.09,-.1,-.105,-.11,-.12]){const r=N.lmer('z~1+(1|g)',{...d,z:d.y.map((v,i)=>v-b*d.x[i])},{REML:false});console.log(b,(r.deviance-f.deviance).toFixed(4),r.theta)}
// anova / refit
const r1=N.lmer('y~x+(1|g)',d),r0=N.lmer('y~1+(1|g)',d);console.log(JSON.stringify(N.anova(r0,r1)).slice(0,500));console.log(f.logLik,N.lmer('y~1+(1|g)',d,{REML:false}).logLik);
