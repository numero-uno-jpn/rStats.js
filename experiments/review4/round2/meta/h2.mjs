const L=await import('../lib/'+process.argv[2]+'.mjs');const S={
 A:{ai:[1,0,2,0,1],n1i:[50,60,40,80,50],ci:[0,1,0,1,0],n2i:[50,60,40,80,50]},
 B:{ai:[3,0,2,0,4],n1i:[50,60,40,80,50],ci:[0,3,0,2,0],n2i:[50,60,40,80,50]},
 C:{ai:[5,0,6,0],n1i:[10,12,11,10],ci:[0,4,0,7],n2i:[10,12,11,10]},
 D:{ai:[5,0,6,0,3],n1i:[10,12,11,10,20],ci:[0,4,0,7,1],n2i:[10,12,11,10,20]}};
const o={measure:'OR',model:'CM.EL',...S[process.argv[3]]};
const t=Date.now();try{const f=L.rmaGlmm(o);console.log(process.argv[2],process.argv[3],Date.now()-t,'ms tau',Math.sqrt(f.tau2),'beta',JSON.stringify(f.beta),'se',f.se,JSON.stringify(f['fit.stats']??f.logLik))}catch(e){console.log(process.argv[2],process.argv[3],Date.now()-t,e.message)}
