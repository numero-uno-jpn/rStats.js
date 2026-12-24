import * as N from '../lib/new.mjs';
const k=Object.keys(N);console.log(k.length);console.log(k.filter(s=>/lmer|glmer|cox|surv|mer$|emm|boot|crr|frailty|ranova|lsMeans|drop1|anova|ranef/i.test(s)).join(' '));
const d={y:[1,2,3.5,4,6,5,7,9,8],x:[1,2,3,4,5,6,7,8,9],g:['a','a','b','b','c','c','d','d','d']};
const f=N.lmer('y~x+(1|g)',d);console.log(JSON.stringify(f,null,0).slice(0,2500));
