import {parentPort as P} from "worker_threads";import {N,M,O,rng,run,flat,diff} from "./h.mjs";
P?.on("message",s=>{const c={};const C=k=>c[k]=(c[k]??0)+1;const log=t=>P.postMessage({log:t.slice(0,480)});
const r=rng(s+700),ng=r.int(8,20),per=r.int(5,10),n=ng*per;const id=Array.from({length:n},(_,i)=>"s"+(100+i%ng)),b0=Array.from({length:ng},()=>r.z()),b1=b0.map(()=>r.z()*.5);
const X=id.map(()=>r.int(0,30)/10),z=X.map(()=>r.z()),g=X.map(()=>r.pick(["a","b","c"])),w=X.map(()=>r.pick([1,2]));
const y=X.map((v,i)=>{const u=r.u();const e=1.2*v-.2*v*v+.4*z[i]+b0[i%ng]+b1[i%ng]*(v-1.5)+(g[i]=="b"?.5:0)+Math.log(u/(1-u));return "L"+(1+[0,1.3].filter(c=>e>c).length)});
const fx=r.pick(["x","x + I(x^2)","x * g","x + g","x * z","0 + x","0 + g + x"]);const re=r.pick(["(1 | id)","(1 | id)","(x | id)","(1 | id) + (0 + x | id)"]);
const f=`y ~ ${fx} + ${re}`;const o={link:r.pick(["logit","probit"]),threshold:r.pick(["flexible","equidistant"])};if(r.u()<.3)o.weights="w";const lab=`${s} ${f} ${JSON.stringify(o)} n${n}`;
const all=(m,o0,u)=>{const at=v=>o0+u*v;const d={y,x:X.map(at),z,g,id,w};const F=m.clmm(f,d,o);const R={};const G=(k,fn)=>{const q=run(fn);R[k]=q.e?"ERR "+q.e:q.v};
G("ll",()=>[F.logLik]);R.warn=[(F.warnings??[]).length];G("coef",()=>o0<10?[F.coefficients]:0);G("sum",()=>o0<10?m.clmmSummary?.(F)??0:0);
const nd={x:[.5,1.5,2.5].map(at),z:[0,1,-1],g:["a","b","c"],id:[id[0],id[1],id[2]]};
G("pred",()=>m.clmmPredict(F,{newdata:nd,type:"prob"}));G("predc",()=>m.clmmPredict(F,{newdata:nd,type:"cum.prob",conditional:true}));G("ran",()=>/x \|/.test(re)?0:m.ranef(F));
G("an",()=>{const q=m.clmmAnova(F,m.clmm("y ~ 1 + "+re,d,o));return q});
const by=/g/.test(fx)?"g":/z/.test(fx)?"z":"x";
for(const mode of ["latent","cum.prob","prob","mean.class"])G("emm "+mode,()=>{const e=m.emmeans(F,by,{mode,at:{x:[at(1.2)],...(by==="x"?{x:[at(.5),at(2)]}:by==="z"?{z:[-1,1]}:{})}});const k=m.contrast(e,"pairwise");return {e:e.emmean??e.estimate,se:e.se,lo:e.lower,hi:e.upper,c:[k.estimate,k.se,k.pValue]}});
if(by==="g")G("emt",()=>{const e=m.emtrends(F,"g",{var:"x",at:{x:[at(1.2)]}});return [Array.from(e.trend??e.estimate??e.emmean).map(v=>v*u),Array.from(e.se).map(v=>v*u)]});return R};
const cmp=(B,R,tag,tol)=>{for(const k in B){C("n");const a=B[k],b=R[k];if(typeof a==="string"||typeof b==="string"){if(a!==b){C("err "+k);log(`ERR ${k} ${tag} ${typeof a==="string"?a:"ok"} | ${typeof b==="string"?b:"ok"} | ${lab}`)}continue}
const q=diff(a,b,1e-2);if(q.w>tol&&!/\.x\[/.test(q.at)){C(`BAD ${k} ${tag}`);log(`BAD ${k} ${tag} ${q.w.toExponential(1)} ${q.at} | ${lab}`)}}};
P.postMessage({at:"ord "+lab});
let t=performance.now();const B=run(()=>all(N,0,1));c.tn=performance.now()-t;t=performance.now();const Q=run(()=>all(O,0,1));c.to=performance.now()-t;if(B.e||Q.e){if(B.e!==Q.e)log("FIT "+lab+" new "+B.e+" old "+Q.e);C("err");P.postMessage({c,done:1});return}
cmp(B.v,Q.v,"old",2e-3);
if(!/0 \+ x \|/.test(re))for(const [o0,u] of [[1990,1],[45000,10],[1.7e12,8.64e8]]){P.postMessage({at:o0+" "+lab});const R=run(()=>all(N,o0,u));if(R.e){log("FITERR "+o0+" "+R.e+lab);continue}cmp(B.v,R.v,o0,2e-3)}
P.postMessage({c,done:1})});
