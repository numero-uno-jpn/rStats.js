import {L} from "./h.mjs";import fs from "fs";
const m=L.new;const src=fs.readFileSync("../lib/src/format/warningCatalog.ts","utf8");
const body=src.slice(src.indexOf("export const warningTemplates = {"),src.indexOf("} as const;",src.indexOf("export const warningTemplates")));
const T=Object.entries((0,eval)("({"+body.slice(body.indexOf("{")+1)+"})"));console.log(T.length);
const pats=src.slice(src.indexOf("const warningPatterns"));
const locs={ja:m.localeJa(),de:m.localeDe(),es:m.localeEs(),fr:m.localeFr(),ko:m.localeKo(),pt:m.localePt(),zh:m.localeZh()};
const val={};let seq=0;
let un=0,bad=0;const listed=process.argv[2];
for(const [id,t] of T){const ph=[...t.matchAll(/\{(\w+)\}/g)].map(x=>x[1]);
 // the pattern's placeholder kinds
 const line=pats.split("\n").find(l=>l.includes(`id: "${id}"`));const kinds=Object.fromEntries([...(line??"").matchAll(/name: "(\w+)", kind: "([\w-]+)"/g)].map(x=>[x[1],x[2]]));
 let k=3;const vals={};for(const p of ph)vals[p]??=(k+=4,{integer:String(k),"numeric-text":k+".5",identifier:"grp"+k,list:`'a${k}', 'b${k}'`,text:"text"+k,warning:"NaNs produced"}[kinds[p]]??String(k));
 const msg=t.replace(/\{(\w+)\}/g,(_,p)=>vals[p]);
 for(const [l,lo] of Object.entries(locs)){const q=m.translateWarning(msg,lo);if(q===msg){un++;if(un<25)console.log("UNTRANSLATED",l,id,msg.slice(0,100));continue}
  const miss=Object.entries(vals).filter(([p,v])=>kinds[p]!=="warning"&&!q.includes(v));if(miss.length||/\{\w+\}/.test(q)||/undefined/.test(q)){bad++;if(bad<25)console.log("BAD",l,id,JSON.stringify(miss),q.slice(0,200))}
  if(listed&&id.match(listed)&&/ja|de|ko/.test(l))console.log(l,id,"=>",q)}}
console.log({un,bad});
