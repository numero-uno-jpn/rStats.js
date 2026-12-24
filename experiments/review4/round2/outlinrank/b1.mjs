import {L,run,rng,norm,J,S,strip} from "./h.mjs";
const r=rng(21);
const pv=q=>typeof q==="string"?q:[q.statistic,q.pValue,q.estimate,q.confInt];
const near=(a,b,tol=1e-6)=>{if(typeof a==="string"||typeof b==="string")return a===b;const A=[a].flat(3),B=[b].flat(3);return A.length===B.length&&A.every((v,i)=>v===B[i]||(Number.isNaN(v)&&Number.isNaN(B[i]))||v===undefined&&B[i]===undefined||Math.abs(v-B[i])<=tol*(1+Math.abs(B[i])))};
const tests={
 wil2:(m,x,y)=>pv(m.wilcoxTest(x,y)).slice(0,2), wil2e:(m,x,y)=>pv(m.wilcoxTest(x,y,{exact:false,correct:false,alternative:"less"})).slice(0,2),
 wilp:(m,x,y)=>pv(m.wilcoxTest(x,y,{paired:true})).slice(0,2),
 wilpe:(m,x,y)=>pv(m.wilcoxTest(x,y,{paired:true,exact:false})).slice(0,2),
 krus:(m,x,y)=>pv(m.kruskalTest([...x,...y],[...x.map((_,i)=>i%2?"a":"b"),...y.map(()=>"c")])).slice(0,2),
 fried:(m,x,y)=>pv(m.friedmanTest(x.map((v,i)=>[v,y[i],x[(i+1)%x.length]]))).slice(0,2),
 bm:(m,x,y)=>pv(m.brunnerMunzelTest(x,y)).slice(0,2),
 ks:(m,x,y)=>pv(m.ksTest(x,y)).slice(0,2),
 mood:(m,x,y)=>pv(m.moodTest(x,y)).slice(0,2),
 jt:(m,x,y)=>pv(m.jonckheereTest([...x,...y],[...x.map((_,i)=>i%2?1:2),...y.map(()=>3)])).slice(0,2),
 spear:(m,x,y)=>pv(m.corTest(x,y,{method:"spearman"})).slice(0,2), kend:(m,x,y)=>pv(m.corTest(x,y,{method:"kendall"})).slice(0,2),
 ans:(m,x,y)=>pv(m.ansariTest(x,y)).slice(0,2),
 dunn:(m,x,y)=>{const q=m.kwAllPairsDunnTest([...x,...y],[...x.map((_,i)=>i%2?1:2),...y.map(()=>3)]);return q.pValue},
 quade:(m,x,y)=>pv(m.quadeTest(x.map((v,i)=>[v,y[i],x[(i+1)%x.length]]))).slice(0,2),
 sign:(m,x,y)=>pv(m.signTest(x,y,{paired:true})).slice(0,2),
};
const tr={ "k/10":k=>k/10,"k*.1":k=>k*.1,"1e12+k/10":k=>1e12+k/10,"5e12+":k=>5e12+k/10,"2e10+k/100":k=>2e10+k/100,"4.2e9+k/10":k=>4.2e9+k/10,"1e6k":k=>k*1e6,"k*1e-6":k=>k*1e-6,"45000+k/10":k=>45000+k/10,"1e13+k/8":k=>1e13+k/8,"-3e12-k/10":k=>-3e12+k/10,"3e14":k=>3e14+k/2};
for(const v of ["new","mid","old"]){const m=L[v];const bad={};const ex={};
 const r=rng(21);
 for(let it=0;it<60;it++){const n=6+Math.floor(r()*8);const x=Array.from({length:n},()=>Math.floor(r()*25)),y=Array.from({length:n},()=>Math.floor(r()*25)+2);
  for(const t in tests){const ref=run(()=>tests[t](m,x,y));for(const s in tr){const a=run(()=>tests[t](m,x.map(tr[s]),y.map(tr[s])));if(!near(a,ref)){const k=t+" "+s;bad[k]=(bad[k]??0)+1;ex[k]??=J([a,ref,x,y])}}}}
 console.log(v,bad);if(v==="new")for(const k in ex)console.log(k,ex[k].slice(0,300))}
