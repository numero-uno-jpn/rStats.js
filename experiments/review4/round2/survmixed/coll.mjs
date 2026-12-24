import {rng,attempt,cmp} from "./h.mjs";
const N=await import("../lib/new.mjs"),O=await import("../lib/old.mjs");for(const m of [N,O])m.setWarningHandler?.(()=>{});
const S=v=>JSON.stringify(v,(k,x)=>typeof x==="number"?(Number.isFinite(x)?+x.toPrecision(9):String(x)):x);const cnt={};const shown={};
const strip=o=>{if(typeof o==="string")return o;const q=JSON.parse(JSON.stringify(o));for(const k of ["dataUsage","coxZphData","varUnits","numericState","waldState","residualInputs","coxFrame","survInfo","formulaInfo"])delete q[k];return q};
for(let s=1;s<=150;s++){const r=rng(s+70),n=r.pick([40,90]);const e=r.pick([.003,.006]);const x=Array.from({length:n},()=>r.z()),x2=x.map(v=>v+e*r.z()),z=x.map(()=>r.z());const t=x.map(v=>Math.ceil(-Math.log(r.u())*Math.exp(-.4*v)*10)/10),st=x.map(()=>r.pick([0,1,1,2])),b=st.map(v=>v?1:0),g=x.map((_,i)=>Math.floor(i/5)),c=x.map((_,i)=>i%9),w=x.map(()=>r.pick([1,2]));const X=x.map((v,i)=>[z[i],v,x2[i]]);const up=t.map((v,i)=>st[i]===0?v*1.7:v);
const T={crr:m=>{const f=m.crr(t,st,X,{maxiter:20});return {...strip(f),pr:m.predictCrr(f,X.slice(0,3)),score:0,iterations:0}},crr0:m=>({...strip(m.crr(t,st,X,{maxiter:0,init:[.1,.2,.1]}))}),crr2:m=>({...strip(m.crr(t,st,z.map(v=>[v]),{cov2:X.map(v=>v.slice(1)),tf:u=>u.map(v=>[v,1]),maxiter:20})),score:0,iterations:0}),
 sreg:m=>{const f=m.survreg("Surv(t,b)~z+x+x2",{t,b,z,x,x2},{});return {...strip(f),score:0,iter:0,d:m.survregResiduals(f,{type:"dfbeta"}),q:m.survregPredict(f,{type:"quantile",p:[.1,.5],seFit:true})}},
 sregcl:m=>{const f=m.survreg("Surv(t,b)~z+x+x2+cluster(c)",{t,b,z,x,x2,c},{weights:w});return {...strip(f),score:0,iter:0}},
 sregint:m=>{const f=m.survreg(t,st.map(v=>v?1:0),X.map(v=>[1,...v]),{time2:up,type:"interval2",dist:"lognormal"});return {...strip(f),score:0,iter:0,d:m.survregResiduals(f,{type:"dfbetas"})}},
 clog:m=>{const f=m.clogit(b,X,g);return {...strip(f),iter:0,warnings:0}},cox:m=>({...strip(m.coxph("Surv(t,b)~z+x+x2+cluster(c)",{t,b,z,x,x2,c}))}),
 tob:m=>{const y=x.map((v,i)=>Math.max(0,v+z[i]+w[i]-1));const f=m.tobit("y~z+x+x2",{y,z,x,x2});return {...strip(f),score:0,iter:0,su:strip(m.tobitSummary(f)).wald}}};
for(const [k,f] of Object.entries(T)){const a=attempt(()=>f(N)),o=attempt(()=>f(O));const q=cmp(o,a,1e-4);const key=k+" "+(q.length?"DIFF "+q.map(v=>v[0].replace(/\[.*/,"")).filter((v,i,a)=>a.indexOf(v)===i).slice(0,6).join(" "):"same");cnt[key]=(cnt[key]||0)+1;if(q.length&&(shown[k]=(shown[k]||0)+1)<=2)console.log(k,s,"n"+n,S(q.slice(0,3)).slice(0,300))}}
for(const k of Object.keys(cnt).sort())console.log(k,cnt[k]);
