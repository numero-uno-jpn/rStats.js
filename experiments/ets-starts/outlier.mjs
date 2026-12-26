import { makeCase } from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/cases.mjs";
import * as O from "../n9/fixed.mjs"; import * as N from "../n10/fixed.mjs"; import { writeFileSync } from "node:fs";
const w=Number(process.argv[2]), t0=Date.now(); const c0={n:0,errO:0,errN:0,diff:0,worse:0}; const still=[], fixed=[], RR=[];
const go=(R,c)=>{try{const f=R.ets(c.frames.d.y,{frequency:c.args.period,model:c.args.kind,damped:c.args.damped});return f.loglik}catch(e){return e.message}};
const ids=w===0?[192000036,192001023,193001019,193003007]:[];
for(const id of ids){const c=makeCase("ets",id);console.log(id,c.args.kind,go(O,c),go(N,c));}
for(let s=195000000+w*100000;Date.now()-t0<40000;s++){const c=makeCase("ets",s);if(c.args.kind[0]!=="M"&&c.args.kind!=="ZZZ")continue;if(c.args.kind==="ZZZ")continue;c0.n++;const a=go(O,c),b=go(N,c);if(typeof a==="string"){c0.errO++;if(typeof b==="string"){c0.errN++;still.push([s,b])}else fixed.push([s,b]);}else if(a!==b)c0.diff++;}
console.log(JSON.stringify(c0),JSON.stringify(still.slice(0,3)));
for(const [s,l] of [...(w===0?ids.map(i=>[i,go(N,makeCase("ets",i))]):[]),...fixed.slice(0,10)]){const {frames:{d:{y}},args:a}=makeCase("ets",s);RR.push(`tryCatch({y <- c(${y.join(",")}); f <- forecast::ets(ts(y,frequency=${a.period}),model="${a.kind}"${a.damped===undefined?"":`,damped=${a.damped?"TRUE":"FALSE"}`}); cat("${s} ${a.kind} js ${l} R", f$loglik, "min fitted", min(fitted(f)), "\\n")}, error=function(e) cat("${s} js ${l} R error", conditionMessage(e), "\\n"))`)}
writeFileSync(new URL(`e2-${w}.R`,import.meta.url),RR.join("\n")+"\n");
