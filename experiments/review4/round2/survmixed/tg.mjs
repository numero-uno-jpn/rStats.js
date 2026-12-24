import {attempt} from "./h.mjs";
const M={};for(const L of ["new","mid","old"]){M[L]=await import("../lib/"+L+".mjs");M[L].setWarningHandler?.(()=>{})}
const S=v=>JSON.stringify(v,(k,x)=>typeof x==="number"?(Number.isFinite(x)?+x.toPrecision(6):String(x)):x);
const d1={id:[1,2,3,4],futime:[10,12,8,9],status:[1,0,1,1],x:[1,2,3,4]},d2={id:[1,1,2,3,3,1],day:[2,5,4,3,6,7],v:[1.5,2.5,3,4,5,6]};
const types=["tdc","cumtdc","event","cumevent"];
const run=(m,a,b,ty)=>{const t1=m.tmerge(a,a,{id:"id",ops:{death:{type:"event",time:"futime",value:"status"}}});const t2=m.tmerge(t1,b,{id:"id",ops:{v:{type:ty,time:"day",value:"v"}}});return [t2,m.tmergeCounts(t2)]};
const put=(D,k,i,v)=>({...D,[k]:D[k].map((u,j)=>j===i?v:u)});
const rm=(D,i)=>Object.fromEntries(Object.entries(D).map(([k,v])=>[k,v.filter((_,j)=>j!==i)]));
for(const ty of types){console.log(ty,S(run(M.new,d1,d2,ty)[0]));for(const [w,D,i] of [["2",d2,1],["1",d1,1]])for(const k of Object.keys(D)){ if(w==="1"&&k==="x")continue;
 const go=(m,v)=>S(attempt(()=>w==="2"?run(m,d1,put(D,k,i,v),ty):run(m,put(D,k,i,v),d2,ty)));
 for(const L of ["new","mid","old"]){const nan=go(M[L],NaN),nul=go(M[L],null),em=go(M[L],"");const nn=s=>s.replace(/""|null/g,'"NaN"');if(L!=="new"&&nn(nan)===nn(em))continue;
  if(!(nn(nan)===nn(nul)&&nn(nan)===nn(em)))console.log(ty,"data"+w,k,L,"\n  NaN",nan.slice(0,300),"\n  null",nul.slice(0,300),"\n  ''",em.slice(0,300))}}}
// text ids and boolean status
const m=M.new;console.log(S(attempt(()=>m.survSplit("Surv(t,s)~.",{t:[5,8],s:[true,""]},{cut:[3]}))),S(attempt(()=>m.coxph("Surv(t,s)~x",{t:[5,8,3,4,6],s:[true,"",true,false,true],x:[1,2,3,1,2]}).n)));
