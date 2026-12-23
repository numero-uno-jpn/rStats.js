const { free1way, free1waySummary, free1wayConfint } = await import("/Users/umetaninaoyuki/repos/EMUYN/rStats.js/.claude/worktrees/fix1492b/src/htest/free1way.ts");
let s=12345; const u=()=>((s=(s*48271)%2147483647)/2147483647);
const Q:any={logit:(p:number)=>Math.log(p/(1-p)), probit:(p:number)=>Math.sqrt(-2*Math.log(p))*Math.cos(2*Math.PI*u()), cloglog:(p:number)=>Math.log(-Math.log(1-p)), loglog:(p:number)=>-Math.log(-Math.log(p))};
const M=2000;
for (const [link,delta,n] of [["logit",2,60],["logit",3,60],["probit",1.5,60],["cloglog",1.5,60],["cloglog",2,60],["loglog",1.5,60],["loglog",2,60],["logit",2,30],["cloglog",1.5,30],["logit",0,60],["cloglog",1e-9,60]] as const) {
  let rej=0, sumZ2=0, cover=0, nan=0, rejR=0;
  for(let r=0;r<M;r++){
    const g=Array.from({length:n},(_,i)=>i%2+1);
    const y=g.map(k=>Q[link](u())+(k===2?delta:0));
    const f=free1way(y,g,{link,mu:delta});
    const t=free1waySummary(f,{test:"Permutation"}).test!;
    if(t.pValue<0.05) rej++; sumZ2+=t.statistic**2;
    if (free1waySummary(f,{test:"Rao"}).test!.pValue<0.05) rejR++;
    if(r<600){ const ci=free1wayConfint(free1way(y,g,{link}))[0]!; if(Number.isNaN(ci[0]!)) nan++; else if(ci[0]!<=delta&&delta<=ci[1]!) cover++; }
  }
  console.log(link,delta,n,"size",(rej/M).toFixed(3),"meanZ2",(sumZ2/M).toFixed(3),"Rao size",(rejR/M).toFixed(3),"coverage",(cover/600).toFixed(3),"nan",nan);
}
