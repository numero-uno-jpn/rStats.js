// polr, whose searches use the same likelihood, and clmm, clmNominalTest, clmScaleTest, clmSlice, clmConvergence: the results to the bit
const F="/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/";const {caseOf}=await import(F+"cases.mjs"),{functions}=await import(F+"functions.mjs");const A=await import(process.env.T+"/ci/before.mjs"),B=await import(process.env.T+"/next.mjs");
const t0=Date.now(),st={},ex=[];const J=v=>JSON.stringify(v,(k,x)=>typeof x==="number"?(Object.is(x,-0)?"-0":String(x)):x),run=f=>{try{return J(f())}catch(e){return "E "+e.message}};
const cmp=(n,id,f)=>{const q=st[n]??=[0,0];q[0]++;if(run(()=>f(A))!==run(()=>f(B))){q[1]++;ex.push(n+" "+id)}};
for(let s=0;Date.now()-t0<45000;s++)for(const fn of ["polr","clm","clmm"]){if(!functions[fn])continue;const id=fn+"#"+(4900000000+s);let c,steps;try{c=caseOf(id);steps=functions[fn].steps(c)}catch{continue}
 const fit=N=>new Function("R","d","return "+steps[0].js)(N,c.frames.d);cmp(fn,id,fit);
 if(fn==="clm"&&s%6===0)for(const g of ["clmNominalTest","clmScaleTest","clmConvergence","clmSlice"])cmp(g,id,N=>N[g](fit(N)))}
console.log(JSON.stringify(st),ex.slice(0,6).join("; "));
