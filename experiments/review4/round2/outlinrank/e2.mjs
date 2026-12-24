import {L} from "./h.mjs";import fs from "fs";const m=L.new,ja=m.localeJa();const N=[];
for(const l of fs.readFileSync("warnlits.txt","utf8").split("\n")){if(!l)continue;let ok=false,msg;for(const f of ["3","'a'","a","x","1.5"]){msg=l.startsWith("`")?l.slice(1,-1).replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g,f).replace(/\\`/g,"`"):(()=>{try{return (0,eval)(l)}catch{return l}})();msg=msg.replace(/\\n/g,"\n");if(m.translateWarning(msg,ja)!==msg){ok=true;break}}if(!ok)N.push(l)}
console.log(N.length);console.log(N.map(s=>s.slice(0,230)).join("\n"));
