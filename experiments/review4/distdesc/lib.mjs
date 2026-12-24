export function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
export const rd=(a,b)=>a===b||Number.isNaN(a)&&Number.isNaN(b)?0:!isFinite(a)||!isFinite(b)?Infinity:Math.abs(a-b)/Math.max(Math.abs(a),Math.abs(b));
