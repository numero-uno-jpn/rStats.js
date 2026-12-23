import { L, U, f6, fitAt, pick, randomCase, tryIt } from "./util.mjs";
for(const k of [18,35,57,109]){const c=randomCase(k);for(const v of [NaN,.3,.6,-.6]){const na = c.order[0] + c.order[2] + c.seasonal[0] + c.seasonal[2];
const f=fitAt(c,0,0,{ method: "ML", init: [...Array(na).fill(v), ...c.regs.map(() => NaN)] });console.log(k,v,f6([f.coef,f.loglik,f.nobs,f.sigma2]),f.code)}}
