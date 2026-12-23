import {L,rng,kinds,ownDirect} from "./gen.mjs";
const T={line:v=>10*v,quad:v=>10*v*v,sin:v=>10*Math.sin(3*v),exp:v=>3*Math.exp(v)};
kinds.freq2=(r,n)=>{const q=.5+.35*r.u(),c=r.int(0,40);return Array.from({length:n},()=>r.u()<q?c:r.int(0,40))};
kinds.year=(r,n)=>Array.from({length:n},()=>r.u()<.5?2020:r.int(2010,2024));
for(const [want,sd0] of [["year",67],["freq2",126],["freq2",49],["score7",800],["year",352],["freq",710],["year",796],["age",18],["year",370],["zero",922]]){const r=rng(sd0*37+3);for(const k of ["freq","zero","dose","ageheap","freq2","year","age","score7","uniform","lognorm","round1"]){const n=r.pick([12,20,30,40,60,100]);const x=kinds[k](r,n),lo=Math.min(...x),hi=Math.max(...x);if(lo===hi)continue;const tn=r.pick(Object.keys(T)),sd=.5,F=v=>T[tn]((v-lo)/(hi-lo)),tr=x.map(F),y=tr.map(v=>v+sd*r.z()*(r.u()<.08?8:1));
const sm=r.u()<.6;const o=sm?{span:r.pick([.5,2/3,.75]),degree:r.int(1,2),family:"symmetric"}:{span:r.pick([.5,2/3,.75]),degree:r.int(1,2)};
if(k!==want)continue;const g=Array.from({length:60},(_,i)=>lo+(hi-lo)*(i+.5)/60);
const u=[...new Set(x)].sort((a,b)=>a-b);console.log("==",k,sd0,n,tn,JSON.stringify(o));console.log("x:n(y)",u.map(v=>v+":"+x.filter(q=>q===v).length+(x.filter(q=>q===v).length<4?"("+x.map((q,i)=>q===v?y[i].toFixed(1):0).filter(q=>q).join(",")+")":"")).join(" "));
const R={};for(const [nm,l,oo] of [["old",L.old,o],["mid",L.mid,o],["new",L.new,o],["dir",L.new,{...o,surface:"direct"}]]){const f=l.loess(x,y,oo);const p=l.predictLoess(f,g,{se:true});const E=p.fit.map((v,i)=>Math.abs(v-F(g[i]))),j=E.reduce((b,v,i)=>v>E[b]||Number.isNaN(E[b])?i:b,0);
console.log(nm,f.surface,"s",f.s.toFixed(2),"at data",u.map(v=>f.fitted[x.indexOf(v)].toFixed(1)).join(" "),"| worst at",g[j].toFixed(2),p.fit[j].toFixed(2),"se",p.se[j].toFixed(2),"true",F(g[j]).toFixed(2),f.warnings.map(w=>w.slice(0,62)))}
}}
console.log("speed");for(const [n,q] of [[100,3],[200,3],[200,4],[200,5]])for(const k of ["old","mid","new"])for(const surface of ["interpolate","direct"]){const t=performance.now();const f=L[k].loess(Array.from({length:n},(_,i)=>i),Array.from({length:n},(_,i)=>i%7),{span:q/n,surface});console.log(n,q,k,surface,f.surface,f.s,f.oneDelta,(performance.now()-t).toFixed(0)+"ms")}
