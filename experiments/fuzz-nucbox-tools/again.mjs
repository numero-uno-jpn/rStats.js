// the seeds of big/ of one function whose answer changed, again: node again.mjs <lib> <fn> <part> <parts>; the answers of R are those kept
import fs from "node:fs";import {homedir} from "node:os";const src=`${homedir()}/repos/rstats-fuzz-more/src`;
const {makeCase}=await import(`${src}/cases.mjs`),{compareCase}=await import(`${src}/compare.mjs`),{JsEngine}=await import(`${src}/engines.mjs`);
const [lib,fn,part,parts]=process.argv.slice(2);const js=new JsEngine(lib);let i=0;
const rev=(k,v)=>v==="NaN"&&k!=="g"?NaN:v==="Infinity"?Infinity:v==="-Infinity"?-Infinity:v;
for(const f of fs.readdirSync("big").filter(f=>/jsonl$/.test(f)).sort())for(const l of fs.readFileSync("big/"+f,"utf8").split("\n")){if(!l.startsWith(`{"fn":"${fn}"`)||i++%+parts!==+part)continue;const e=JSON.parse(l,rev);const c=makeCase(fn,e.seed),n=await js.run(c);const z=compareCase(c,n,e.r);const cl=(s)=>s==="agrees"?"agrees":/^known/.test(s)?"known":/^(both-error|not-comparable)/.test(s)?s:"DIFF";const w=z.status!=="compared"?z.status:z.signature??(z.known.length?"known "+z.known.join():"agrees");console.log(`${cl(e.was)} => ${cl(e.is)} => ${cl(w)}${cl(w)==="DIFF"?" #"+e.seed:""}`);}
process.exit(0);
