// N = the library with P4 bundled, O = the one before (esbuild src/index.ts --bundle --format=esm)
export * as N from './new.mjs'; export * as O from './old.mjs';
export function rng(s){return ()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const norm=r=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r());
export function diff(a,b,tol=1e-6,path='',out=[],skip=/iter|dataUsage|warnings|state|Info|Inputs|Frame|Data$|varUnits/i){
 if(skip.test(path.split('.').pop()))return out;
 if(typeof a==='number'&&typeof b==='number'){ if(Object.is(a,b)||a===b||(Number.isNaN(a)&&Number.isNaN(b)))return out; const d=Math.abs(a-b)/Math.max(1e-3,Math.abs(a),Math.abs(b)); if(!(d<=tol))out.push([path,a,b]);return out}
 if(a&&b&&typeof a==='object'&&typeof b==='object'){ const ks=new Set([...Object.keys(a),...Object.keys(b)]); for(const k of ks){ if(!(k in a)||!(k in b)){ if(!skip.test(k)&&!Array.isArray(a)) out.push([path+'.'+k,k in a?'A only':'', k in b?'B only':'']); else if(Array.isArray(a)) out.push([path+'.'+k,a[k],b[k]]); continue} diff(a[k],b[k],tol,path+'.'+k,out,skip)} return out}
 if(a!==b&&typeof a!=='function')out.push([path,a,b]);return out}
export const T=f=>{try{return f()}catch(e){return {error:String(e.message).slice(0,110)}}}
export function data(r,n,{ties=false,far=0,unit=1}={}){const d={time:[],status:[],start:[],x:[],z:[],g:[],s:[],w:[],id:[],wf:[]};
 for(let i=0;i<n;i++){const x=norm(r),z=r()<.5?0:1,g='abc'[Math.floor(r()*3)],s=r()<.5?'u':'v';let t=-Math.log(1-r())*Math.exp(-.5*x-.4*z)*10;t=ties?Math.ceil(t):Math.round(t*1000)/1000+.001;const c=r()*20+1;const st=t<=c?1:0;const tt=ties?Math.ceil(Math.min(t,c)):Math.min(t,c);
 d.time.push(tt);d.status.push(st);d.start.push(ties?Math.max(0,tt-1-Math.floor(r()*4)):tt*r()*.6);d.x.push(x*unit+far);d.z.push(z);d.g.push(g);d.s.push(s);d.w.push(1+Math.floor(r()*3));d.wf.push(.3+r()*2);d.id.push(Math.floor(i/2)+1)}return d}
