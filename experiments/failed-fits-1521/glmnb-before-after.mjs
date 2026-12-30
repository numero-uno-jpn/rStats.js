import { makeCase, scripts } from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/cases.mjs";
const T=process.env.T,A=await import(`${T}/before.mjs`),B=await import(`${T}/next.mjs`);
const f=(L,t)=>{let c=t.slice(t.indexOf("const d = "));c=c.slice(0,c.indexOf("\n",c.indexOf("\nconst fit")+1));try{const z=new Function("R",c+"\nreturn fit;")(L);return z.twoLogLik}catch(e){return String(e).slice(0,60)}};
let n=0,same=0,fix=[],other=[];const e={};const end=Date.now()+45000;for(let s=+process.argv[2];Date.now()<end;s++){let t;try{t=scripts(makeCase("glmNb",s,s%2===0)).js}catch{continue}n++;const a=f(A,t),b=f(B,t);if(Object.is(a,b)){same++;if(typeof a==="string")e[a]=(e[a]??0)+1}else(typeof a==="string"?fix:other).push([s,a,b])}console.log({n,same},fix,other.slice(0,5),e)
