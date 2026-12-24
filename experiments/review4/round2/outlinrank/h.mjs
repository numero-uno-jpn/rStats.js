const load=async f=>{const m=await import("../lib/"+f+".mjs");m.setWarningHandler?.(()=>{});return m};
export const L={new:await load("new"),mid:await load("mid"),old:await load("old")};
export const run=(f)=>{try{return f()}catch(e){return "ERR "+e.message}};
export function rng(s){return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
export const norm=r=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r());
export const J=(x)=>JSON.stringify(x,(k,v)=>typeof v==="number"?(Number.isFinite(v)?+v.toPrecision(7):String(v)):ArrayBuffer.isView(v)?Array.from(v):v);
export const strip=x=>{if(x&&typeof x==="object"&&!Array.isArray(x)){const o={...x};delete o.dataUsage;delete o.model;delete o.data;delete o.call;return o}return x};
export const S=(x,n=300)=>{const s=typeof x==="string"?x:J(strip(x));return s===undefined?"undefined":s.length>n?s.slice(0,n)+"…":s};
