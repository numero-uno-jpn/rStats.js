import * as N from "../lib/new.mjs"; import * as O from "../lib/old.mjs";
export {N,O};
export function rng(s){let a=s>>>0;const u=()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};u.n=()=>Math.sqrt(-2*Math.log(1-u()))*Math.cos(2*Math.PI*u());u.i=k=>Math.floor(u()*k);return u}
export const T=f=>{try{return f()}catch(e){return "ERR "+e.constructor.name+": "+e.message.slice(0,230)}};
export const rel=(a,b)=>Math.abs(a-b)/Math.max(Math.abs(a),Math.abs(b),1e-300);
export const show=(...a)=>console.log(...a.map(x=>typeof x==="string"?x:JSON.stringify(x)));
