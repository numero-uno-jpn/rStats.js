import * as m from "../lib/new.mjs";
const k=Object.keys(m).filter(k=>/cox|surv|crr|cuminc|clogit|tobit|lmer|frail|emm|emt|contrast|simul|ranef|merge|zph|concord|anova|predict|vcov|profile|baseline/i.test(k));console.log(k.length,k.join(" "));
