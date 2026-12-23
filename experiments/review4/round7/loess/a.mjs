import {old,nw,seed,u,z,gens} from "./lib.mjs";
seed(+process.argv[2]||7);const T={};const t0=Date.now();const ex=[];
while(Date.now()-t0<50000){for(const g in gens)for(const n of [5,8,12,20,40,100]){const span=[.1,.2,.3,.5,.667,.75,1,1.5,2][Math.floor(9*u())],degree=Math.floor(3*u()),family=u()<.5?"gaussian":"symmetric",wt=u()<.3;
const x=gens[g](n),y=x.map(v=>50+Math.sin(v)+z()),o={span,degree,family};if(wt)o.weights=x.map(()=>.2+u());
let a,b,ea,eb;try{a=old.loess(x,y,o)}catch(e){ea=e.message}try{b=nw.loess(x,y,o)}catch(e){eb=e.message}
const K=g+" "+(span<.3?"small":"norm");const t=T[K]??={c:0,err:0,sw:0,unc:0,nan:0,dif:0,max:0,stat:0};t.c++;if(ea||eb){if(ea!==eb){t.err++;ex.push([K,n,ea,eb])}continue}
const R=Math.max(...y)-Math.min(...y);if(b.warnings.length>new Set(b.warnings).size)console.log("dup");
if(b.warnings.some(s=>/unstable/.test(s)))t.sw++;if((b.surface==="direct")!==b.warnings.some(s=>/unstable/.test(s))&&new Set(x).size>1)console.log("surface/warn",K,n);if(b.warnings.some(s=>/uncertain/.test(s)))t.unc++;if(b.fitted.some(v=>v!==v))t.nan++;
const d=Math.max(...a.fitted.map((v,i)=>Math.abs(v-b.fitted[i])))/R;if(!(d<1e-6)){t.dif++;t.max=Math.max(t.max,d)}
else if(!(Math.abs(a.traceHat-b.traceHat)<1e-6&&Math.abs(a.enp-b.enp)<1e-6&&Math.abs(a.oneDelta-b.oneDelta)<1e-6&&Math.abs(a.twoDelta-b.twoDelta)<1e-5&&(Math.abs(a.s-b.s)<1e-6*(1+a.s)||a.oneDelta<1e-6)))t.stat++,ex.length<12&&ex.push([K,n,JSON.stringify(o).slice(0,60),a.s,b.s,a.oneDelta,b.oneDelta,a.enp,b.enp])
}}
console.table(T);console.log(ex.slice(0,14));
