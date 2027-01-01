import {createRequire} from "node:module";
const F="/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/";const{caseOf}=await import(F+"cases.mjs"),{functions}=await import(F+"functions.mjs");
for(const id of process.argv.slice(2)){const c=caseOf(id);console.log("==",id,c.args.kind);for(const s of functions[c.fn].steps(c))console.log(" JS",s.js.slice(0,1100),"\n R ",s.r.slice(0,1100))}
