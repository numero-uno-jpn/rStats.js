import {N,O} from './h.mjs';import fs from 'fs';
const J=N.localeJa();const newb=fs.readFileSync('../lib/new.mjs','utf8'),oldb=fs.readFileSync('../lib/old.mjs','utf8');
const re=/(?:warnings|warn|notes|w)\w*\.(?:push|add)\((["`])((?:\\.|(?!\1).)*)\1/g;const seen=new Set();let tot=0;
for(const m of newb.matchAll(re)){let s=m[2].replace(/\$\{[^}]*\}/g,'3');try{s=JSON.parse('"'+s.replace(/\\`/g,'`').replace(/(?<!\\)"/g,'\\"')+'"')}catch{}
 if(seen.has(s))continue;seen.add(s);tot++;if(N.translateWarning(s,J)===s)console.log((oldb.includes(m[2])?'old ':'NEW ')+s.slice(0,200));}
console.log(tot);
