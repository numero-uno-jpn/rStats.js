// the time of clm and clmConfint on random cases of the fuzzing, one group of seeds per process
const F="/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/";const {caseOf}=await import(F+"cases.mjs"),{functions}=await import(F+"functions.mjs");const N=await import(process.env.T+"/ci/before.mjs");
const k=+process.argv[2],t0=Date.now(),L=[];let n=0;
for(let s=k;Date.now()-t0<48000;s+=5){const id="clm#"+(4600000000+s)+(s%3?"":"p");let c,st;try{c=caseOf(id);st=functions.clm.steps(c)}catch{continue}if(!st.some(q=>/clmConfint/.test(q.js)))continue;let fit;try{fit=new Function("R","d","return "+st[0].js)(N,c.frames.d)}catch{continue}
 const t=performance.now();let e="";try{N.clmConfint(fit)}catch(x){e=x.message.slice(0,50)}n++;L.push([performance.now()-t,id,JSON.stringify(c.args).slice(0,170),c.frames.d.y?.length,e])}
L.sort((a,b)=>b[0]-a[0]);const q=p=>L[Math.floor(p*(n-1))]?.[0].toFixed(0);console.log("n",n,"ms median",q(.5),"90%",q(.1),"99%",q(.01),"\n"+L.slice(0,4).map(r=>r[0].toFixed(0)+" "+r.slice(1).join(" ")).join("\n"));
