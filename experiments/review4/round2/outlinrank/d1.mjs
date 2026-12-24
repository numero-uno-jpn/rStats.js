import {L,run,rng,norm,J,S} from "./h.mjs";
const v=process.argv[2]??"new";const m=L[v];
const r=rng(12);const x=Array.from({length:12},()=>+norm(r).toFixed(2)),y=Array.from({length:12},()=>+(norm(r)+.8).toFixed(2));
const g=y.map((_,i)=>["a","b","c"][i%3]);const ts=Array.from({length:80},()=>0);for(let i=1;i<80;i++)ts[i]=+(ts[i-1]*.7+norm(r)).toFixed(2);
const T={
 adfTest:a=>m.adfTest(ts,{alternative:a}),ppTest:a=>m.ppTest(ts,{alternative:a}),runsTest:a=>m.runsTest(ts,{alternative:a}),dmTest:a=>m.dmTest(ts.slice(0,30),ts.slice(30,60),{alternative:a}),
 propTest:a=>m.propTest([5,12],[20,22],{alternative:a}),propTest1:a=>m.propTest([5],[20],{alternative:a}),wilcoxTest:a=>m.wilcoxTest(x,y,{alternative:a}),wilcoxCI:a=>m.wilcoxTest(x,y,{alternative:a,confInt:true}),wilP:a=>m.wilcoxTest(x,y,{alternative:a,paired:true}),
 cor:a=>m.corTest(x,y,{alternative:a}),spe:a=>m.corTest(x,y,{alternative:a,method:"spearman"}),ken:a=>m.corTest(x,y,{alternative:a,method:"kendall"}),fisher:a=>m.fisherTest([[3,9],[8,4]],{alternative:a}),ansari:a=>m.ansariTest(x,y,{alternative:a}),ansCI:a=>m.ansariTest(x,y,{alternative:a,confInt:true}),
 mh:a=>m.mantelhaenTest([[[3,9],[8,4]],[[5,6],[9,3]]],{alternative:a}),mhx:a=>m.mantelhaenTest([[[3,9],[8,4]],[[5,6],[9,3]]],{alternative:a,exact:true}),boschloo:a=>m.boschlooTest([[3,9],[8,4]],{alternative:a}),z:a=>m.zTest(x,y,{alternative:a,sigmaX:1,sigmaY:1}),z2:a=>m.zTest(x,{alternative:a,sigmaX:1}),
 poisson:a=>m.poissonTest(12,10,{alternative:a}),poisson2:a=>m.poissonTest([12,5],[10,9],{alternative:a}),mood:a=>m.moodTest(x,y,{alternative:a}),page:a=>m.pageTest(x.slice(0,6).map((q,i)=>[q,y[i],y[i+6]]),{alternative:a}),
 varT:a=>m.varTest(x,y,{alternative:a}),jt:a=>m.jonckheereTest(y,g,{alternative:a}),lbl:a=>m.lblTest([[3,9,2],[8,4,3],[2,2,7]],{alternative:a}),ks:a=>m.ksTest(x,y,{alternative:a}),ks1:a=>m.ksTest(x,"pnorm",{alternative:a}),
 roc:a=>{const o=y.map((_,i)=>i%2);return m.rocTest(m.roc(o,x),m.roc(o,y),{alternative:a})},t:a=>m.tTest(x,y,{alternative:a}),tp:a=>m.tTest(x,y,{alternative:a,paired:true}),bm:a=>m.brunnerMunzelTest(x,y,{alternative:a}),bin:a=>m.binomTest(7,20,{alternative:a}),
 dunnett:a=>m.dunnettTest(y,g,{alternative:a}),kwd:a=>m.kwManyOneDunnTest(y,g,{alternative:a}),mou:a=>m.manyOneUTest(y,g,{alternative:a}),glht:a=>m.glhtDunnett(y,g,{alternative:a}),pwt:a=>m.pairwiseTTest(y,g,{alternative:a}),pww:a=>m.pairwiseWilcoxTest(y,g,{alternative:a}),
 kwc:a=>m.kwManyOneConoverTest(y,g,{alternative:a}),frdn:a=>m.frdManyOneNemenyiTest(x.slice(0,6).map((q,i)=>[q,y[i],y[i+6]]),{alternative:a}),will:a=>m.williamsTest(y,g,{alternative:a}),shir:a=>m.shirleyWilliamsTest(y,g,{alternative:a}),
 cd:a=>m.cohensD(x,y,{alternative:a}),
};
const alts={adfTest:["stationary","explosive"],ppTest:["stationary","explosive"],page:["two.sided","greater","less"],jt:["two.sided","increasing","decreasing"],lbl:["two.sided","increasing","decreasing","less","greater"],runsTest:["two.sided","less","greater","positive.correlated","negative.correlated"]};
const only=process.argv[3]?.split(",");
for(const k in T){if(only&&!only.includes(k))continue;for(const a of alts[k]??["two.sided","less","greater"]){const q=run(()=>T[k](a));if(typeof q==="string"){console.log(k,a,q.slice(0,150));continue}
 const f=run(()=>m.format(q));const line=String(f).split("\n").filter(z=>/altern|sided|less|greater|>|H1/i.test(z)).slice(0,3).join(" / ");const p=run(()=>m.report(q));console.log(k.padEnd(9),a.padEnd(9),"alt="+q.alternative,"| FMT:",line.slice(0,130),"| REP:",String(p).slice(0,150))}}
