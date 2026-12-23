import {N,O,run} from "./h.mjs";import {gen} from "./prof.mjs";
{const {d,o}=gen(228);const F=N.clm("y ~ x + z",d,o);for(const b of [5,10,21.66,30,100]){const dd={...d,o9:d.h.map(v=>v*b)};console.log(228,b,[N,O].map(m=>run(()=>2*(F.logLik-m.clm("y ~ x + z",dd,{...o,scale:"~ offset(o9)"}).logLik))).map(q=>q.e??q.v).join(" "))}}
{const {d,o}=gen(255);const F=N.clm("y ~ x + z",d,o);for(const b of [5,10,20,30.7,40,60,100]){const dd={...d,o9:d.x.map(v=>v*b)};console.log(255,b,[N,O].map(m=>run(()=>2*(F.logLik-m.clm("y ~ z + offset(o9)",dd,o).logLik))).map(q=>q.e??q.v).join(" "))}}
