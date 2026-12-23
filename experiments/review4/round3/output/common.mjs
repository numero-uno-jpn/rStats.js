import * as N from "../lib/new.mjs"; import * as M from "../lib/mid.mjs"; import * as O from "../lib/old.mjs";
for (const m of [N,M,O]) m.setWarningHandler?.(()=>{});
export const L={new:N,mid:M,old:O}; export {N,M,O};
export const js=(v)=>JSON.stringify(v,(k,x)=>typeof x==="number"&&!Number.isFinite(x)?String(x):ArrayBuffer.isView(x)?Array.from(x):x);
export const t=(f)=>{try{return f()}catch(e){return "ERR "+e.message.slice(0,150)}};
let s=12345;export const u=()=>(s=(s*48271)%2147483647)/2147483647;export const z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307179586*u());
export const seed=(k)=>{s=k};
export const short=(v,n=260)=>{const q=typeof v==="string"?v:js(v);return q===undefined?"undefined":q.length>n?q.slice(0,n)+"…":q};
