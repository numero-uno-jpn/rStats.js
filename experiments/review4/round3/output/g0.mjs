import {N,M,O} from "./common.mjs";
for(const e of [-1e20,-3e21,-1e18,-1.5e20])for(const [k,m] of [["new",N],["mid",M],["old",O]]){const q=m.qf(e,1e19,1e12,{logP:true});console.log(e,k,q,m.pf(q,1e19,1e12,{logP:true}))}
for(const q of [1e-14,1e-15,1e-16,1e-17,1e-20])console.log(q,N.pf(q,1e19,1e12,{logP:true}),M.pf(q,1e19,1e12,{logP:true}),O.pf(q,1e19,1e12,{logP:true}))
