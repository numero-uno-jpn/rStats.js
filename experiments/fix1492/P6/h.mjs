export function rng(seed){let a=seed>>>0;const u=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296};
 const n=()=>Math.sqrt(-2*Math.log(1-u()))*Math.cos(2*Math.PI*u());return{u,n,i:(a,b)=>a+Math.floor(u()*(b-a+1))}}
export const tr=(f)=>{try{return f()}catch(e){return 'ERR '+e.name+': '+e.message.slice(0,140)}};
