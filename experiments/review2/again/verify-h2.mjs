import * as m from "../stage1/lib/rstats.mjs";
const x=[51,49,56,58,60],y=[53,52,55,61,59];
for(const c of [1,2,3,5,100]){m.setSeed(1);const r=m.bootTTOST(x.map(v=>v*c),y.map(v=>v*c),{eqb:5*c,paired:true});console.log("H1 unit",c,"smd CI",JSON.stringify(r.smd.confInt),"raw CI/c",JSON.stringify(r.raw?.confInt?.map(v=>+(v/c).toFixed(4))))}
