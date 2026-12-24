const l=await import("../lib/new.mjs");console.log(Object.keys(l).filter(k=>/predict|vcov|modelMatrix|sandwich|covar/i.test(k)).join(" "));
const d={x:[1,2,3,4,5.5],y:[2,1,4,3,6],c:[1,0,1,1,0]};const f=l.lm("y ~ x + c",d);console.log(Object.keys(f).join());console.log(JSON.stringify(l.lmPredict?.(f,{x:[1],c:[0]})));
const g=l.glm("c ~ x",d,{family:"binomial"});console.log(Object.keys(g).join());
