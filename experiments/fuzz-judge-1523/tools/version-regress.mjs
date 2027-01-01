// every function of the fuzzing: the same cases in 1.52.2 and in the present code; lists what changed. No R.
import { makeCase } from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/cases.mjs";
import { JsEngine } from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/engines.mjs";
import { functions } from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/functions.mjs";
import { writeFileSync } from "node:fs";
const T=process.env.T,lane=Number(process.argv[2]),lanes=Number(process.argv[3]),end=Date.now()+Number(process.argv[4])*60000;
const a=new JsEngine(T+"/old1522.mjs"),b=new JsEngine(T+"/b11/fixed.mjs"),fns=Object.keys(functions),t={};let n=0,failed=0;
const strip=(r)=>JSON.stringify(r,(k,v)=>/^(ms|time|seconds|elapsed)$/i.test(k)?undefined:v);
const save=()=>writeFileSync(`${T}/regress-${lane}.json`,JSON.stringify({n,failed,done:Date.now()>=end,t},null,1));
for(let i=lane;Date.now()<end;i+=lanes){for(const fn of fns){if(Date.now()>=end)break;
  const reps=fn==="examples"?40:fn==="tables"||fn==="numeric"||fn==="tests"?6:1;
  for(let h=0;h<reps;h++){let c;try{c=makeCase(fn,13000000000+i*100+h,(i+h)%2===0)}catch{failed++;continue}
    const k=fn+"("+(c.args?.kind??c.args?.fn??"")+")",q=(t[k]??={n:0,different:0,ids:[]});
    try{const [x,y]=await Promise.all([a.run(c),b.run(c)]);n++;q.n++;if(strip(x)!==strip(y)){q.different++;if(q.ids.length<6)q.ids.push(`${fn}#${13000000000+i*100+h}${(i+h)%2===0?"p":""}`)}}catch{failed++}}}
  save()}
save();process.exit(0);
