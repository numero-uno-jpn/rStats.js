import { createHash } from "node:crypto"; import { readFileSync, writeFileSync } from "node:fs"; import {resolve} from "node:path";
const F="/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/";
const {forR, makeCase, scripts}=await import(F+"src/cases.mjs"); const {JsEngine}=await import(F+"src/engines.mjs"); const {compareCase}=await import(F+"src/compare.mjs");
const code=["r/serve.R","r/extract.R"].map(f=>readFileSync(F+f,"utf8")).join("");
const rev=(k,v)=>v==="NaN"?NaN:v==="Inf"?Infinity:v==="-Inf"?-Infinity:v;
const want=process.argv.slice(3), out=process.argv[2];
const ids=[]; for(const w of want){ if(w.endsWith('.json')){const s=JSON.parse(readFileSync(w,'utf8'));for(const fn in s.functions)for(const k in s.functions[fn].found)ids.push([fn,+k,s.functions[fn].found[k]])} else {const [a,b]=w.split('#');ids.push([a,+b,''])}}
const maps={}; const get=(c)=>{ if(!maps[c.fn]){maps[c.fn]=new Map();for(const l of readFileSync(F+`out/r5k/${c.fn}.jsonl`,'utf8').split('\n'))if(l){const e=l.slice(8,24);maps[c.fn].set(e,l)}} const key=createHash("sha256").update(code+forR(c)).digest("hex").slice(0,16); const l=maps[c.fn].get(key); return l?JSON.parse(l,rev).steps:null};
const A=new JsEngine(resolve(F+"lib/now.mjs")),B=new JsEngine(resolve(F+"lib/released.mjs")); const res=[];
const f=v=>typeof v==='number'?+v.toPrecision(8):v;
for(const [fn,seed,sig] of ids){const c=makeCase(fn,seed),r=get(c),x=await A.run(c),y=await B.run(c); let q={diffs:[]},p={diffs:[]}; if(r){q=compareCase(c,x,r);p=compareCase(c,y,r)}
 const d=(q.diffs??[]).slice(0,8).map(e=>`${e.step}.${e.field}:${f(e.js)}|${f(e.r)}|rel ${f(y[e.step]?.fields?.[e.field]??y[e.step]?.error??y.case?.error)}`);
 res.push({c,r,now:x,rel:y}); console.log(`${c.id} n=${Object.values(c.frames)[0].y?.length??Object.values(c.frames)[0].time?.length} ${JSON.stringify(c.args)} [${c.quirks}] cache=${!!r} nd=${q.diffs?.length} relnd=${p.diffs?.length}\n   ${d.join('\n   ')}`)}
await A.stop();await B.stop(); writeFileSync(out,JSON.stringify(res,(k,e)=>typeof e==="number"&&!Number.isFinite(e)?String(e):e));
