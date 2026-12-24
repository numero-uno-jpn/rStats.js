import {N,O,rng,T,show,rel} from "./u.mjs";
const u=rng(33);const S=a=>a.reduce((x,y)=>x+y,0);
const n=30,vals=Array.from({length:n},()=>[["a","b","c"][u.i(3)],["x","y"][u.i(2)],["p","q","r","s"][u.i(4)]]);const t={rows:null,cols:["A","B","C"],values:vals};
for(const lambda of ["indicator","adjusted","Burt"])for(const o of [{},{supcol:[3]},{subsetcat:[1,2,4,5,7]}]){const m=T(()=>N.mjca(t,{lambda,...o}));if(typeof m=="string"){show(m);continue}const f=x=>{const v=x?.values??x;return Array.isArray(v)?v.slice(0,3).map(r=>S(r)):v};show(lambda,o,"sum rowcor",f(m.rowcor),"sum colcor",f(m.colcor),"rowctr colsum",T(()=>{const v=m.rowctr.values??m.rowctr;return v[0].map((_,j)=>S(v.map(r=>r[j])))}),"dist vs norm",m.rowdist.slice(0,2),(m.rowpcoord.values??m.rowpcoord).slice(0,2).map(r=>Math.hypot(...r)))}
// ca coord
const tab=[[10,5,3,1],[2,8,6,4],[1,3,9,9],[4,4,4,2]];const c=N.ca(tab,{nd:1});show(T(()=>N.caCoord(c,{type:"principal"})),T(()=>N.caCoord(N.ca(tab),{type:"rowgreen"}).rows?.values?.length));
// kmeans / dist
show(T(()=>N.kmeans([1,2,"",9,10],2)),T(()=>N.kmeans(Float64Array.from([1,2,9,10]),Float64Array.from([1,9])).cluster),T(()=>N.kmeans([[1,2],[2,1],[9,9],[8,9]].map(r=>Float64Array.from(r)),2).size));
const X=Array.from({length:8},()=>[u.n(),u.n(),u.n()]);const D=N.dist(X);
show(T(()=>N.dist(Float64Array.from([1,2,4])).values),T(()=>N.dist(X.map(r=>Float64Array.from(r))).values.every((v,i)=>v==D.values[i])),T(()=>N.dist({a:X.map(r=>r[0]),b:X.map(r=>r[1]),c:X.map(r=>r[2])}).values.every((v,i)=>v==D.values[i])),T(()=>N.dist({values:[1,2,3],rows:[4,5,6]}).values),T(()=>O.dist({values:[1,2,3],rows:[4,5,6]}).values));
show("prcomp cols named values",T(()=>N.prcomp([[1,2],[2,3.5],[3,3]]).sdev));
const M=X.map(a=>X.map(b=>Math.sqrt(a.reduce((s,v,i)=>s+(v-b[i])**2,0))));show("iso",T(()=>N.isoMDS(M).stress),T(()=>N.isoMDS(D).stress),T(()=>O.isoMDS(D).stress),"asym rounding",T(()=>{const Q=M.map((r,i)=>r.map((v,j)=>i<j?v*(1+2e-16):v));return N.isoMDS(Q).stress}));
// 1-cor by hand: is x.y/(|x||y|) symmetric
{const c=X.map(a=>X.map(b=>{const na=Math.sqrt(a.reduce((s,v)=>s+v*v,0)),nb=Math.sqrt(b.reduce((s,v)=>s+v*v,0));return 1-a.reduce((s,v,i)=>s+v/na*(b[i]/nb),0)}));const c2=X.map(a=>X.map(b=>{const na=Math.sqrt(a.reduce((s,v)=>s+v*v,0)),nb=Math.sqrt(b.reduce((s,v)=>s+v*v,0));return 1-a.reduce((s,v,i)=>s+v*b[i],0)/na/nb}));show("cos",T(()=>N.isoMDS(c).stress),T(()=>N.isoMDS(c2).stress),"cmdscale",T(()=>N.cmdscale(c2)&&"ok"),"sammon",T(()=>N.sammon(c2).stress),"asDist",T(()=>N.isoMDS(N.asDist(c2)).stress))}
// manova names and missing
const g=X.map((_,i)=>"ab"[i%2]);const md={y1:X.map(r=>r[0]),y2:X.map(r=>r[1]),g};const f=T(()=>N.manovaSummary(N.manova("cbind(y1,y2) ~ g",md)).stats?.values??N.manovaSummary(N.manova("cbind(y1,y2) ~ g",md)));show("manova",JSON.stringify(f).slice(0,250),JSON.stringify(T(()=>{const q=O.manovaSummary(O.manova("cbind(y1,y2) ~ g",md));return q.stats?.values??q})).slice(0,250));
const mm={y1:[9,...md.y1],y2:["",...md.y2],g:["a",...g]};show(JSON.stringify(T(()=>{const q=N.manovaSummary(N.manova("cbind(y1,y2) ~ g",mm));return q.stats?.values??q})).slice(0,250),JSON.stringify(T(()=>{const q=N.manovaSummary(N.manova("cbind(as.numeric(y1),as.numeric(y2)) ~ g",mm));return q.stats?.values??q})).slice(0,250));
