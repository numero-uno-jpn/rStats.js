import * as R from '../../stage1/lib/rstats.mjs'; import {readFileSync,readdirSync} from 'node:fs';
import {xpt,member} from './xpt.mjs';
for(const d of ['ja','haven']){const p='../../stage1/lib/test/fixtures/io/'+d+'/';for(const f of readdirSync(p).filter(f=>f.endsWith('.sas7bdat'))){try{const b=readFileSync(p+f);const r=R.readSas(b),s=R.readSas(b,{skip:1,nMax:2,colSelect:[r.variables.at(-1)?.name]});const k=r.variables.at(-1).name;console.log(f,r.nrow,r.encoding,JSON.stringify(s.data[k])===JSON.stringify(r.data[k].slice(1,3)))}catch(e){console.log(f,e.message.slice(0,90))}}}
