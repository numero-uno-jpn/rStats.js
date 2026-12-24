export function rng(s){let a=s*7919+13;const u=()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296||.5};return {u,z:()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307179586*u()),pick:a=>a[Math.floor(u()*a.length)]}}
// compare two nested structures, returns list of [path,a,b,rel]
export function cmp(a,b,tol,path="",out=[]){
 if(typeof a==="number"&&typeof b==="number"){ if(Object.is(a,b)||(Number.isNaN(a)&&Number.isNaN(b)))return out;const d=Math.abs(a-b);if(!(d<=tol*(1e-3+Math.max(Math.abs(a),Math.abs(b)))))out.push([path,a,b]);return out}
 if(Array.isArray(a)&&Array.isArray(b)){if(a.length!==b.length){out.push([path+".length",a.length,b.length]);return out}
  // vector-relative
  if(a.length&&typeof a[0]==="number"){const s=Math.max(...a.filter(Number.isFinite).map(Math.abs),1e-300);let w=0,wi=-1;for(let i=0;i<a.length;i++){if(Object.is(a[i],b[i])||(a[i]!==a[i]&&b[i]!==b[i]))continue;const d=Math.abs(a[i]-b[i])/s;if(!(d<=w)){w=d;wi=i;if(d!==d)w=Infinity}}if(wi>=0&&!(w<=tol))out.push([path+"["+wi+"]",a[wi],b[wi]]);return out}
  a.forEach((v,i)=>cmp(v,b[i],tol,path+"["+i+"]",out));return out}
 if(a&&b&&typeof a==="object"&&typeof b==="object"){for(const k of new Set([...Object.keys(a),...Object.keys(b)]))cmp(a[k],b[k],tol,path+"."+k,out);return out}
 if(a!==b)out.push([path,a,b]);return out}
export const attempt=(f)=>{try{return f()}catch(e){return "ERR "+e.message}};
