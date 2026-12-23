import {N,M,O,rng,run} from "./h.mjs";
const r=rng(4),X=Array.from({length:40},()=>r.int(0,20)),y=X.map(v=>10+.5*v-.03*v*v+r.z());
const P=(v)=>Array.isArray(v)?v.map(q=>+q.toPrecision(6)).join():v;
for(const [o,u] of [[0,1],[3e6,1],[1e7,1],[1e8,1],[1e9,1],[1.7e12,1],[1.7e12,8.64e7],[1.7e12,3.6e6],[1.7e12,6e4],[1.7e12,1000],[1.7e9,3600],[1.7e9,60],[1.7e9,1]]){const x=X.map(v=>o+u*v);
for(const [nm,m] of [["new",N],["mid",M],["old",O]]){const F=run(()=>m.rq("y ~ x + I(x^2)",{x,y},{tau:.4}));if(F.e){console.log(o,u,nm,"FIT",F.e);continue}
const q=run(()=>m.rqSummary(F.v,{se:"nid"})),p=run(()=>m.rqPredictInterval(F.v,{x:[o+10*u]},{interval:"confidence",type:"none"})),a=run(()=>m.rqAnova(F.v,m.rq("y ~ x",{x,y},{tau:.4}))),k=run(()=>m.rqSummary(F.v,{se:"rank"}));
console.log(o,u,nm,F.v.warnings.join(";").slice(0,60),"|t",q.e??P([q.v.coefficients[2].statistic??q.v.coefficients[2].tValue]),"|pi",p.e??P([...p.v.fit,...(p.v.lower??[]),...(p.v.upper??p.v.higher??[])]),"|F",a.e??P([a.v.statistic]),"|rank*u2",k.e??P([k.v.coefficients[2].lower*u*u,k.v.coefficients[2].upper*u*u]))}}
