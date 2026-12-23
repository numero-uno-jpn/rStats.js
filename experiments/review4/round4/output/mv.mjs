import {N,M,O,rng,nrm,T} from './c.mjs';
const r=rng(3),n=24;const v=f=>Array.from({length:n},(_, i)=>f(i));
const x=v(()=>nrm(r)),z=v(()=>nrm(r)),st=v(i=>"s"+(i>>1)),y=v(i=>.3*x[i]+nrm(r)*.3),V=v(()=>.05+.1*r());
const S=o=>o&&o.err?"ERR "+o.err.slice(0,100):JSON.stringify(o,(k,q)=>typeof q=="number"?(Number.isFinite(q)?+q.toPrecision(6):String(q)):q)?.slice(0,330);
for(const [lab,mods,nms] of [["none",undefined,[undefined,[],[[""]]]],["one",x.map(a=>[a]),[undefined,[1,2],[[1],[""],[null],[NaN]],["",1],[1,"",2],"x",[[""]],[""],[null]]],["two",x.map((a,i)=>[a,z[i]]),[undefined,[1,2],[1,""],[[1,2],[null,2],[3,""]],[["",""]],[[1]],[[1,2],[2,2]]]]])
 for(const L of ["std"]){const fs=[N,M,O].map(L=>T(()=>L.rmaMv(y,V,{mods,random:"~ 1 | st",data:{st}})));if(fs[0].err){console.log(lab,"FIT",fs[0].err);continue}
 for(const nm of nms)for(const ex of [{},{cr:1}]){const q=[N,M,O].map((L,i)=>S(T(()=>L.predictRmaMv(fs[i],{...(nm===undefined?{}:{newmods:nm}),...(ex.cr?{robust:L.robustRma?L.robustRma(fs[i],st):L.robust(fs[i],st)}:{})}))));console.log(lab,JSON.stringify(nm),ex.cr?"robust":"","\n  N",q[0],q[1]==q[0]?"":"\n  M "+q[1],q[2]==q[0]?"":"\n  O "+q[2])}}
const cu=(f,b)=>[N,O].map(L=>S(T(()=>{const c=L[f]([3,4,5,3,4,5,4,3].map(a=>a),{sizes:[5,5,5,5,5,5,5,5],stdDev:1,newdata:[4,5],newsizes:[5,b]});return [c.ucl??c.limits,c.newStatistics,c]})));
for(const f of ["cusum","ewma"])for(const b of ["",null,5])console.log(f,JSON.stringify(b),cu(f,b).map(s=>s.slice(0,300)).join("\n    O "));
