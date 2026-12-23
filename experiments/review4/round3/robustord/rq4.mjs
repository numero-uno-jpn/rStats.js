const m=await import("./dbg.mjs");m.setWarningHandler?.(()=>{});
const d={"y":[8,6,6,6,5,7,9,8,9,1,9,11,7,4,5,6,4,3,8,3,6,8,3,5,7,4,8,9],"x":[4,3,4,3,1,2,4,4,2,1,4,3,1,1,0,4,0,2,2,0,1,4,0,0,4,4,3,4],"g":["b","a","c","a","a","c","a","c","a","c","b","c","c","c","c","b","c","a","a","b","c","b","a","a","b","a","b","b"]};
globalThis.DBG=(...a)=>a[0]=="found"&&console.log(JSON.stringify(a));
const q=m.rqSummary(m.rq("y ~ x + g",d,{tau:.25}),{se:"rank"});console.log(q.coefficients.map(c=>[c.term,c.estimate,c.lower,c.upper].join(" ")))
