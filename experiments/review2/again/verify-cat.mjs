import * as m from "../stage1/lib/rstats.mjs";
const d={y:["a","b","c","a","b","c"],s:["1","1","2","2","3","3"],x:[0,0,1,2,0,-1]};
for(const n of [1,3,5,9]){const f=m.clmm("y ~ 1 + (0 + x | s)",d,{nAGQ:n});console.log("nAGQ",n,"logLik",f.logLik,"thresholds",JSON.stringify(f.alpha??f.thresholds))}
