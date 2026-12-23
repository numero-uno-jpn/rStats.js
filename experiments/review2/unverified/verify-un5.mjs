// run beside the fixed copy of the library: node verify-un5.mjs <bundle>
const m=await import(process.argv[2]);
console.log("F1 [5]",JSON.stringify(m.shewhartRules(Array(9).fill(6),[5],{lcl:[0],ucl:[10]}).violatingRuns),"5",JSON.stringify(m.shewhartRules(Array(9).fill(6),5,{lcl:[0],ucl:[10]}).violatingRuns));
console.log("F2",m.barylag([0,1e20,2e20],[1e-300,3e-300,2e-300],[.5e20]),"unit nodes",m.barylag([0,1,2],[1e-300,3e-300,2e-300],[.5]));
