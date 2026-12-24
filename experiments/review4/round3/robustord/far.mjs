import {parentPort as P} from "worker_threads";import {N,M,O,rng,run,flat} from "./h.mjs";
P?.on("message",s=>{const c={};const C=k=>c[k]=(c[k]??0)+1;const log=t=>P.postMessage({log:t.slice(0,420)});
const r=rng(s+300),n=r.int(60,150);const X=Array.from({length:n},()=>r.int(0,30)/10),z=X.map(()=>r.z()),g=X.map(()=>r.pick(["a","b","c"])),h=X.map(()=>r.pick(["u","v"])),w=X.map(()=>r.pick([1,2,3]));
const y=X.map((v,i)=>{const u=r.u();const e=1.5*v-.35*v*v+.4*z[i]*v+(g[i]=="b"?.5:0)+(h[i]=="v"?1:.7)*Math.log(u/(1-u));return "L"+(1+[0,1.3,2.5].filter(c=>e>c).length)});
const f=r.pick(["y ~ x","y ~ x + I(x^2)","y ~ x * g","y ~ x * z","y ~ x + I(x^2) + g","y ~ g * x + I(x^2)"]);const o={link:r.pick(["logit","probit","cloglog","loglog"]),threshold:r.pick(["flexible","flexible","symmetric","equidistant"])};
if(r.u()<.3)o.weights="w";if(r.u()<.3)o.scale=r.pick(["~ h","~ x","~ z"]);if(r.u()<.3)o.nominal=r.pick(["~ h","~ z"].filter(q=>!f.includes(q.slice(2))));
const kind=(s%4===0)?"polr":"clm";if(kind==="polr"){delete o.threshold;delete o.scale;delete o.nominal;o.method=({logit:"logistic",probit:"probit",cloglog:"cloglog",loglog:"loglog"})[o.link];delete o.link}
const lab=`${s} ${kind} ${f} ${JSON.stringify(o)} n${n}`;
const all=(m,o0,u)=>{const at=v=>o0+u*v;const d={y,x:X.map(at),z,g,h,w};const F=m[kind](f,d,o);const R={};const G=(k,fn)=>{const t=performance.now();const q=run(fn);const e=performance.now()-t;if(e>1500)log("SLOW1 "+k+" "+(e|0)+" "+o0+" "+lab);R[k]=q.e?"ERR "+q.e:q.v};
if(kind==="clm"&&F.convergence.code!==0)R.code=F.convergence.code+" ";
const nd={x:[.5,1.5,2.5].map(at),z:[0,1,-1],g:["a","b","c"],h:["u","v","u"]};
if(kind==="clm"){const cn=F.coefNames;const last=cn.filter(v=>/x|sca/.test(v)||/^[a-z]/.test(v));
G("sum",()=>{const S=m.clmSummary(F);return [F.logLik]});
G("prob",()=>{const p=m.clmPredict(F,{newdata:nd,type:"prob",seFit:true,interval:true});return p});
G("lp",()=>m.clmPredict(F,{newdata:nd,type:"cum.prob",seFit:true}));
G("conf",()=>{const q=m.clmConfint(F);const o2={};q.rows.forEach((nm,k)=>{if(/^sca\.x$|x\^2|^x:|:x$/.test(nm)||(nm==="x"&&!/\*|\^/.test(f)))o2[nm]=q.values[k].map(v=>v*(/\^2/.test(nm)?u*u:/x/.test(nm)?u:1))});return o2});
if(!/[*^]/.test(f))G("nom",()=>m.clmNominalTest(F).values.map(r=>[r[3]]));if(!/[*^]/.test(f))G("sc",()=>m.clmScaleTest(F).values.map(r=>[r[3]]));
G("anova",()=>{const a=m.clmAnova(F,{type:"I"});return a.values.at(-1)});
}else{G("sum",()=>[F.deviance]);G("prob",()=>m.polrPredict(F,{newdata:nd,type:"probs"}));G("conf",()=>{const q=m.polrConfint(F);const o2={};(q.rows??q.names).forEach((nm,k)=>{if(/x\^2|x:|:x/.test(nm)||(nm==="x"&&!/\*|\^/.test(f)))o2[nm]=q.values[k].map(v=>v*(/\^2/.test(nm)?u*u:u))});return o2});G("anova",()=>{const a=m.polrAnova(m.polr("y ~ x",d,o),F);return a})}
const by=/g/.test(f)?"g":/z/.test(f)?"z":"x";
for(const mode of kind==="clm"?["latent","linear.predictor","cum.prob","prob","mean.class",...(o.scale?["scale"]:[])]:["latent","cum.prob","prob","mean.class"])G("emm "+mode,()=>{const e=m.emmeans(F,by,{mode,at:{x:at(1.2)===0?1:[at(1.2)],...(by==="x"?{x:[at(.5),at(2)]}:by==="z"?{z:[-1,1]}:{})}});return {e:(e.emmean??e.estimate??e).slice?.()??e.emmean,se:e.se??e.SE,lo:e.lower,hi:e.upper,ct:(()=>{const k=m.contrast(e,"pairwise");return [k.estimate,k.se,k.pValue]})()}});
if(by==="g")G("emt",()=>{const e=m.emtrends(F,"g",{var:"x",at:{x:[at(1.2)]}});const V=e.trend??e.estimate??e.emmean;return [Array.from(V).map(v=>v*u),Array.from(e.se??e.SE).map(v=>v*u)]});
return R};
const B=run(()=>all(N,-1.5,1));if(B.e){C("base");P.postMessage({c,done:1});return}
for(const [o0,u] of [[1990,1],[45000,10],[1.7e12,8.64e8],[1.7e9,86400]]){const tag=o0>1e9*1.5?(o0>1e12?"ms":"sec"):o0;P.postMessage({at:tag+" "+lab});const t=performance.now();const R=run(()=>all(N,o0,u));if(performance.now()-t>3000)log("SLOW "+tag+" "+((performance.now()-t)|0)+" "+lab);if(R.e){C("fitErr");log("FITERR "+tag+" "+lab+R.e);continue}
for(const k in B.v){const a=B.v[k],b=R.v[k];C("n");if(typeof a==="string"||typeof b==="string"){if(a!==b){C("err "+k);log(`ERR ${k} ${tag} ${lab} | ${typeof a==="string"?a:"ok"} | ${typeof b==="string"?b:"ok"}`)}continue}
const A=flat(a),Q=flat(b);let wst=0,at="";for(const j in A){if(k.startsWith("emm")===false&&k==="prob"&&/\.x\[/.test(j))continue;const p=A[j],q=Q[j];if(p===q||(p!==p&&q!==q))continue;let e=Math.abs(p-q)/Math.max(Math.abs(p),Math.abs(q),1e-2);if(!(e===e))e=Infinity;if(e>wst){wst=e;at=`${j} ${p} vs ${q}`}}
if(wst>(k==="conf"?2e-4:2e-5)){C("BAD "+k);log(`BAD ${k} ${tag} ${wst.toExponential(1)} ${at} | ${lab}`)}}}
P.postMessage({c,done:1})});
