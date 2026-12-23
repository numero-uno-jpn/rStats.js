import {readFileSync,readdirSync} from "node:fs"; const L=new URL("../../stage1/lib/",import.meta.url);
let m=await import(L+"rstats.mjs"); if(!m.readXpt) for(const f of readdirSync(new URL("../io/",import.meta.url)).filter(f=>/\.mjs$/.test(f)&&!/^t|^p/.test(f))){try{const q=await import("../io/"+f);if(q.readXpt){m=q;break}}catch{}}
const b=readFileSync("/Users/umetaninaoyuki/repos/EMUYN/rStats.js/test/fixtures/io/haven/basic-v5.xpt");
for(const [k,v] of [["one",b],["two",Buffer.concat([b,b.subarray(240)])]]){const r=m.readXpt(v,{encoding:"windows-1252"});console.log(k,r.nrow,JSON.stringify(r.data?.int??Object.values(r.data)[0]).slice(0,160),r.warnings)}
const p=readdirSync(new URL("../io/",import.meta.url)).find(f=>f==="lead.sav");if(p){const r=m.readSav(readFileSync(new URL("../io/lead.sav",import.meta.url)));console.log(JSON.stringify(r).slice(0,500))}
