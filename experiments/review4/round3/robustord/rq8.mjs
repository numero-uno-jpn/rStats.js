import {rng,run} from "./h.mjs";import fs from "fs";
let s=fs.readFileSync("force.mjs","utf8");
s=s.replace("const t2 = score(next.basis, next.positive, next.a);","const t2 = score(next.basis, next.positive, next.a);globalThis.EV?.(at2*size*1,next0*size,state.t,t2,k3,kept!==undefined,state.basis.join());");fs.writeFileSync("force2.mjs",s);
const m=await import("./force2.mjs");m.setWarningHandler?.(()=>{});
const src=fs.readFileSync("rq5.mjs","utf8");const d=eval("("+src.match(/const d=(\{.*?\});/)[1]+")");
globalThis.FORCE=true;let ev=[];globalThis.EV=(...a)=>ev.push(a.map(v=>typeof v=="number"?+v.toFixed(5):v).join("|"));let c=0;
globalThis.DBG=(f)=>{c++;if(c===7)console.log(f.join(" "),"\n"+ev.join("\n"));ev=[]};
const f=m.rq("y ~ x + g",d,{tau:.25});m.rqSummary(f,{se:"rank"});
const r=rng(3);c=0;console.log("noisy");m.rqSummary(m.rq("y ~ x + g",{...d,y:d.y.map(v=>v+1e-3*r.u())},{tau:.25}),{se:"rank"});
