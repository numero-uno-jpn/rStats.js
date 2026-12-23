import {L,N,O,M,js,t,u,z,short,seed} from "./common.mjs";
const R=(lab,f)=>{const r={};for(const [k,m] of Object.entries(L))r[k]=t(()=>m.report(f(m)));const o=t(()=>f(N));if(typeof o==="string"){console.log(lab,o);return}console.log("\n"+lab,"alt",o.alternative,"est",js(o.estimate),"ci",js(o.confInt));console.log("  new:",r.new);if(r.mid!==r.new)console.log("  mid:",r.mid);if(r.old!==r.new)console.log("  old:",r.old)};
const x=[5.1,4.9,6.2,5.8,6,5.5],y=[4.1,5,4.4,4.8,5.2,4.6];
for(const a of ["less","greater","two.sided"]) try {
 R("t",m=>m.tTest(x,y,{alternative:a}));
 R("wilcox ci",m=>m.wilcoxTest(x,y,{alternative:a,confInt:true}));
 R("wilcox",m=>m.wilcoxTest(x,y,{alternative:a}));
 R("fisher ok",m=>m.fisherTest([[8,2],[3,7]],{alternative:a}));
 R("fisher 0 cell",m=>m.fisherTest([[8,0],[3,7]],{alternative:a}));
 R("fisher 0 cell b",m=>m.fisherTest([[0,8],[7,3]],{alternative:a}));
 R("var",m=>m.varTest(x,y,{alternative:a}));
 R("binom",m=>m.binomTest(7,10,{alternative:a}));
 R("cor",m=>m.corTest(x,y,{alternative:a}));
 R("poisson",m=>m.poissonTest(0,{T:10,alternative:a}));
 R("ansari",m=>m.ansariTest([1,2,3,4,5,-3],[2,-1,4,6,-7,3],{alternative:a,confInt:true}));
 R("mood",m=>m.moodTest(x,y,{alternative:a}));
 R("wilcox infinite",m=>m.wilcoxTest([1,2,3],[4,5,6],{alternative:a,confInt:true,confLevel:.9}));
 R("mh",m=>m.mantelhaenTest([[[8,2],[3,7]],[[5,1],[2,6]]],{alternative:a}));
} catch(e){console.log("STOP",a,e.message)}
