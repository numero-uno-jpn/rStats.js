import {make} from "./cox1.mjs";import {rng} from "./h.mjs";
const M={};for(const L of ["new","mid","old"]){M[L]=await import("../lib/"+L+".mjs");M[L].setWarningHandler?.(()=>{})}
const S=v=>JSON.stringify(v,(k,x)=>typeof x==="number"?(Number.isFinite(x)?+x.toPrecision(5):String(x)):x);
const cnt={};let ex=0;const T=Date.now();
for(let s=6000;s<6250&&Date.now()-T<50000;s++){const d=make(s);const r=rng(s+5);d.rhs=r.pick(["x*f","(x+I(x^2))*f","x*f+I(x^2)","x*z+f"]);d.st=d.st.map((v,i)=>d.f[i]==="a"?0:v);d.ties=d.ties==="exact"?"efron":d.ties;
for(const A of [0,60,2000,45000])for(const L of ["new","mid","old"]){const m=M[L];const fo=(d.cp?"Surv(t0,t,st) ~ ":"Surv(t,st) ~ ")+d.rhs;let q;try{q=m.coxph(fo,{x:d.x0.map(v=>v+A),z:d.z,f:d.f,t:d.t,t0:d.t0,st:d.st},{ties:d.ties})}catch(e){q={warnings:["ERR"],coefficients:[],wald:0}}
const k=[A,L,q.warnings.length?q.warnings[0].slice(0,12):"nowarn",q.coefficients.some(Number.isNaN)?"nan":"",q.wald>1e4?"wald>1e4":""].join(" ");cnt[k]=(cnt[k]||0)+1;
if(L==="new"&&A===2000&&!q.warnings.length&&ex++<3)console.log(s,fo,d.ties,"n"+d.n,d.sd,S(q.loglik),S(q.coefficients),S(q.se),q.wald)}}
for(const k of Object.keys(cnt).sort())console.log(k,cnt[k]);
