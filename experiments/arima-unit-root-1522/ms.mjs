// many starts through init for each case, in 4 units: the best log-likelihood
import {caseOf} from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/cases.mjs";
const N=await import(process.env.T+"/next.mjs");const w=process.argv[2],seed=Number(process.argv[3]),t0=Date.now();const c=caseOf(w),a=c.args,y=c.frames.d.y.map(v=>v===null?NaN:v);
let s=seed;const u=()=>{s=(Math.imul(s,1103515245)+12345)&0x7fffffff;return s/0x80000000};
const [p,,q]=a.order,S=a.seasonal?.order??[0,0,0];const pac=(k,near)=>{let r=[];for(let j=0;j<k;j++){const v=near&&j===0&&u()<.5?1-10**(-1-6*u()):2*u()-1;const o=r.slice();r=[...o.map((e,i)=>e-v*o[k&&o.length-1-i]),v]}return r};
let best=-Infinity,at,n=0,err=0;const top=[];
while(Date.now()-t0<50000){const e=[0,20,-20,-6][n%4];n++;const init=[...pac(p,!a.includeMean&&a.includeMean!==undefined),...pac(q).map(v=>-v),...pac(S[0]),...pac(S[2]).map(v=>-v)];
 if(a.includeMean!==false&&(a.order[1]+S[1])===0){const v=y.filter(z=>!Number.isNaN(z));init.push(v.reduce((x,z)=>x+z,0)/v.length*2**e)}
 try{const f=N.arima(y.map(v=>v*2**e),{...a,method:"ML",init});const l=f.loglik+e*Math.LN2*f.nobs;if(l>best){best=l;at=f.coef.map(v=>+v.toPrecision(8)).concat("k="+e)}top.push(l)}catch{err++}}
top.sort((x,z)=>z-x);console.log(w,"fits",n,"err",err,"best",best.toFixed(4),JSON.stringify(at),"within .001:",top.filter(l=>l>best-1e-3).length,"next",top.filter(l=>l<best-1e-3).slice(0,3).map(l=>l.toFixed(3)).join(" "));
