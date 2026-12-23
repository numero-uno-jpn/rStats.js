import * as N from "../lib/new.mjs"; import * as O from "../lib/old.mjs"; export {N,O};
export function rng(seed){let a=seed>>>0;const u=()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296};
 const n=()=>Math.sqrt(-2*Math.log(u()+1e-300))*Math.cos(2*Math.PI*u());return{u,n,i:(k)=>Math.floor(u()*k)}}
export const T=(f)=>{try{return f()}catch(e){return {err:(e.name+": "+e.message).slice(0,110)}}};
export const rel=(a,b,s=0)=>Math.abs(a-b)/Math.max(1e-300,Math.abs(a),Math.abs(b),s);
export const maxrel=(a,b,s=0)=>{const x=[a].flat(5),y=[b].flat(5);if(x.length!==y.length)return Infinity;let m=0;x.forEach((v,i)=>{const w=y[i];if(typeof v==='number'){if(Number.isNaN(v)&&Number.isNaN(w))return;const r=v===w?0:rel(v,w,s);m=Math.max(m,Number.isNaN(r)?Infinity:r)}});return m};
