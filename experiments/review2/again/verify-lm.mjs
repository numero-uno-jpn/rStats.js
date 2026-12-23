import * as m from "../stage1/lib/rstats.mjs";
const e={y:[5.1,4.8,5.5,6.2,6.8,6.1,4.1,3.9,4.4],g:[..."aaabbbccc"],o:[0,0,0,10,10,10,0,0,0]};
console.log("F5",JSON.stringify(m.dummyCoef(m.lm("y ~ g",e,{intercept:false}),e)),JSON.stringify(m.dummyCoef(m.lm("y ~ g - 1",e),e)));
const c=[e.g.map(v=>v==="a"),e.g.map(v=>v==="b")];
for(const w of [undefined,Array(9).fill(4),[1,1,1,9,9,9,1,1,1]]){const f=m.lm("y ~ g",e,w?{weights:w}:{});const s=Math.sqrt(f.residuals.reduce((a,r,i)=>a+(w?w[i]:1)*r*r,0)/6),W=k=>[0,1,2].map(i=>w?w[3*k+i]:1).reduce((a,b)=>a+b);console.log("F6",JSON.stringify(m.seContrast(f,c)),"expected",s*Math.sqrt(1/W(0)+1/W(1)))}
console.log("F11",JSON.stringify(m.modelTables(m.aov("y ~ g + offset(o)",e),e,{type:"means"}).tables.g.values));
