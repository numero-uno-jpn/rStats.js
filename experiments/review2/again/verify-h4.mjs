const m=await import(process.argv[2]??"../stage1/lib/rstats.mjs");
const T=(k,f)=>{try{console.log(k,JSON.stringify(f()))}catch(e){console.log(k,"ERR",e.message.slice(0,120))}};
T("F1 epiSssupc",()=>[m.epiSssupc(10,10,1,1,{n:100}).power,m.epiSssupc(10,10,1,1,{power:.8}).nTotal]);
T("F1 epiSssupb",()=>[m.epiSssupb(.3,.5,.1,{n:400}).power,m.epiSssupb(.3,.5,.1,{power:.9}).nTotal]);
T("F2 pair",()=>[m.wpCorrelation({n:50,r:.5,rho0:.3}).power,m.wpCorrelation({n:50,r:-.5,rho0:-.3}).power]);
T("F3",()=>m.wpCorrelation({n:50,rho0:.5,power:.8}).r);
for(const t of [.500001,.5001])T("F4 "+t,()=>{const r=m.gsdesignNormal([.5,t,1],.5);return [r.n??r.sampleSize??r["sample.size"],r.upperBound??r.upper??r.bounds]});
T("F5",()=>[m.powerPaired2x2(.3,.2,200,{nullOddsRatio:3}),m.powerPaired2x2(.3,.2,200,{nullOddsRatio:3,strict:true})].map(r=>r.power??r));
T("F6",()=>m.pwrRTest({n:60,r:0,sigLevel:.9,alternative:"greater"}).power);
