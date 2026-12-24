import {N,O,rng,T,maxrel} from "./h.mjs";
const R=rng(9);const d={t:[],e:[],x:[],g:[],h:[],z:[],f:[],w:[],o:[],s:[]};for(let k=0;k<8;k++){const a=R.n()*.7;for(let j=0;j<9;j++){const x=R.n();d.x.push(x);d.z.push(R.n());d.g.push("g"+k);d.h.push("h"+R.i(3));d.f.push("abc"[R.i(3)]);d.s.push("S"+R.i(2));d.w.push(1+R.i(3));d.o.push(R.n()*.5);d.t.push(Math.ceil(-Math.log(R.u())/Math.exp(a+.5*x)*50)/10);d.e.push(+(R.u()<.75))}}
const S=(L,f,D=d,o)=>T(()=>{const r=L.coxme(f,D,o);return [r.coefNames.join(),r.coefficients.map(v=>+v.toFixed(6)).join(),"se",r.se.map(v=>+v.toFixed(6)).join(),"ll",r.loglik.map(v=>+v.toFixed(5)).join(),"sd",r.varCorr.map(v=>v.stdDev.map(q=>+q.toFixed(5)).join()).join("|"),r.warnings.join()].join(" ")});
const P=(t,f,D,o)=>{const a=S(N,f,D,o),b=S(O,f,D,o);console.log(t,"\n  N",a.err??a,"\n  O",b.err??b)};
P("base","Surv(t,e)~x+z+(1|g)");
P("offset 0.3x","Surv(t,e)~x+z+offset(o)+(1|g)",{...d,o:d.x.map(v=>.3*v)});
P("offset only","Surv(t,e)~offset(o)+(1|g)");
P("strata+offset","Surv(t,e)~x+strata(s)+offset(o)+(1|g)");
P("-1 factor","Surv(t,e)~f-1+(1|g)");P("factor","Surv(t,e)~f+(1|g)");P("0+x+f","Surv(t,e)~0+x+f+(1|g)");
P("vfixed","Surv(t,e)~x+(1+x|g)",{...d,x:d.x.map(v=>v+2000)},{vfixed:[[.2,.3,.1]]});
P("vfixed c","Surv(t,e)~x+(1+x|g)",d,{vfixed:[[.2,.3,.1]]});
P("vinit","Surv(t,e)~x+(1+x|g)",{...d,x:d.x.map(v=>v+2000)},{vinit:[[.2,.3,.1]]});P("no vinit","Surv(t,e)~x+(1+x|g)");
P("one vfixed scalar + slope est","Surv(t,e)~x+(1|h)+(1+x|g)",{...d,x:d.x.map(v=>v*1000)},{vfixed:[.2,null]});P("same x1","Surv(t,e)~x+(1|h)+(1+x|g)",d,{vfixed:[.2,null]});
P("shrink","Surv(t,e)~(x+z|1)");P("shrink*1000","Surv(t,e)~(x+z|1)",{...d,x:d.x.map(v=>v*1000),z:d.z.map(v=>v*1000)});
P("weights vs dup","Surv(t,e)~x+(1|g)",d,{weights:"w",ties:"breslow"});const dup=Object.fromEntries(Object.entries(d).map(([k,v])=>[k,v.flatMap((q,i)=>Array(d.w[i]).fill(q))]));P("dup","Surv(t,e)~x+(1|g)",dup,{ties:"breslow"});
P("const","Surv(t,e)~x+c+(1|g)",{...d,c:d.x.map(()=>3)});P("dep","Surv(t,e)~x+z+c+(1|g)",{...d,c:d.x.map((v,i)=>v-2*d.z[i])});
// anova
const an=(f,D=d,o)=>{for(const [n,L] of [["N",N],["O",O]]){const r=T(()=>L.coxmeAnova(L.coxme(f,D,o)));console.log(" ",n,f,r.err??r.rows.map(q=>[q.name,q.loglik.toFixed(5),q.chisq.toFixed(4),q.df,q.pValue.toFixed(4)].join(" ")).join("; "))}};
an("Surv(t,e)~x+z+(1|g)");an("Surv(t,e)~x+z+strata(s)+(1|g)");an("Surv(t,e)~x+strata(s)+f+offset(o)+(1|g)");
console.log(N.coxme("Surv(t,e)~x+strata(s)+offset(o)+(1|g)",d).loglik,N.coxme("Surv(t,e)~x+strata(s)+offset(o)+(1|g)",d).formulaParts.fixedTerms);
an("Surv(t,e)~x*strata(s)+(1|g)");an("Surv(t,e)~f-1+x+(1|g)");an("Surv(t,e)~scale(x)+z+(1|g)",{...d,z:d.z.map((v,i)=>i%7?v:NaN)});
const m2={...d,z:d.z.map((v,i)=>i%7?v:NaN)};const keep=d.z.map((_,i)=>i).filter(i=>i%7);const sub=Object.fromEntries(Object.entries(m2).map(([k,v])=>[k,keep.map(i=>v[i])]));
an("Surv(t,e)~x+z+(1|g)",m2,{weights:d.w});an("Surv(t,e)~x+z+(1|g)",sub,{weights:keep.map(i=>d.w[i])});
const c1=N.coxph("Surv(t,e)~x",d),m1=N.coxme("Surv(t,e)~x+(1|g)",d);for(const a of [[c1,m1],[m1,c1]])console.log(T(()=>N.coxmeAnova(...a).rows));
const c2=N.coxph("Surv(t,e)~x",d,{weights:"w"}),mw=N.coxme("Surv(t,e)~x+(1|g)",d,{weights:"w"});console.log("weighted",T(()=>N.coxmeAnova(c2,mw).rows),c2.n,mw.n,c2.nevent,mw.nevent,T(()=>O.coxmeAnova(O.coxph("Surv(t,e)~x",d,{weights:"w"}),O.coxme("Surv(t,e)~x+(1|g)",d,{weights:"w"})).rows));
