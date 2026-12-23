import * as m from "../stage1/lib/rstats.mjs";
console.log("U1",m.ksTest([0.61,-1.2,0.33,1.57,-0.42,0.08,-0.85,1.1],"pnorm").pValue);
try{console.log(m.powerFree1wayTest(20,{power:.8,alternative:"less"}).delta)}catch(e){console.log("U4",e.message,m.powerFree1wayTest(20,{delta:-1.8,alternative:"less"}).power)}
// U3: variance of the binormal AUC by simulation against varRoc
m.setSeed(1);const n0=400,n1=400,sc=3,A=[];let v=0;for(let r=0;r<600;r++){const a=m.rnorm(n0,0,sc),b=m.rnorm(n1,1,1);const M=x=>x.reduce((p,q)=>p+q,0)/x.length,S=(x,u)=>x.reduce((p,q)=>p+(q-u)**2,0)/(x.length-1),ma=M(a),mb=M(b);A.push(m.pnorm((mb-ma)/Math.sqrt(S(a,ma)+S(b,mb))));if(r<40)v+=m.varRoc(m.roc([...a.map(()=>0),...b.map(()=>1)],[...a,...b],{direction:"<"}),{method:"obuchowski"})/40}
const u=A.reduce((p,q)=>p+q,0)/A.length;console.log("U3 library",v,"simulated",A.reduce((p,q)=>p+(q-u)**2,0)/(A.length-1));
