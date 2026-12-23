import {rng,cmp,attempt} from "./h.mjs";import {make} from "./cox1.mjs";
const lib=process.argv[2],kind=process.argv[3],S0=+process.argv[4],N=+process.argv[5],tol=+process.argv[6]||1e-5;
const m=await import("../lib/"+lib+".mjs");m.setWarningHandler?.(()=>{});
const T=Date.now();let cnt=0,errs=0;
for(let s=S0;s<S0+N&&Date.now()-T<50000;s++){const d=make(s);const r=rng(s+9);cnt++;let run;
 const X=(A,B)=>d.x0.map(v=>B*v+A);
 const cens=d.st.map((v,i)=>v?0:(r.u()<.0?1:0));const up=d.t.map((t,i)=>d.st[i]?t:t*1.5);
 if(kind==="tt"){const rhs=r.pick(["x + tt(x)","x+I(x^2)+tt(z)","x*z+tt(x)","x + tt(x)+strata(s)"]);const ti=r.pick(["log","lin"]);d.rhs=rhs;
  run=(A,B)=>{const f=m.coxph((d.cp?"Surv(t0,t,st) ~ ":"Surv(t,st) ~ ")+rhs,{x:X(A,B),z:d.z,s:d.s,t:d.t,t0:d.t0,st:d.st},{ties:d.ties==="exact"?"efron":d.ties,tt:(x,t)=>x.map((v,i)=>v*(ti==="log"?Math.log(t[i]):t[i]))});
   const pw=/tt\(x/.test(rhs)?B:1;return {ll:f.loglik,sc:f.score,w:f.wald,c:f.coefficients.at(-1)*pw,se:f.se.at(-1)*pw,nan:f.coefficients.map(Number.isNaN),lp:null}}}
 if(kind==="frail"){const rhs=r.pick(["x+I(x^2)","x*z","(x+I(x^2))*f","x*f"])+" + frailty(c"+r.pick(["",", distribution='gaussian'",", sparse=FALSE",", theta=0.5",", df=4"])+")"+(r.u()<.3?"+strata(s)":"");d.rhs=rhs;d.c=d.c.map(v=>v%12);
  run=(A,B)=>{const f=m.coxph((d.cp?"Surv(t0,t,st) ~ ":"Surv(t,st) ~ ")+rhs,{x:X(A,B),z:d.z,f:d.f,c:d.c,s:d.s,t:d.t,t0:d.t0,st:d.st,w:d.w.map(v=>v||1)},{ties:d.ties==="exact"?"efron":d.ties,...(d.useW?{weights:"w"}:{})});
   const sq=/\^2/.test(rhs)?B*B:B;const lp=f.linearPredictors;const o={ll:f.loglik,c:f.coefficients.at(-1)*sq,se:f.se.at(-1)*sq,nan:f.coefficients.map(Number.isNaN),lp:lp.map(v=>v-lp[0]),wald:f.waldtest,lt:f.logtest,df:f.coefDf.at(-1),v2:f.var2.at(-1).at(-1)*sq*sq};const {coefficients,...fr}=f.frailty;o.fr=JSON.parse(JSON.stringify(fr));delete o.fr.iter;if(o.fr.theta<1e-6)o.fr=0;o.sf=attempt(()=>m.coxphResiduals(f,{type:"martingale"}));return o}}
 if(kind==="crr"){const st=d.st.map((v,i)=>v?(d.z[i]>.8?2:1):0);const g=r.pick([["x","x2"],["x","z","xz"],["x","z"],["x","x2","z","xz","x2z"]]);const c2=r.u()<.25?r.pick([["x"],["x","x2"]]):null;d.rhs=g.join("+")+(c2?" cov2:"+c2:"");const cg=r.u()<.3?d.s:undefined;const maxiter=r.pick([10,30]);
  run=(A,B)=>{const x=X(A,B),V={x,x2:x.map(v=>v*v),z:d.z,xz:x.map((v,i)=>v*d.z[i]),x2z:x.map((v,i)=>v*v*d.z[i])};const M=c=>x.map((_,i)=>c.map(k=>V[k][i]));
   const f=m.crr(d.t,st,M(g),{maxiter,...(cg?{cengroup:cg}:{}),...(c2?{cov2:M(c2),tf:t=>t.map(v=>c2.map(()=>v))}:{})});
   const l=g.length-1,pw=B**({x:1,x2:2,z:0,xz:1,x2z:2})[g[l]];const i=[0,1,2];const p=m.predictCrr(f,i.map(j=>M(g)[j]),c2?i.map(j=>M(c2)[j]):undefined);
   return {conv:f.converged,ll:f.loglik,c:f.coefficients[l]*pw,se:f.var?Math.sqrt(f.var[l][l])*pw:0,p,lt:f.logtest.statistic,it:0}}}
 if(kind==="survreg"){const rhs=r.pick(["x+I(x^2)","x*z","(x+I(x^2))*f","x*f","x*f*z","x","x+I(x^2)+strata(s)","x*z+cluster(c)"]);const dist=r.pick(["weibull","lognormal","loglogistic","exponential","gaussian","logistic","t"]);d.rhs=rhs+" "+dist;const w=d.w.map(v=>v||1);const ic=r.u()<.3;const nd=[0,1,2];
  run=(A,B)=>{const x=X(A,B);const D={x,z:d.z,f:d.f,c:d.c,s:d.s,t:d.t,st:d.st,up:up,w};const f=m.survreg((ic?"Surv(t,up,type='interval2') ~ ":"Surv(t,st) ~ ")+rhs,D,{dist,...(d.useW?{weights:w}:{}),...(d.robust?{robust:true}:{})});
   const sq=/\^2/.test(rhs)?B*B:B;const q=f.coefNames?f.coefNames.length:f.coefficients.length;const k=f.coefficients.length-1;const o={it:f.iter,ll:f.loglik,c:f.coefficients[k]*sq,se:f.se[k]*sq,nan:f.coefficients.map(Number.isNaN),scale:f.scale,sse:f.se.slice(k+1),lp:f.linearPredictors,w:f.warnings};
   for(const ty of ["response","deviance","working","ldcase","ldresp","ldshape","matrix"])o["r"+ty]=attempt(()=>m.survregResiduals(f,{type:ty}));
   o.dfb=attempt(()=>m.survregResiduals(f,{type:"dfbeta"}).map(v=>v[k]*sq));o.dfs=attempt(()=>m.survregResiduals(f,{type:"dfbetas"}).map(v=>v.slice(k)));
   for(const ty of ["lp","response","quantile","uquantile"])o["p"+ty]=attempt(()=>{const p=m.survregPredict(f,{type:ty,seFit:true,newdata:{x:nd.map(i=>x[i]),z:[0,1,2],f:["a","b","c"],s:["p","q","p"],c:[0,1,2]}});return {f:p.fit,s:p.seFit??p.se}});
   o.em=attempt(()=>{const g=m.emmeans(f,"x",{at:{x:[-1,1].map(v=>v*d.sd*B+A)}});const e=m.emmSummary(g);return [e.data.emmean,e.data.SE,m.emmSummary(m.contrast(g,"pairwise")).data.SE]});return o}}
 if(kind==="tobit"){const y=d.x0.map((v,i)=>Math.max(0,.5*v/d.sd+.4*d.z[i]+d.o[i]*3));const rhs=r.pick(["x+I(x^2)","x*z","(x+I(x^2))*f","x*f"]);d.rhs=rhs;
  run=(A,B)=>{const x=X(A,B);const f=m.tobit("y~"+rhs,{y,x,z:d.z,f:d.f,c:d.c},r2?{robust:true}:{});const u=m.tobitSummary(f);const k=f.coefficients.length-1;const sq=/\^2/.test(rhs)?B*B:B;return {ll:f.loglik,wald:u.wald,c:f.coefficients[k]*sq,scale:f.scale,nan:f.coefficients.map(Number.isNaN),se:f.se?.[k]*sq,e:attempt(()=>{const g=m.emmSummary(m.emmeans(f,"x",{at:{x:[-1,1].map(v=>v*d.sd*B+A)}}));return [g.data.emmean,g.data.SE]}),p:attempt(()=>m.survregPredict(f,{type:"lp",seFit:true}))}};const r2=false}
 if(kind==="clogit"){const st=[...new Set(d.c)];const g=d.x0.map((_,i)=>Math.floor(i/5));const p=d.x0.map((v,i)=>r.u()<1/(1+Math.exp(.8-.5*v/d.sd-.3*d.z[i]))?1:0);const cs=r.pick([["x","x2"],["x","z","xz"],["x","x2","z","xz","x2z"],["x"],["z","x"],["fa","fb","x","xa","xb"]]);d.rhs=cs.join("+");const me=r.pick(["exact","efron","breslow","exact"]);d.ties=me;
  run=(A,B)=>{const x=X(A,B),V={x,x2:x.map(v=>v*v),z:d.z,xz:x.map((v,i)=>v*d.z[i]),x2z:x.map((v,i)=>v*v*d.z[i]),fa:d.f.map(v=>v==="b"?1:0),fb:d.f.map(v=>v==="c"?1:0)};V.xa=x.map((v,i)=>v*V.fa[i]);V.xb=x.map((v,i)=>v*V.fb[i]);const f=m.clogit(p,x.map((_,i)=>cs.map(k=>V[k][i])),g,{method:me});const l=cs.length-1,pw=B**({x:1,x2:2,z:0,xz:1,x2z:2,xb:1})[cs[l]];
   return {ll:f.loglik,sc:f.score,wald:f.wald,c:f.coefficients[l]*pw,se:f.se[l]*pw,it:f.iter,w:f.warnings.length,nan:f.coefficients.map(Number.isNaN)}}}
 const ref=attempt(()=>run(0,1));if(typeof ref==="string"){errs++;if(errs<3)console.log(s,d.rhs,ref)}
 for(const [A,B] of [[d.sd*r.pick([5,8,12,30,60]),1],[2000,1],[45000,1],[0,1000],[0,1e-3]]){if(lib!=="new"&&A>=2000)continue;const g=attempt(()=>run(A*B,B));const diff=cmp(ref,g,tol);if(diff.length){const key=diff.map(v=>v[0].replace(/\[.*/,"")).filter((v,i,a)=>a.indexOf(v)===i).join(" ");console.log(s,A,B,d.rhs,d.ties,"n"+d.n,"sd"+d.sd,d.cp?"cp":"",d.useW?"w":"",d.robust?"rob":"",key,"|",JSON.stringify(diff.slice(0,3)).slice(0,300))}}}
console.log("done",cnt,"errs",errs)
