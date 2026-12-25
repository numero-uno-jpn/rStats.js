// node sum.mjs <file> [examples per kind] [regexp of the kind]
import { readFileSync } from "node:fs";
const [f,m=2,re="."]=process.argv.slice(2);const L=readFileSync(f,"utf8").trim().split("\n").map(JSON.parse);
const G={};for(const e of L)if(new RegExp(re).test(e.after))(G[e.after]??=[]).push(e);
const close=(a,b)=>a===b||Math.abs(a-b)<=1e-5*Math.max(Math.abs(a),Math.abs(b));
for(const [k,X] of Object.entries(G).sort((a,b)=>b[1].length-a[1].length)){const Q={};for(const e of X)for(const q of e.quirks??[])Q[q]=(Q[q]??0)+1;console.log(`## ${X.length} ${k} | ${Object.entries(Q).sort((a,b)=>b[1]-a[1]).slice(0,5).map(q=>q.join(" ")).join(", ")}`);
 for(const e of X.slice(0,+m)){const fr=Object.values(e.frames)[0],n=Array.isArray(fr)?fr.length:Object.values(fr??{})[0]?.length;let s=`  ${e.seed} n${n} ${JSON.stringify(e.args).slice(0,230)} [${(e.quirks??[]).join()}]`;
  for(const st of new Set([...Object.keys(e.js),...Object.keys(e.r)])){const a=e.js[st]??{},b=e.r[st]??{};const er=[a.error&&"js ERR "+a.error.slice(0,90),b.error&&"R ERR "+b.error.slice(0,90),b.warnings?.length&&"R warn "+b.warnings.join("/").slice(0,110),a.warnings?.length&&"js warn "+a.warnings.join("/").slice(0,110)].filter(Boolean).join("; ");
   const d=[...new Set([...Object.keys(a.fields??{}),...Object.keys(b.fields??{})])].filter(q=>!close(+(a.fields?.[q]==="NaN"?NaN:a.fields?.[q]),+(b.fields?.[q]==="NaN"?NaN:b.fields?.[q]))&&!(a.fields?.[q]===b.fields?.[q]));
   if(er||d.length)s+=`\n     ${st}: ${er} ${a.fields&&b.fields?d.slice(0,5).map(q=>`${q} ${a.fields[q]} / ${b.fields[q]}`).join("; ")+(d.length>5?` (+${d.length-5})`:""):""}`;}
  console.log(s);}}
