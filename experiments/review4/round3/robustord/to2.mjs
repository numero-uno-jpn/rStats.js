import {N,run} from "./h.mjs";import {gen} from "./prof2.mjs";
const {d,o,terms,lab}=gen(+process.argv[2]);const F=N.clm("y ~ "+terms.join(" + "),d,o);for(const p of [...terms,"sca.h"]){const t=performance.now();const q=run(()=>N.clmConfint(F,{parm:[p]}));console.log(lab,p,q.e??q.v.values,q.v?.warnings,(performance.now()-t)|0)}
