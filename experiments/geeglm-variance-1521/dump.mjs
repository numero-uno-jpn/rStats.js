import { makeCase, scripts } from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/cases.mjs";
import * as A from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/lib/v1.52.0-fix-fbaa76e57.mjs";
import * as B from "/private/tmp/claude-501/s/286175318182/scratchpad/next.mjs";
for(const s of process.argv.slice(2)){const m=/^([\s\S]*?const fit = [^\n]*\n)/.exec(scripts(makeCase("geeglm",+s)).js.replace(/import[^\n]*\n/,""));const f=new Function("R",m[1]+"\nreturn fit;");const a=f(A),b=f(B),M=b.model;
console.log(JSON.stringify({s,names:b.columnNames,x:M.x,y:M.y,ids:M.ids.map(String),waves:M.waves,w:M.weights,o:M.offset,fam:typeof M.family==="string"?M.family:M.family.name,link:M.link??null,corstr:b.corstr,alpha:b.alpha,beta:b.coefficients,conv:b.converged,old:a.columnNames.map((_,i)=>Math.sqrt(a.covariance[i][i])),now:b.columnNames.map((_,i)=>Math.sqrt(b.covariance[i][i]))}));}
