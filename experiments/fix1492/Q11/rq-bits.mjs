// node rq-bits.mjs <bundle before> <bundle now>: rq and its consumers on ordinary data and on tied data: which numbers differ
import {rng} from "./gen.mjs";const [B,N]=[await import(process.argv[2]),await import(process.argv[3])];for(const m of [B,N])m.setWarningHandler(()=>{});
const C={};const add=k=>C[k]=(C[k]??0)+1;const t0=Date.now();
for(let s=1;s<=150&&Date.now()-t0<80000;s++)for(const kind of ["continuous","tied"]){const r=rng(s+900),n=r.int(15,70),t=kind=="tied";const x=Array.from({length:n},()=>t?r.int(0,6):10+3*r.z()),z=x.map(()=>t?r.int(1,4):r.z()),g=x.map(()=>r.pick(["a","b","c"])),y=x.map((v,i)=>{const q=3+.5*v+.3*z[i]+2*r.z();return t?Math.round(q):q});
const f=r.pick(["y ~ x + z","y ~ x + I(x^2)","y ~ x * z","y ~ x + g"]),tau=r.pick([.1,.25,.5,.75,.37]),d={x,y,z,g};
const all=m=>{const F=m.rq(f,d,{tau}),o={fit:F.coefficients,resid:F.residuals};for(const se of ["nid","ker","rank","iid"])try{o[se]=m.rqSummary(F,{se}).coefficients}catch(e){o[se]=e.message}
try{o.pi=m.rqPredictInterval(F,{x:[x[0]],z:[z[0]],g:[g[0]]},{interval:"confidence"})}catch(e){o.pi=e.message}try{o.anova=m.rqAnova(F,m.rq("y ~ x",d,{tau}))}catch(e){o.anova=e.message}try{o.multi=m.rqAnova(m.rq(f,d,{tau:[.25,.5,.75]}))}catch(e){o.multi=e.message}return o};
const a=all(B),b=all(N);if(Array.isArray(a.rank)&&Array.isArray(b.rank))a.rank.forEach((c,j)=>["lower","upper"].forEach(q=>{const u=c[q],v=b.rank[j][q],e=u===v?0:Math.abs(u-v)/(1+Math.abs(u));add(kind+" rank limits "+(e===0?"same":e<1e-9?"to 1e-9":e<1e-5?"to 1e-5":"other"))}));else add(kind+" rank "+(a.rank.slice?.(0,40))+" / "+(typeof b.rank=="string"?b.rank:"ok"));for(const k of Object.keys(a))add(kind+" "+k+(JSON.stringify(a[k])===JSON.stringify(b[k])?" same":" DIFFERENT"))}
console.log(C,Date.now()-t0+" ms");
