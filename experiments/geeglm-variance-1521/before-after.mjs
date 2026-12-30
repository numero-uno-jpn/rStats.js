import { makeCase, scripts } from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/cases.mjs";
import * as A from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/lib/v1.52.0-fix-fbaa76e57.mjs";
import * as B from "/private/tmp/claude-501/s/286175318182/scratchpad/next.mjs";
const [from,to]=process.argv.slice(2).map(Number);let n=0,err=0,errDiff=0,nanA=0,nanB=0,max=0,big=[],tA=0,tB=0,coef=0,ex=[],neg=0;
for(let s=from;s<to;s++){let c,src;try{c=makeCase("geeglm",s);const t=scripts(c);src=typeof t==="string"?t:t.js??t[0];}catch(e){if(!ex.length)ex.push("gen "+e.message);continue}
 const m=/^([\s\S]*?const fit = [^\n]*\n)/.exec(src.replace(/import[^\n]*\n/,""));if(!m){if(!ex.length)ex.push(src.slice(0,200));continue}
 const f=new Function("R",m[1].replace(/^\s*export /gm,"")+"\nreturn fit;");let a,b,ea,eb,t=performance.now();try{a=f(A)}catch(e){ea=e.message}tA+=performance.now()-t;t=performance.now();try{b=f(B)}catch(e){eb=e.message}tB+=performance.now()-t;
 if(ea||eb){err++;if(ea!==eb)errDiff++;if(ex.length<2)ex.push(ea+" | "+eb);continue}n++;
 if(JSON.stringify(a.coefficients)!==JSON.stringify(b.coefficients))coef++;
 a.coefficients.forEach((_,i)=>{const u=a.covariance[i][i],v=b.covariance[i][i],mv=a.modelCovariance[i][i];if(u<0){nanA++;if(ex.length<6)ex.push(`#${s} ${a.columnNames[i]} var ${u} -> ${v} (model ${mv})`)}if(v<0||Number.isNaN(v))nanB++;const d=Math.abs(Math.sqrt(Math.max(u,0))-Math.sqrt(v))/Math.max(Math.sqrt(v),1e-6*Math.sqrt(mv));if(d>max)max=d;if(d>1e-7&&a.converged&&b.converged&&Math.sqrt(v)>1e-7*Math.sqrt(mv))big.push([s,a.columnNames[i],Math.sqrt(u),Math.sqrt(v),Math.sqrt(mv)])});}
console.log(JSON.stringify({convergedAndMoved:big.length,n,err,errDiff,nanA,nanB,coefChanged:coef,maxRelSE:max,big:big.length,bigEx:big.slice(0,6),ex,msA:tA/n,msB:tB/n}));
