import * as m from "../../stage1/lib/rstats.mjs";
const f=m.rma([.1,.5,.9,.3,1.4],[.04,.09,.05,.02,.1],{method:"EE"});console.log("fit I2",f.I2,"H2",f.H2,JSON.stringify(m.confintRma(f)).slice(0,500));
