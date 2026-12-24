import {parentPort as P} from "worker_threads";import {N,M,O,rng,run} from "./h.mjs";
export const gen=(s)=>{const r=rng(s),n=r.int(40,150);
const x=Array.from({length:n},()=>r.z()),z=x.map(()=>r.u()*4),h=x.map(()=>r.pick([0,1])),w=x.map(()=>r.pick([1,2,3]));
const K=r.pick([3,4,5]);const y=x.map((v,i)=>{const u=r.u();const e=v*.8+.3*z[i]+.5*h[i]+(h[i]?1:.7)*Math.log(u/(1-u));return "L"+(1+[-1.2,0,1.2,2.2].slice(0,K-1).filter(c=>e>c).length)});
const terms=r.pick([["x"],["x","z"],["x","h"],["x","z","h"]]);const o={link:r.pick(["logit","probit","cloglog","loglog","cauchit"]),threshold:r.pick(["flexible","flexible","symmetric","symmetric2","equidistant"])};
if(r.u()<.3)o.weights="w";let sc=null;if(r.u()<.5){sc=r.pick(["h","z"]);o.scale="~ "+sc}if(r.u()<.4){const q=["h","z"].filter(q=>!terms.includes(q));if(q.length)o.nominal="~ "+r.pick(q)}
return {d:{y,x,z,h,w},terms,o,sc,r,lab:`${s} y ~ ${terms.join(" + ")} ${JSON.stringify(o)} n${n} K${K}`}};
P?.on("message",s=>{const {d,terms,o,sc,lab}=gen(s);const c={};const C=k=>c[k]=(c[k]??0)+1;const f="y ~ "+terms.join(" + ");const log=t=>P.postMessage({log:t});
const F=run(()=>N.clm(f,d,o));if(F.e||F.v.convergence.code!==0){C("nofit");P.postMessage({c,done:1});return}
const lims=[];for(const [nm,m] of [["old",O],["new",N]]){P.postMessage({at:nm+" "+lab});const t=performance.now();const g=m.clm(f,d,o);const q=run(()=>m.clmConfint(g));const ms=performance.now()-t;c["ms"+nm]=ms;if(q.e){C(nm+"Err");if(nm=="new")log("ERR "+lab+q.e)}else{lims.push(q.v);if(q.v.warnings.length&&nm=="new"){C("warn");log("WARN "+lab+" "+q.v.warnings.join(";"))}}if(ms>1500)log(`SLOW ${nm} ${ms|0} ${lab}`)}
C("n");const q=lims.at(-1);if(!q){P.postMessage({c,done:1});return}
if(lims.length==2){const a=lims[0].values.flat(),b=lims[1].values.flat();a.forEach((v,i)=>{if(v!==b[i]&&!(Math.abs(v-b[i])<1e-4*(1+Math.abs(v)))){C("chg");log(`CHG ${lab} ${i} old ${v} new ${b[i]}`)}})}
P.postMessage({at:"check "+lab});
q.rows.forEach((nm,k)=>{const isS=sc&&k===q.rows.length-1&&k>=terms.length;q.values[k].forEach((b,si)=>{if(!Number.isFinite(b)){C("inf");return}const dd={...d,o9:d[isS?sc:nm].map(v=>v*b)};let best=-Infinity;const oo={...o};let ff;if(isS){oo.scale="~ offset(o9)";ff=f}else ff="y ~ "+[...terms.filter(t=>t!==nm),"offset(o9)"].join(" + ");
for(const m of [N,O]){const R=run(()=>m.clm(ff,dd,oo));if(!R.e&&R.v.logLik>best)best=R.v.logLik}
if(best===-Infinity){C("norefit");return}C("lims");const lr=2*(F.v.logLik-best);if(Math.abs(lr-3.841458820694124)>2e-3){C("BAD");log(`BAD ${lab} ${nm}${isS?"(scale)":""} side${si} lim ${b} LR ${lr}`)}})});
P.postMessage({c,done:1})});
