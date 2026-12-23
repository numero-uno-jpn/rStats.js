import * as m from "../stage1/lib/rstats.mjs";
for(const d of [100,1e6,1e34,1e36,1e40,Infinity])console.log("pf(.8,"+d+",60)",m.pf(.8,d,60),"qf(.3)",m.qf(.3,d,60));
