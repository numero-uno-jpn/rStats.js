process.argv[2]="202";process.argv[3]="x";await import("./gen.mjs");const {N,M,O,run}=await import("./h.mjs");const {d,f,o,lab}=globalThis.D;console.log(lab);
for(const m of [N,M,O]){const F=m.clm(f,d,o);console.log(JSON.stringify(m.clmScaleTest(F)).slice(0,300));const G=run(()=>m.clm(f,d,{...o,scale:"~ g"}));console.log(G.e??[G.v.logLik,G.v.convergence.code,G.v.convergence.message])}
const t={};d.y.forEach((v,i)=>{const k=d.g[i]+v;t[k]=(t[k]??0)+1});console.log(t);
