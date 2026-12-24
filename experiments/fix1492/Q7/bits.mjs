// Ordinary data: are the results of new.mjs (before) and cur.mjs (after) the same to the bit?
import {rng} from "./rv.mjs";const O=await import("./lib/new.mjs"),N=await import("./lib/cur.mjs");for(const m of [O,N])m.setWarningHandler?.(()=>{});
const J=v=>JSON.stringify(v,(k,x)=>typeof x==="number"&&!Number.isFinite(x)?String(x):Object.is(x,-0)?"-0":x),T=f=>{try{return f()}catch(e){return "ERR "+e.message.slice(0,60)}};
const emm=(m,q,s)=>{const g=m.emmeans(q,s);return [m.emmSummary(g).data,m.emmSummary(m.contrast(g,"pairwise")).data]};
const cases={
 lmCells:(m,d)=>{const q=m.lm("y~f*h+x+z2+x2",d);return [emm(m,q,["f","h"]),emm(m,q,"f"),m.jointTests(q).data]},
 glmCells:(m,d)=>emm(m,m.glm("b~f*h+x",d,{family:"binomial"}),["f","h"]),
 manova:(m,d)=>emm(m,m.manova("cbind(y,z)~f*h+x",d),"f"),
 coxphCells:(m,d)=>emm(m,m.coxph("Surv(t,e)~f*h+x+x2",d),["f","h"]),
 clm:(m,d)=>emm(m,m.clm("o~f+x+x2",d),"f"),
 coxme:(m,d)=>{const q=m.coxme("Surv(t,e)~x*f+(1|g)",d);return [q.coefficients,q.vcov,q.loglik,q.linearPredictors,emm(m,q,"f")]},
 coxmeS:(m,d)=>{const q=m.coxme("Surv(t,e)~x+z+(1+x|g)",d);return [q.coefficients,q.vcov,q.loglik]},
 glmer:(m,d)=>{const q=m.glmer("b~x+f+(1|g)",d,{family:"binomial"});return [q.fixef,q.vcov,emm(m,q,"f"),m.glmerAnova(q).F,m.glmerPredict(q,{seFit:true,reForm:false})]},
 lmer:(m,d)=>{const q=m.lmer("y~x+f+(x|g)",d);return [q.fixef,q.theta,q.vcov,q.REMLcrit]},
 lmer2:(m,d)=>{const q=m.lmer("y~x*f+(x|g)+(1|h)",d);return [q.fixef,q.theta,q.vcov,q.REMLcrit]},
 lmerCells:(m,d)=>emm(m,m.lmer("y~f*h+x+(1|g)",d),["f","h"]),
 confint:(m,d)=>{const c=m.confintLmer(m.lmer("y~x+(1|g)",d));return [c.lower,c.upper]},
 zph:(m,d)=>{const z=m.coxZph(m.coxph("Surv(s,t,e)~x+f",{...d,s:d.t.map(v=>v*.3)}));return [z.chisq,z.y,z.var]},
};
const out={};const t0=Date.now();for(let s=1;Date.now()-t0<48000;s++){const r=rng(s*17),far=[0,0,5][s%3],d={y:[],x:[],x2:[],z:[],z2:[],f:[],h:[],g:[],b:[],o:[],t:[],e:[]};
 for(let k=0;k<10;k++){const a=r.z(),b=r.z()*.4;for(let j=0;j<6;j++){const x=far+Math.round(r.z()*100)/100,z=r.z();d.x.push(x);d.x2.push(2*x+1);d.z.push(z);d.z2.push(z);d.g.push("g"+k);const f="abc"[Math.floor(r.u()*3)];d.f.push(f);d.h.push(f==="a"?"p":"pq"[Math.floor(r.u()*2)]);const e=a+.5*x+b*x;d.y.push(e+r.z());d.b.push(r.u()<1/(1+Math.exp(-e))?1:0);d.o.push("ABC"[Math.min(2,Math.max(0,Math.round(1+e/2+r.z()*.5)))]);d.t.push(Math.ceil(-Math.log(r.u())*30*Math.exp(-.3*e)));d.e.push(r.u()<.8?1:0)}}
 for(const [n,f] of Object.entries(cases)){const o=out[n]??=[0,0];o[0]++;const a=J(T(()=>f(O,d))),b=J(T(()=>f(N,d)));if(a!==b){o[1]++;if(o[1]<3)console.log(n,s,a.slice(0,250),"\n   ",b.slice(0,250))}}}
console.log(out);
