import {L,run,rng,norm,J,S,strip} from "./h.mjs";
const n=+process.argv[2];const r=rng(5);const x=Array.from({length:n},()=>50+8*norm(r)),y=Array.from({length:n},()=>50+10*norm(r));
for(const v of process.argv.slice(3)){let t=Date.now();const q=run(()=>L[v].ansariTest(x,y,{confInt:true}));const mb=process.memoryUsage().rss/1e6|0;console.log(n,v,Date.now()-t,"ms",mb,"MB",typeof q==="string"?q:S([q.estimate,q.confInt,q.pValue,q.warnings]))}
