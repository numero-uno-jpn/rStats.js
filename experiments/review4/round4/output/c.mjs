export * as N from '../lib/new.mjs'; export * as M from '../lib/mid.mjs'; export * as O from '../lib/old.mjs';
export function rng(s){return ()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const nrm=r=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r());
export const T=f=>{const w=console.warn;console.warn=()=>{};try{return f()}catch(e){return {err:String(e.message)}}finally{console.warn=w}};
