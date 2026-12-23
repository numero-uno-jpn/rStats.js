import {rng,attempt,cmp} from "./h.mjs";import {make} from "./cox1.mjs";
const M={};for(const L of ["new","mid","old"]){M[L]=await import("../lib/"+L+".mjs");M[L].setWarningHandler?.(()=>{})}
const m=M.new;const S=v=>JSON.stringify(v,(k,x)=>typeof x==="number"?(Number.isFinite(x)?+x.toPrecision(7):String(x)):x);
{const r=rng(5),n=60,g=[],f=[],h=[],x=[];for(let i=0;i<n;i++){g.push("g"+i%8);f.push(r.pick(["","a","b"]));h.push(r.pick(["p","q"]));x.push(r.z())}const y=x.map((v,i)=>v*.3+(f[i]===""?.5:0)+r.z());
for(const nm of [["",v=>v],["zz",v=>v===""?" 0":v]]){const F=f.map(nm[1]);for(const L of ["new","mid","old"]){const k=M[L];const q=attempt(()=>k.lmer("y~x*f+h+(1|g)",{y,x,f:F,h,g}));if(typeof q==="string"){console.log(L,nm[0],q);continue}console.log(L,JSON.stringify(nm[0]),[1,2,3].map(type=>S(attempt(()=>k.lmerAnova(q,{type}).F))).join(" "),S(attempt(()=>k.emmSummary(k.emmeans(q,"f")).data.emmean)),S(attempt(()=>k.lsMeans(q).estimate??0)).slice(0,80))}
 for(const L of ["new","old"]){const k=M[L];const t=y.map(v=>Math.exp(v)),st=y.map((_,i)=>i%5?1:0);console.log(" cox",L,S(attempt(()=>{const q=k.coxph("Surv(t,st)~x*f",{t,st,x,f:F});return [q.coefficients,k.survfitCoxph(q,{newdata:{x:[1],f:[nm[1]("")]}}).surv.flat().slice(0,3)]})))}}}
// weights 2 = duplicate; row order; rows with weight 0
let bad=0,c=0;for(let s=1;s<=120;s++){const d=make(s+500);if(d.ties==="exact")d.ties="breslow";const r=rng(s);const A=r.pick([60,2000,45000]);const w=d.x0.map(()=>r.pick([1,2,3]));const rhs=r.pick(["x+I(x^2)","x*z","(x+I(x^2))*f","x*f+strata(s)"]);const cols=()=>({x:d.x0.map(v=>v+A),z:d.z,f:d.f,s:d.s,t:d.t,t0:d.t0,st:d.st,w});const fo=(d.cp?"Surv(t0,t,st)~":"Surv(t,st)~")+rhs;
 const D=cols(),idx=[],p=d.x0.map((_,i)=>i);p.forEach(i=>{for(let k=0;k<w[i];k++)idx.push(i)});const perm=p.slice().sort((a,b)=>((a*7919)%d.n)-((b*7919)%d.n));const sub=I=>Object.fromEntries(Object.entries(D).map(([k,v])=>[k,I.map(i=>v[i])]));
 const g=(q,I)=>({ll:q.loglik,c:q.coefficients.at(-1),se:q.se.at(-1),w:q.wald});
 const a=attempt(()=>g(m.coxph(fo,D,{ties:"breslow",weights:"w"}))),b=attempt(()=>g(m.coxph(fo,sub(idx),{ties:"breslow"}))),e=attempt(()=>g(m.coxph(fo,sub(perm),{ties:"breslow",weights:"w"})));c++;
 // sum w loglik with breslow equal
 for(const [n,v] of [["dup",b],["perm",e]]){const q=cmp(a,v,1e-6);if(q.length){bad++;if(bad<6)console.log(n,s,fo,A,S(q.slice(0,3)))}}
 // weight 0 vs removed
}console.log("dup/perm",c,"bad",bad);
for(const n of [20000]){const r=rng(1);const x=Array.from({length:n},()=>2010+r.u()*10),t=x.map(v=>-Math.log(r.u())),st=x.map(()=>1),id=x.map((_,i)=>i%5000);for(const L of ["old","new"]){const T=Date.now();const q=M[L].coxph("Surv(t,st)~x+I(x^2)",{x,t,st,id},{id:"id",robust:true});console.log(L,"n",n,Date.now()-T,"ms",q.coefficients)}}
