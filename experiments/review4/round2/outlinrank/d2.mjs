import {L,run,rng,norm,J,S} from "./h.mjs";
const m=L.new;const r=rng(12);const x=Array.from({length:12},()=>+norm(r).toFixed(2));const seq=[1,1,1,0,0,1,1,1,1,0,0,0,0,1,0,0,0,1,1,1];
const sm=m;
const T={prop3:a=>m.propTest([5,12,9],[20,22,30],{alternative:a}),prop3p:a=>m.propTest([5,12,9],[20,22,30],{alternative:a,p:[.3,.4,.5]}),prop2p:a=>m.propTest([5,12],[20,22],{alternative:a,p:[.3,.4]}),
fish3:a=>m.fisherTest([[3,9,2],[8,4,5]],{alternative:a}),mh3:a=>m.mantelhaenTest([[[3,9,4],[8,4,2]],[[5,6,7],[9,3,4]]],{alternative:a}),
poi:a=>m.poissonTest(12,{T:10,alternative:a}),poi2:a=>m.poissonTest([12,5],{T:[10,9],alternative:a}),runs:a=>m.runsTest(seq,{alternative:a}),
ks1:a=>m.ksTest(x,q=>m.pnorm(q),{alternative:a}),wilmu:a=>m.wilcoxTest(x,{alternative:a,mu:.3}),cust:a=>m.tTest(x,{alternative:a,mu:.3}),
venk:a=>{const o=x.map((_,i)=>i%2);return m.rocTest(m.roc(o,x),m.roc(o,x.map((v,i)=>v+(i%3))),{alternative:a,method:"venkatraman",bootN:50})},
boot:a=>{const o=x.map((_,i)=>i%2);return m.rocTest(m.roc(o,x),m.roc(o,x.map((v,i)=>v+(i%3))),{alternative:a,method:"bootstrap",bootN:50})},
moodF:a=>m.moodTest("y~g",{y:x,g:x.map((_,i)=>i%2?"b":"a")},{alternative:a}),
fish_r1:a=>m.fisherTest([[3,9],[0,0]],{alternative:a}),ftest0:a=>m.fisherTest([[3,0],[0,5]],{alternative:a}),
};
for(const k in T)for(const a of k==="runs"?["two.sided","less","greater","positive.correlated","negative.correlated"]:["two.sided","less","greater"]){const q=run(()=>T[k](a));if(typeof q==="string"){console.log(k,a,q.slice(0,200));continue}
 const f=run(()=>m.format(q));const line=String(f).split("\n").filter(z=>/altern/i.test(z)).slice(0,3).join(" / ");console.log(k.padEnd(7),a.padEnd(9),"p="+q.pValue,"alt="+q.alternative,"| FMT:",line.slice(0,110),"| REP:",String(run(()=>m.report(q))).slice(0,120))}
const t=T.prop3("less");console.log(m.propTest([5,12,9],[20,22,30]).pValue);
// locales
const loc=Object.keys(m).filter(k=>/^locale|^(en|ja|de|fr|es|pt|zh|ko)$/i.test(k));console.log(loc);
