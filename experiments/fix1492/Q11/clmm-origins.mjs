// node clmm-origins.mjs <bundle> [from] [to] [bundle to compare]: clmm with a random slope at three origins of x; the maximum is the same model's
import {rng} from "./gen.mjs";const N=await import(process.argv[2]),B=process.argv[5]?await import(process.argv[5]):undefined;N.setWarningHandler(()=>{});B?.setWarningHandler(()=>{});
let bad=0,n=0,ms=0,msB=0,bound=0,mx=0,bits=0,ord=0,better=0,worse=0;const t0=Date.now();
for(let s=+(process.argv[3]??1);s<=+(process.argv[4]??60)&&Date.now()-t0<85000;s++){const r=rng(s+700),ng=r.int(8,20),per=r.int(5,10),k=ng*per;const id=Array.from({length:k},(_,i)=>"s"+(100+i%ng)),b0=Array.from({length:ng},()=>r.z()),b1=b0.map(()=>r.z()*.5);
const X=id.map(()=>r.int(0,30)/10),z=X.map(()=>r.z()),g=X.map(()=>r.pick(["a","b","c"]));const w=X.map(()=>r.pick([1,2]));
const y=X.map((v,i)=>{const u=r.u();const e=1.2*v-.2*v*v+.4*z[i]+b0[i%ng]+b1[i%ng]*(v-1.5)+(g[i]=="b"?.5:0)+Math.log(u/(1-u));return "L"+(1+[0,1.3].filter(c=>e>c).length)});
const fx=r.pick(["x","x + I(x^2)","x * g","x + g","x * z","0 + x","0 + g + x"]);r.pick([1,2,3,4]);
const f=`y ~ ${fx} + (x | id)`,o={link:r.pick(["logit","probit"]),threshold:r.pick(["flexible","equidistant"])};if(r.u()<.3)o.weights="w";const L=[];let wn="";
for(const o0 of [0,-1.5,1990]){const d={y,x:X.map(v=>o0+v),z,g,id,w};const t=performance.now();let F;try{F=N.clmm(f,d,o)}catch(e){L.push(NaN);continue}const e=performance.now()-t;ms+=e;mx=Math.max(mx,e);L.push(F.logLik);if(F.warnings.length)wn+="*";else wn+=".";
if(B){const t=performance.now();const G=B.clmm(f,d,o);msB+=performance.now()-t;if(!G.warnings.length){ord++;if(JSON.stringify([G.logLik,G.coefficients,G.stDev])===JSON.stringify([F.logLik,F.coefficients,F.stDev]))bits++;else console.log("BITS",s,o0,G.logLik,F.logLik)}if(F.logLik>G.logLik+1e-6)better++;if(F.logLik<G.logLik-1e-6){worse++;console.log("WORSE",s,o0,G.logLik,F.logLik)}}}
n++;if(wn.includes("*"))bound++;if(!(Math.max(...L)-Math.min(...L)<1e-5)){bad++;console.log(s,f,o.link,"n"+k,wn,L.map(v=>v.toFixed(5)).join(" "))}}
console.log({sets:n,differ:bad,bound,ms:ms|0,"ms a fit":ms/n/3|0,max:mx|0,before:msB/n/3|0,ordinary:ord,"same bits":bits,better,worse});
