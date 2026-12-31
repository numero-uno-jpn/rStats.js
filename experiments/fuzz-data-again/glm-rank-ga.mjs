import { makeCase, scripts } from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/cases.mjs";
const T=process.env.T,k=+process.argv[2],A=await import(`${T}/r1521.mjs`),B=await import(`${T}/next.mjs`);
const run=(L,c,at)=>{try{const m=new Function("R",c.slice(0,at+1).join("\n")+"\nreturn fit;")(L);let a;try{a=L.glmAnova(m).table}catch(e){a=String(e)}return {m,a}}catch(e){return {err:String(e).slice(0,100)}}};
const near=(a,b)=>JSON.stringify(a)===JSON.stringify(b);let n=0,fitd=0,and=0,err=0,rk=0,dw=0,db=0;const ex=[],end=Date.now()+50000;
for(let s=2720000000+k*1e6;Date.now()<end;s++){const t=scripts(makeCase("glm",s,false));const c=t.js.slice(t.js.indexOf("const d = ")).split("\n"),at=c.findIndex(l=>l.startsWith("const fit"));const a=run(A,c,at),b=run(B,c,at);n++;
if(a.err||b.err){if(a.err!==b.err){err++;ex.push([s,a.err,b.err])}continue}
const g=b.m.deviance-a.m.deviance,tol=1e-6*(1+Math.abs(a.m.deviance));if(g>tol)dw++;if(g<-tol)db++;if(a.m.rank!==b.m.rank)rk++;
const f=!near([...a.m.coefficients],[...b.m.coefficients])||a.m.dfResidual!==b.m.dfResidual,h=!near(a.a,b.a);if(f)fitd++;if(h)and++;if(f||h)ex.push([s,"rank",a.m.rank,b.m.rank,"dev",a.m.deviance,b.m.deviance,"conv",a.m.converged,b.m.converged,h?"anova":""])}
console.log(JSON.stringify({k,n,fitd,and,rk,err,devWorse:dw,devBetter:db}));ex.slice(0,12).forEach(e=>console.log("  ",JSON.stringify(e)));
