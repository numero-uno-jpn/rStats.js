export * as N from "../lib/new.mjs"; export * as O from "../lib/old.mjs";
let s=12345; export const seed=v=>{s=v}; export const u=()=>{s=(s*1103515245+12345)%2147483648; return s/2147483648};
export const nrm=()=>Math.sqrt(-2*Math.log(u()+1e-12))*Math.cos(2*Math.PI*u());
export const pick=a=>a[Math.floor(u()*a.length)];
export const t=(f)=>{try{return f()}catch(e){return e.constructor.name+": "+e.message}};
export const j=v=>JSON.stringify(v,(k,x)=>typeof x==="number"?(Number.isFinite(x)?+x.toPrecision(8):String(x)):x);
export const close=(a,b,tol=1e-7)=>{ if(Array.isArray(a)&&Array.isArray(b)) return a.length===b.length&&a.every((v,i)=>close(v,b[i],tol)); if(typeof a!=="number"||typeof b!=="number") return a===b; return Object.is(a,b)||(Number.isNaN(a)&&Number.isNaN(b))||a===b||Math.abs(a-b)<=tol*Math.max(Math.abs(a),Math.abs(b),1e-300)||Math.abs(a-b)<1e-12};
export const cmp=(label,f,L)=>{const a=t(()=>f(L.N)),b=t(()=>f(L.O)); console.log(label,"\n  new",(j(a)??"").slice(0,400),"\n  old",(j(b)??"").slice(0,400))};
