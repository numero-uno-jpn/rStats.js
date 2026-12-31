// a start beside the unit root: the fit of the differences with one AR term less, times (1 - rho B)
import {caseOf} from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/cases.mjs";
const N=await import(process.env.T+"/next.mjs");const [k,m]=process.argv.slice(2).map(Number),t0=Date.now();
const near=(y)=>{const v=y.filter(z=>z!==null),mn=v.reduce((a,b)=>a+b,0)/v.length,sd=Math.sqrt(v.reduce((a,b)=>a+(b-mn)**2,0)/v.length);return Math.abs(mn)>20*sd};
const fitAt=(y,a,e,init)=>{try{const f=N.arima(y.map(v=>v===null?NaN:v*2**e),{...a,...(init?{init,method:"ML"}:{})});return[f.loglik+e*Math.LN2*f.nobs,f]}catch(x){return[-Infinity,x.message]}};
const one=(id)=>{const c=caseOf(id),a=c.args,y=c.frames.d.y;const base=[0,20,-20].map(e=>fitAt(y,a,e)[0]);
 const t=performance.now(),d=fitAt(y,{...a,order:[a.order[0]-1,1,a.order[2]]},0)[1];if(typeof d==="string")return{id,base,d};
 const ar=d.coef.slice(0,a.order[0]-1),rest=d.coef.slice(a.order[0]-1);const got=[];
 for(const e of[0,20,-20]){let b=-Infinity;for(const eps of[1e-4,1e-8,1e-12]){const r=1-eps,full=[...ar,0].map((v,i)=>v+(i===0?r:-r*ar[i-1]));b=Math.max(b,fitAt(y,a,e,[...full,...rest])[0])}got.push(b)}return{id,base,got,ms:performance.now()-t}};
if(k<0){for(const w of["2600003692","2600018182","2400010359","2200002448","700001859","2000001874"]){const r=one("arima#"+w);console.log(w,"now",r.base.map(v=>v.toFixed(4)).join(" "),"unit root start",r.got?.map(v=>v.toFixed(4)).join(" ")??r.d,r.ms?.toFixed(0))}}
else{let n=0,b=[0,0,0],w=0,sA=0,sB=0;const ex=[];for(let s=k;Date.now()-t0<48000;s+=m){const id=`arima#${3500000000+s}`;let c;try{c=caseOf(id)}catch{continue}const a=c.args;if(a.includeMean!==false||a.method==="CSS"||!a.order[0]||a.order[1]||a.seasonal?.order?.[1]||!near(c.frames.d.y))continue;const r=one(id);if(!r.got){continue}n++;
 const A=Math.max(...r.base.slice(0,1)),B=Math.max(r.base[0],r.got[0]);if(B>A+.01)b[0]++;if(B>A+.25)b[1]++;if(B>A+1)b[2]++;if(r.got[0]<A-.01)w++;const sp=v=>Math.max(...v)-Math.min(...v);if(!(sp(r.base)<.01))sA++;if(!(sp(r.base.map((v,i)=>Math.max(v,r.got[i])))<.01))sB++;if(B>A+.25)ex.push(id+" "+A.toFixed(3)+">"+B.toFixed(3))}
console.log("n",n,"higher by .01/.25/1:",b.join("/"),"start alone lower:",w,"units differ now/with",sA,sB,ex.slice(0,3).join("; "))}
