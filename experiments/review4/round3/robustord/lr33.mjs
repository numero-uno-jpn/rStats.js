import {N,O,M,run} from "./h.mjs";import {gen} from "./prof2.mjs";
for(const s of [18,33,91]){const {d,o,terms,lab}=gen(s);const F=N.clm("y ~ x",d,o);const lr=b=>2*(F.logLik-N.clm("y ~ offset(o9)",{...d,o9:d.x.map(v=>v*b)},o).logLik);
let lo=F.beta.x??F.beta[0],hi=lo;while(lr(lo)<3.8414588)lo-=.3;for(let i=0;i<45;i++){const m=(lo+hi)/2;lr(m)<3.841458820694124?hi=m:lo=m}
console.log(lab,"est",F.beta.x??F.beta,"true lower",lo,"lr",lr(lo),s==33?"at new limit "+lr(0.0016747764311518427):"");const G=O.clmConfint(O.clm("y ~ x",d,o));console.log("old",JSON.stringify(G.values))}
