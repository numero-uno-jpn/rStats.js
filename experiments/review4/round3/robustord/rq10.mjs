import {N,M,O,rng,run,flat} from "./h.mjs";
{const r=rng(85),n=r.int(12,40);const g=Array.from({length:n},()=>r.pick(["a","b","c"])),x=Array.from({length:n},()=>r.pick([1,2,3,4])),z=x.map(()=>r.z()),w=x.map(()=>r.pick([1,2,.5])),y=x.map((v,i)=>v+r.z());const f=r.pick(["y ~ x","y ~ x + g","y ~ x + z","y ~ z * g"]);console.log(f,n,g.filter(v=>v=="a").length,g.filter(v=>v=="b").length,g.filter(v=>v=="c").length);for(const m of [N,M,O])console.log(run(()=>m.rqSummary(m.rq(f,{y,x,z,g},{tau:.5}),{se:"rank"})).e)}
const near=(a,b,t)=>a===b||Math.abs(a-b)<=t*(Math.abs(a)+Math.abs(b)+1e-9);const cnt={};const c=k=>cnt[k]=(cnt[k]??0)+1;const sh={};const show=(k,...a)=>{if((sh[k]=(sh[k]??0)+1)<=3)console.log(k,...a)};
const t0=Date.now();
for(let s=1;s<=120&&Date.now()-t0<52000;s++){const r=rng(s+900),n=r.int(25,70);
const x=Array.from({length:n},()=>r.pick([0,1])?r.int(0,20):r.u()*20),z=x.map(()=>r.z()),g=x.map(()=>r.pick(["a","b","c"])),w=x.map(()=>r.pick([1,2,.5]));
const y=x.map((v,i)=>10+.5*v-.03*v*v+z[i]+r.z());const o={tau:r.pick([.5,.25,.75,.4]),...(r.u()<.4?{weights:w}:{})};
const f=r.pick(["y ~ x + I(x^2)","y ~ x * g","y ~ x * z","y ~ x + I(x^2) + g","y ~ x + I(x^2) + I(x^3)"]);const red=f.includes("*")?(f.includes("g")?"y ~ x + g":"y ~ x + z"):f.includes("x^3")?"y ~ x + I(x^2)":"y ~ x";
const nd={x:[2.5,10,19],z:[0,1,-1],g:["a","b","c"]};
const all=(m,s0)=>{const sx=x.map(v=>v+s0),d={y,x:sx,z,g},n2={...nd,x:nd.x.map(v=>v+s0)};const F=m.rq(f,d,o);const R={};
const lastT=Object.keys(F.coefficients).at(-1);
for(const se of ["nid","ker","rank"]){const q=run(()=>m.rqSummary(F,{se}));R[se]=q.e?q.e:[q.v.coefficients.at(-1)].flatMap(a=>[a.estimate,a.stdError,a.lower,a.upper]).filter(v=>v!=null)}
const p=run(()=>m.rqPredictInterval(F,n2,{interval:"confidence",type:"none"}));R.pi=p.e??[...p.v.fit,...(p.v.lower??p.v.lwr),...(p.v.upper??p.v.higher??p.v.upr)];
const a=run(()=>m.rqAnova(F,m.rq(red,d,o)));R.an=a.e??[a.v.statistic,a.v.pValue];
const j=run(()=>m.rqAnova(m.rq(f,d,{...o,tau:[.25,.5,.75]})));R.multi=j.e??[j.v.statistic,j.v.pValue];return R};
const base=all(N,-10);const lab=`${s} ${f} n${n} ${JSON.stringify(o).slice(0,14)}${o.weights?" w":""}`;
for(const s0 of [0,1990,45000,1.7e12]){if(s0>1e6&&f.includes("^3"))continue;const R=run(()=>all(N,s0));if(R.e){c("fit "+s0);show("FITERR"+s0,lab,R.e);const ro=run(()=>all(O,s0));if(!ro.e)c("fitNEWERR "+s0);continue}
for(const k in base){const A=base[k],B=R.v[k];const tol=s0>1e6?1e-2:s0>1e4?1e-4:1e-5;if(typeof A==="string"||typeof B==="string"){if(A!==B){c(`${k} ${s0} err`);show(k+s0+"err",lab,typeof A==="string"?A:"ok",typeof B==="string"?B:"ok")}continue}c(`${k} ${s0} n`);const i=A.findIndex((v,i)=>!near(v,B[i],tol));if(i>=0){c(`${k} ${s0} BAD`);show(k+s0,lab,i,A.map(v=>+v.toPrecision(7)).join(),"|",B.map(v=>+v.toPrecision(7)).join())}}}
}
console.log(cnt,Date.now()-t0)
