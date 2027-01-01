import { caseOf } from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/cases.mjs";
import { functions } from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/functions.mjs";
import { JsEngine, REngine } from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/engines.mjs";
import { compareCase } from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/compare.mjs";
const js=new JsEngine(process.env.T+"/next.mjs"),r=new REngine({image:process.env.FUZZ_R_IMAGE,caseSeconds:15});
for(const id of process.argv.slice(2)){const c=caseOf(id),[a,b]=await Promise.all([js.run(c),r.run(c)]),v=compareCase(c,a,b);console.log("=====",id,c.args.kind,c.quirks.join(),"|",v.signature??v.status);for(const s of functions[c.fn].steps(c)){console.log(s.r.slice(0,+(process.env.N??900)));if(c.fn!=="examples")console.log(JSON.stringify(c.frames).slice(0,500));}
for(const k in {...a,...b}){const x=a[k],y=b[k];if(x?.error||y?.error)console.log("ERR js",x?.error,"R",y?.error);console.log("warn js",x?.warnings,"R",y?.warnings);for(const d of (v.diffs??[]).slice(0,6))console.log("  ",d.field,"js",d.js??d.a??x?.fields?.[d.field],"R",d.r??d.b??y?.fields?.[d.field]);}}
await js.stop();await r.stop();process.exit(0);
