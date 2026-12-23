import {attempt} from "./h.mjs";
const M={};for(const L of ["new","mid","old"]){M[L]=await import("../lib/"+L+".mjs");M[L].setWarningHandler?.(()=>{})}
const S=v=>JSON.stringify(v,(k,x)=>typeof x==="number"?(Number.isFinite(x)?+x.toPrecision(6):String(x)):x);
const n=24,t=Array.from({length:n},(_,i)=>1+((i*7)%19)+(i%3)*.25),st=t.map((_,i)=>i%4===0?0:1),x=t.map((_,i)=>((i*5)%11)/3),g=t.map((_,i)=>i%6),w=t.map((_,i)=>1+i%3),t0=t.map(v=>v*.2);
const D={t,st,x,g,w,t0,id:t.map((_,i)=>i%8),fs:t.map((_,i)=>i%2+1)};
const put=(k,i,v)=>({...D,[k]:D[k].map((u,j)=>j===i?v:u)});
const rm=i=>Object.fromEntries(Object.entries(D).map(([k,v])=>[k,v.filter((_,j)=>j!==i)]));
const fits={cox:(m,d)=>{const f=m.coxph("Surv(t0,t,st)~x+strata(fs)+cluster(g)",d,{weights:"w",id:"id"});return [f.loglik,f.coefficients,f.se,f.rscore,f.n,f.nId]},
 coxid:(m,d)=>{const f=m.coxph("Surv(t0,t,st)~x+strata(fs)",d,{weights:"w",id:"id",robust:true});return [f.loglik,f.coefficients,f.robustSe??f.se,f.n,f.nId,m.coxphResiduals(f,{type:"dfbeta",collapse:true})]},
 surv:(m,d)=>{const f=m.survfit("Surv(t0,t,st)~fs",d,{weights:"w",id:"id"});return [f.surv??f.groups?.map(q=>[q.time,q.surv,q.stdErr]),f.time]},
 diff:(m,d)=>{const f=m.survdiff("Surv(t,st)~g+strata(fs)",d);return [f.chisq??f.statistic,f.observed??f.obs]},
 sreg:(m,d)=>{const f=m.survreg("Surv(t,st)~x+strata(fs)+cluster(g)",d,{weights:"w"});return [f.loglik,f.coefficients,f.se,f.scale]},
 coxme:(m,d)=>{const f=m.coxme("Surv(t,st)~x+(1|g)",d,{weights:"w"});return [f.loglik,f.coefficients]},
 frail:(m,d)=>{const f=m.coxph("Surv(t,st)~x+frailty(g)",d,{weights:"w"});return [f.loglik,f.coefficients]},
 zph:(m,d)=>{const f=m.coxph("Surv(t0,t,st)~x+strata(fs)",d,{weights:"w"});return m.coxZph(f).chisq},
 clog:(m,d)=>{const f=m.clogit(d.st,d.x.map(v=>[v]),d.g);return [f.loglik,f.coefficients]},
 sf:(m,d)=>{const f=m.coxph("Surv(t0,t,st)~x+strata(fs)",d,{weights:"w"});const q=m.survfitCoxph(f,{newdata:{x:[1],fs:[1]}});return [q.surv,q.stdErr]},
};
for(const [fn,f] of Object.entries(fits))for(const k of ["t","t0","st","x","g","w","id","fs"]){for(const v of ["",null,NaN,undefined]){const o=["new","mid","old"].map(L=>{const m=M[L];const r=S(attempt(()=>f(m,rm(5))));const q=S(attempt(()=>f(m,put(k,5,v))));const full=S(attempt(()=>f(m,D)));return q===r?"removed":q===full?"kept(unused?)":/^"ERR/.test(q)?q.slice(0,110):"DIFF"+q.slice(0,60)});if(!(o[0]==="removed"))console.log(fn,k,S(v),o.join(" || "))}}
console.log("=====");
for(const [fn,f] of Object.entries(fits))console.log(fn,S(attempt(()=>f(M.new,D))).slice(0,150));
for(const L of ["new","mid","old"]){const m=M[L];
 const ids=[10,2,1,11,99,3,10,2,1,11,3,20,...Array(12).fill(0).map((_,i)=>i%2?4:30)];const DD={...D,id:ids,x:D.x.map((v,i)=>i===4?null:v)};
 const f=m.coxph("Surv(t0,t,st)~x",DD,{id:"id",robust:true});const mr=m.coxphResiduals(f,{type:"dfbeta"}).map(v=>v[0]);const u=[...new Set(ids.filter(v=>v!==99))].sort((a,b)=>a-b);const kept=ids.filter((_,i)=>i!==4);
 console.log(L,"collapse",S(m.coxphResiduals(f,{type:"dfbeta",collapse:true}).map(v=>v[0])),"\n  want",S(u.map(k=>mr.reduce((s,v,i)=>s+(kept[i]===k?v:0),0))));
 // id array, with "" 
 const f2=attempt(()=>m.coxph("Surv(t0,t,st)~x",D,{id:D.id.map((v,i)=>i===5?"":v),robust:true}));console.log(L,"id array ''",typeof f2==="string"?f2:[f2.n,f2.nId]);
 const s2=attempt(()=>m.survfit("Surv(t0,t,st)~1",D,{id:D.id.map((v,i)=>i===5?"":v),weights:D.w.map((v,i)=>i===6?"":v)}));console.log(L,"survfit arrays",typeof s2==="string"?s2:[s2.n,s2.surv?.length]);
 // survSplit
 const B={id:[1,2,3,4],time:[5,8,12,3],status:[1,0,1,1],x:[1,2,3,4]};
 for(const [k,v] of [["status",""],["status",null],["time",""],["time",null],["id",""],["x",""]]){const a=attempt(()=>m.survSplit("Surv(time,status)~.",{...B,[k]:B[k].map((u,i)=>i===1?v:u)},{cut:[4,9]}));const c=attempt(()=>m.survSplit("Surv(time,status)~.",{...B,[k]:B[k].map((u,i)=>i===1?NaN:u)},{cut:[4,9]}));console.log(L,"split",k,S(v),S(a)===S(c)?"same as NaN":S(a).slice(0,330)+"  NaN: "+S(c).slice(0,300))}
}

console.log("--- tmerge");
for(const L of ["new","mid","old"]){const m=M[L];
const d1={id:[1,2,3,4],futime:[10,12,8,9],x:[1,2,3,4]},d2={id:[1,1,2,3,3],day:[2,5,4,3,6],v:[1.5,2.5,3,4,5],e:[0,1,1,0,1]};
const run=(a,b)=>{const q=m.tmerge(a,b,{id:"id",...{}} );return q};
const call=(a,b)=>{const base=m.tmerge(a,a,{id:"id",tstop:"futime",terms:{}});return base};
try{console.log(L,Object.keys(m.tmerge(d1,d1,{id:"id",event:{}})))}catch(e){console.log(L,e.message)}}
