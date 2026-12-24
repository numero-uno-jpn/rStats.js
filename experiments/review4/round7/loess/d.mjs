import {old,mid,nw,ref,dot} from "./lib.mjs";import {readFileSync} from "fs";
const c=JSON.parse(readFileSync("b.json"));
for(const k in c){if(!k.startsWith("gaussian")||!k.includes("farther"))continue;for(const e of c[k])if(e.d>.02){const o={span:e.span,degree:e.degree};
const F=[old,mid,nw].map(m=>m.loess(e.x,e.y,o));const w=e.x.map(()=>1);
console.log(e.g,e.n,JSON.stringify(o),"traces",F.map(f=>f.traceHat),"n40=",e.x.filter(v=>v===40).length);
const U=[...new Set(e.x)].sort((a,b)=>a-b);for(const v of U){const i=e.x.indexOf(v);if(Math.abs(F[0].fitted[i]-F[2].fitted[i])>1e-3)console.log(v,"cnt",e.x.filter(t=>t===v).length,F.map(f=>f.fitted[i].toFixed(3)).join(" "),"ref",dot(ref(e.x,v,e.span,e.degree,w),e.y).toFixed(3))}
for(const [i,V] of F[2].loessState.vertices.v.entries()){const cen=F[2].loessState.centre[0];const p=F.map(f=>f.loessState.vertices.ops[i]);const inf={};const r=dot(ref(e.x,V+cen,e.span,e.degree,w,inf),e.y);console.log(" vertex",(V+cen).toFixed(3),"val",p.map(q=>q?dot(q.value,e.y).toFixed(3):"").join(" "),"slope",p.map(q=>dot(q.slope,e.y).toFixed(3)).join(" "),"ref",r.toFixed(3),"deg",inf.deg)}
}}
