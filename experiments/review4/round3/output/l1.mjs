import {L,N,O,M,js,t,u,z,short,seed} from "./common.mjs";
// rqSummary boot in units
seed(4);const line=[1,2,3,4,5,6,7,8,9,10],near=(a,b)=>a===b||(Number.isNaN(a)&&Number.isNaN(b))||Math.abs(a-b)<=1e-6*(1e-6+Math.abs(b));let bad={},c=0;const T0=Date.now();
while(Date.now()-T0<30000){c++;const n=6+Math.floor(u()*10),o=[0,0,2000,45000][Math.floor(u()*4)],lin=u()<.5;const x=Array.from({length:n},()=>o+Math.floor(u()*8)),g=x.map(()=>u()<.5?1:0),y=x.map((v,i)=>[0,3+2*v,-v,v-o][lin?1+Math.floor(c%3):0]+(lin?(u()<.15?1:0):Math.floor(u()*5)));
 if(new Set(x).size<3)continue;const tau=[.25,.5,.8][c%3];const f=(m,kx,ky)=>t(()=>{const fit=m.rq("y ~ x + g",{x:x.map(v=>v*kx),y:y.map(v=>v*ky),g},{tau});m.setSeed(c);const s=m.rqSummary(fit,{se:"boot",R:50});return s.coefficients.map((r,j)=>{const k=j===1?ky/kx:ky;return [r.estimate/k,r.stdError/k,r.statistic,r.pValue]}).flat()});
 const a=f(N,1,1);for(const [kx,ky] of [[.1,.1],[1/3,1/3],[1e-6,1],[7,1e-6],[1,.1]]){const b=f(N,kx,ky);if(typeof a==="string"||typeof b==="string"){if(typeof a!==typeof b){bad["err"]=(bad.err??0)+1;if(bad.err<3)console.log("ERR",js({x,y,g,kx,ky,tau}),short(a),short(b))}continue}
  // skip when estimates differ (non-unique solutions)
  if([0,4,8].some(j=>!(Math.abs(a[j]-b[j])<=1e-7*(1+Math.abs(a[j])))))continue;
  const se=[1,5,9].some(j=>!(Math.abs(a[j]-b[j])<=1e-6*(1e-3+Math.abs(a[j]))*(o?100:1)));const st=[2,6,10,3,7,11].some(j=>!near(b[j],a[j])&&!(o&&Math.abs(a[j]-b[j])<1e-3*Math.abs(a[j])));const zero=[1,5,9].some(j=>(a[j]===0)!==(b[j]===0));const k=(zero?"zero-se ":se?"se ":st?"stat ":"")+(o?"org":"");if(zero||se||st){bad[k]=(bad[k]??0)+1;if(bad[k]<3)console.log(k,js({x,y,g,kx,ky,tau}),js(a),js(b))}}}
console.log(c,bad);
