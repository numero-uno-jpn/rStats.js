import {L,run,rng,norm,J,S} from "./h.mjs";
const eps=(m,g,P)=>run(()=>m.powerStratify(200,1.25,g,P??g.map(()=>.5),.5,g.map(()=>1)));
for(const v of ["new","mid","old"]){const m=L[v];
 console.log(v,"six .17",S(eps(m,Array(6).fill(.17))),"20x.05",S(eps(m,Array(20).fill(.05))),"20 strata sum .92",S(eps(m,Array(20).fill(.046))),"100 strata sum .55",S(eps(m,Array(100).fill(.0055))),"3x.33",S(eps(m,Array(3).fill(.33))),"2 sum .985",S(eps(m,[.5,.485])),"4 .98",S(eps(m,[.25,.25,.25,.23])),
 "epi",S(run(()=>m.powerEpiInt(139,3,.505,{p00:.25,p01:.25,p10:.25,p11:.23}))));
 // emmeans tukey df 2
 const d={y:[],t:[],s:[]};const yy=[[1,3,4.2],[2.1,2.9,6]];for(let s=0;s<2;s++)for(let t=0;t<3;t++){d.y.push(yy[s][t]);d.t.push("t"+t);d.s.push("s"+s)}
 for(const u of [1,.1,1e-3,1e3,3]){const q=run(()=>{const f=m.lmer("y~t+(1|s)",{...d,y:d.y.map(z=>z*u)});const e=m.emmSummary(m.contrast(m.emmeans(f,"t"),"pairwise"),{infer:[true,true]});return [e.data.df,e.data["p.value"],e.data["lower.CL"].map(z=>z/u)]});console.log(v,"kr",u,S(q))}
 const yb=[[1,2,3,4,5,6],[2,2,2,2,7,5]];
 for(const u of [1,.1,1/3,1e-6,7])console.log(v,"boot",u,S(run(()=>{const q=m.bootTTOST(yb[0].map(z=>z*u),yb[1].map(z=>z*u),{eqb:1*u,paired:true,R:499,seed:42,bootCi:"stud"});return [q.smd,q.pValue]}),260));
 // icc
 console.log(v,"icc",S(run(()=>m.icc(Array.from({length:6},(_,i)=>[i,i+1,i*2,i===2?"":3]))),260));
 // smoothRoc on a line
 const c=[0,0,0,0,1,1],x=[1,2,3,4,2.5,2.5];for(const q of [[c,x],[c.map(z=>1-z),x],[[0,0,1,1,1],[2,2,1,3,4]],[[0,0,0,1,1,1],[1,1,1,2,2,2]]])console.log(v,"sroc",S(run(()=>m.smoothRoc(m.roc(...q)).auc)));
}
