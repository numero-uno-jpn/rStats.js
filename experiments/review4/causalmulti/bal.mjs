import {N,O,rng,T,show} from "./u.mjs";
const u=rng(11),n=40;const tr=Array.from({length:n},(_,i)=>i%2),x=tr.map(t=>+(t+u.n()).toFixed(2)),z=tr.map(t=>+(40+10*u.n()).toFixed(0)),g=tr.map(()=>["a","b","c"][u.i(3)]),b=tr.map(()=>u.i(2)),w=tr.map(()=>u.i(4));
const js=v=>JSON.stringify(v,(k,v)=>k==="dataUsage"?undefined:typeof v==="number"?+v.toPrecision(10):v);
const cov={x,z,g,b};
const eq=(t,a,b)=>{const A=js(T(a)),B=js(T(b));show(t,A===B?"ok":["DIFF",A.slice(0,500),B.slice(0,500)])};
for(const binary of ["raw","std"])for(const estimand of ["ATT","ATC","ATE","ATO"]){eq("bal old "+binary+estimand,()=>N.balTab(tr,cov,{weights:w,estimand,binary}),()=>O.balTab(tr,cov,{weights:w,estimand,binary}));
eq("bal unit",()=>N.balTab(tr,cov,{weights:w.map(v=>v*1e170),estimand,binary}),()=>N.balTab(tr,cov,{weights:w,estimand,binary}));
eq("bal unit",()=>N.balTab(tr,cov,{weights:w.map(v=>v*1e-170/7),estimand,binary}),()=>N.balTab(tr,cov,{weights:w,estimand,binary}));
eq("bal typed",()=>N.balTab(Int32Array.from(tr),{...cov,x:Float64Array.from(x)},{weights:Float64Array.from(w),estimand,binary}),()=>N.balTab(tr,cov,{weights:w,estimand,binary}));}
const p=tr.map((_,i)=>i).sort((a,b)=>(a*17%40)-(b*17%40));const P=v=>p.map(i=>v[i]);
eq("bal perm",()=>N.balTab(P(tr),{x:P(x),z:P(z),g:P(g),b:P(b)},{weights:P(w)}),()=>N.balTab(tr,cov,{weights:w}));
const m=N.match(tr,x,{caliper:.5}),mo=O.match(tr,x,{caliper:.5});eq("bal match",()=>N.balTab(tr,cov,{match:m}),()=>O.balTab(tr,cov,{match:mo}));
for(const method of ["glm","cbps","ipt","ebal"])for(const estimand of ["ATE","ATT","ATC"]){const W=N.weightit(tr,cov,{method,estimand}),V=O.weightit(tr,cov,{method,estimand});eq("wi "+method+estimand,()=>W,()=>V);eq(" bal",()=>N.balTab(tr,cov,{weightit:W}),()=>O.balTab(tr,cov,{weightit:V}));eq(" trim",()=>N.trimWeights(W,{at:3,lower:true}),()=>O.trimWeights(V,{at:3,lower:true}));eq(" trim.9",()=>N.trimWeights(W,{at:.9}),()=>O.trimWeights(V,{at:.9}));if(N.weightSummary)eq(" sum",()=>N.weightSummary(W),()=>O.weightSummary(V));}
show("wt neg",T(()=>N.balTab(tr,cov,{weights:w.map((v,i)=>i==3?-1:v)})),T(()=>N.balTab(tr,cov,{weights:w.map((v,i)=>i==3?null:v)})));
// tableOneSmd
eq("smd miss",()=>N.tableOneSmd(["",null,NaN,...x],[0,1,1,...tr]),()=>O.tableOneSmd(x,tr));
eq("smd grp null",()=>N.tableOneSmd([5,6,...x],[null,NaN,...tr]),()=>O.tableOneSmd(x,tr));
eq("smd grp ''",()=>N.tableOneSmd([5,6,...x],["","",...tr]),()=>O.tableOneSmd(x,tr));
eq("smd fac",()=>N.tableOneSmd(["a",...g],[null,...tr],{factor:true}),()=>O.tableOneSmd(g,tr,{factor:true}));
eq("smd fac num",()=>N.tableOneSmd(Int32Array.from(b),tr,{factor:true}),()=>O.tableOneSmd(b,tr,{factor:true}));
eq("smd fac ''",()=>N.tableOneSmd(["",...b],[1,...tr],{factor:true}),()=>O.tableOneSmd(["",...b],[1,...tr],{factor:true}));
eq("smd str grp",()=>N.tableOneSmd(x,tr.map(t=>t?"T":"C")),()=>O.tableOneSmd(x,tr));
eq("smd str grp miss",()=>N.tableOneSmd([9,...x],["",...tr.map(t=>t?"T":"C")]),()=>O.tableOneSmd([9,...x],["",...tr.map(t=>t?"T":"C")]));
show("bal blank cov",T(()=>N.balTab(tr,{x:x.map((v,i)=>i==2?"":v)}).diffUn),T(()=>N.balTab(tr,{x:x.map((v,i)=>i==2?null:v)}).diffUn),T(()=>N.balTab(tr,{x:x.map((v,i)=>i==2?NaN:v)}).diffUn),"old",T(()=>O.balTab(tr,{x:x.map((v,i)=>i==2?"":v)}).diffUn),T(()=>O.balTab(tr,{x:x.map((v,i)=>i==2?null:v)}).diffUn));
show("trim",T(()=>N.trimWeights([1,2,NaN,3,9,4,5],{at:2})),T(()=>N.trimWeights([NaN,1,2,3,9,4,5],{at:2})),T(()=>N.trimWeights(["",1,2,3,9,4,5],{at:2})),T(()=>N.trimWeights([1,2,3,9,4,5],{at:2})));
show("weightit blank",T(()=>N.weightit(tr,{x:x.map((v,i)=>i==2?"":v)}).weights?.slice(0,3)),T(()=>O.weightit(tr,{x:x.map((v,i)=>i==2?"":v)}).weights?.slice(0,3)));
