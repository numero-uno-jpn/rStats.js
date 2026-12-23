import {gen,run,check,desc} from './gen.mjs';import * as O from './or.mjs';
const [,,which,sd]=process.argv;const lib=await import('../lib/'+which+'.mjs');const c=gen(+sd);console.log(desc(c));
for(const[lv,o]of[[0,0],[30,0],[700,1],[12000,1],[-3e5,1]]){const{f,pr}=run(lib,c,lv,o,{});let k={};try{k=check(c,f,pr,lv)}catch(e){k=e.message}
const e=run(lib,c,lv,o,{hessian:'exact'}).f;
console.log(lv,'coef',f.coef.map(v=>+v.toPrecision(6)).join(' '),'\n  ll',f.loglik,k.ll,'s2',f.sigma2,k.s2,'nobs',f.nobs,k.nu,'dp',k.dp,k.dse,'\n  se',f.varCoef.map((r,i)=>+Math.sqrt(r[i]).toPrecision(5)).join(' '),' exact',e.varCoef.map((r,i)=>+Math.sqrt(r[i]).toPrecision(5)).join(' '),f.warnings.join('|'))}
