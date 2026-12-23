import * as R from './h.mjs';import fs from 'fs';
const d=JSON.parse(fs.readFileSync(new URL('./glmer91.json',import.meta.url)));
for(const s of [1,0.1,0.001]){const q=R.glmer('y ~ x + (z|g)',{...d,z:d.z.map(v=>v*s)},{family:'inverse.gaussian',link:'log',weights:d.w,offset:d.o});console.log(s,q.logLik,q.theta,q.fixef,q.singular,q.warnings,q.messages);}
