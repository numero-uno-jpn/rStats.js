import {L,N,O,M,js,t,u,z,short,seed} from "./common.mjs";
const near=(a,b,tol=1e-6)=>{if(a===b||(Number.isNaN(a)&&Number.isNaN(b)))return true;return Math.abs(a-b)<=tol*(1e-3+Math.abs(b))};
let cnt=0,bad={},shown={};
seed(+(process.argv[2]??5));
const org=[0,0,0,2000,45000];
const T0=Date.now();
while(Date.now()-T0<12000){
 const n1=3+Math.floor(u()*8),n2=3+Math.floor(u()*8); const des=["one","two","twoeq","paired","pairedrm","glass1","glass2"][Math.floor(u()*7)];
 const paired=des.startsWith("paired"); const rg=2+Math.floor(u()*4); const O0=org[Math.floor(u()*5)];
 const x=Array.from({length:n1},()=>O0+Math.floor(u()*rg)),y=Array.from({length:paired?n1:n2},()=>O0+Math.floor(u()*rg));
 const mu=[0,0,1,O0][Math.floor(u()*(des==="one"?4:3))];
 const bootCi=["stud","basic","perc"][Math.floor(u()*3)],hyp=u()<.3?"MET":"EQU";
 const run=(m,k)=>{m.setSeed(cnt+1);const r=m.bootTTOST(x.map(v=>v*k),des==="one"?undefined:y.map(v=>v*k),{eqb:(des==="one"?O0+1:1)*k,mu:mu*k,bootCi,hypothesis:hyp,R:199,...(paired?{paired:true}:{}),...(des==="twoeq"?{varEqual:true}:{}),...(des==="pairedrm"?{rmCorrection:true}:{}),...(des.startsWith("glass")?{glass:des}:{})});
  return {est:r.raw.estimate/k,p0:r.tTest.pValue,pl:r.lower.pValue,pu:r.upper.pValue,se:r.raw.se/k,lo:r.raw.confInt[0]/k,hi:r.raw.confInt[1]/k,sest:r.smd.estimate,sse:r.smd.se,slo:r.smd.confInt[0],shi:r.smd.confInt[1]};};
 cnt++;
 const a=t(()=>run(M,1)); ;if(typeof a==="string"){globalThis.E=(globalThis.E??0)+1}
 for(const k of [.1,1/3,1e-6,7,2]){ const b=t(()=>run(M,k));
  if(typeof a==="string"||typeof b==="string"){ if(typeof a!==typeof b){const key=des+" err";bad[key]=(bad[key]??0)+1; if((shown[key]=(shown[key]??0)+1)<=2)console.log(key,js({x,y,mu,k,bootCi,O0}),short(a),short(b));} continue}
  for(const f of Object.keys(a)) if(!near(b[f],a[f],O0>0?1e-5:1e-7)){const key=[des,bootCi,O0?"org":"0",f].join(" ");bad[key]=(bad[key]??0)+1;if((shown[key]=(shown[key]??0)+1)<=1){console.log(key,js({x,y,mu,k,hyp,seed:cnt}),"unit1",a[f],"unitk",b[f],"mid",t(()=>run(M,1)[f]),t(()=>run(M,k)[f]))}}
 }
}
console.log(cnt,bad);
console.log("errs",globalThis.E)
