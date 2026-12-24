import {N,M,O,rng,run} from "./h.mjs";
const r=rng(4),X=Array.from({length:40},()=>r.int(0,20)),y=X.map(v=>10+.5*v-.03*v*v+r.z());
const w=[];for(const m of [N,M,O])m.setWarningHandler(s=>w.push(String(s)));
for(const o of [2e7,3e7,5e7,7e7,1e8,1.5e8]){const x=X.map(v=>o+v);w.length=0;
for(const [nm,m] of [["new",N],["mid",M]]){const F=run(()=>m.rq("y ~ x + I(x^2)",{x,y},{tau:.4}));if(F.e){console.log(o,F.e);continue}
const q=run(()=>m.rqSummary(F.v,{se:"nid"})),k=run(()=>m.rqSummary(F.v,{se:"ker"})),p=run(()=>m.rqPredictInterval(F.v,{x:[o+10]},{interval:"confidence",type:"none"})),a=run(()=>m.rqAnova(F.v,m.rq("y ~ x",{x,y},{tau:.4}))),b=run(()=>m.rqAnova(m.rq("y ~ x + I(x^2)",{x,y},{tau:[.25,.5,.75]})));
const f=c=>{const {estimate:e,stdError:s}=c;return e.toPrecision(5)+"/"+(s?.toPrecision(5))};
console.log(o,nm,"nid",q.e??f(q.v.coefficients[2]),"ker",k.e??f(k.v.coefficients[2]),"pi",p.e??JSON.stringify([p.v.fit,p.v.lower,p.v.upper??p.v.higher]),"F",a.e??a.v.statistic,"multi",b.e??b.v.statistic,"warn",w.join(";").slice(0,200),q.v?.warnings,a.v?.warnings)}}
