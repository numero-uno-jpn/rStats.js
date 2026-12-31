// the evaluations that each attempt at a limit takes, by its outcome
const F="/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/";const {caseOf}=await import(F+"cases.mjs"),{functions}=await import(F+"functions.mjs");const N=await import(process.env.T+"/ci/count.mjs");
const k=+process.argv[2],t0=Date.now(),R={};let n=0;const big=[];
for(let s=k;Date.now()-t0<48000;s+=5){const id="clm#"+(4700000000+s)+(s%3?"":"p");let c,st,fit;try{c=caseOf(id);st=functions.clm.steps(c);if(!st.some(q=>/clmConfint/.test(q.js)))continue;fit=new Function("R","d","return "+st[0].js)(N,c.frames.d)}catch{continue}
 globalThis.ATT=[];try{N.clmConfint(fit)}catch{}n++;for(const [e,o] of ATT){(R[o]??=[]).push(e);if(o!=="cap"&&o!=="undef"&&e>15000)big.push(id+" "+o+" "+e)}}
console.log("n",n);for(const o in R){const v=R[o].sort((a,b)=>a-b);console.log(o,v.length,"evals",[.5,.9,.99,.999,1].map(p=>v[Math.floor(p*(v.length-1))]).join(" "),"total",v.reduce((a,b)=>a+b,0))}console.log(big.join("; ").slice(0,600));
