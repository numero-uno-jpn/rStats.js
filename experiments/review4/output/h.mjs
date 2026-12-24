import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs';
export {N,O};
export const t=(f)=>{try{return f()}catch(e){return 'ERR '+e.message}};
export const both=(name,f)=>{const a=t(()=>f(N)),b=t(()=>f(O));const s=x=>typeof x==='string'?x:JSON.stringify(x);console.log('=== '+name+(s(a)===s(b)?' [same]':''));console.log(s(a));if(s(a)!==s(b))console.log('--- old\n'+s(b));};
export function rng(s){let a=s>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
