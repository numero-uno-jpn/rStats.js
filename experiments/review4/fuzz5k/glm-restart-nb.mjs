import * as N from "./new.mjs"; import {readFileSync} from "node:fs"; N.setWarningHandler?.(()=>{});
const ll=(y,mu,t)=>{const lg=N.lgamma??N.gammaln;return y.reduce((s,v,i)=>s+lg(t+v)-lg(t)-lg(v+1)+t*Math.log(t/(t+mu[i]))+(v?v*Math.log(mu[i]/(t+mu[i])):0),0)};
const s={y:[0,0,0,1,0,2,9,14,30,55],x:[1,2,3,4,5,6,7,8,9,10]};
for(const link of ["identity","sqrt"]) for(const o of [{}, {maxit:200}]){ try{const f=N.glmNb("y ~ x",s,{link,...o});console.log(link,f.theta,f.coefficients,f.twoLogLik,f.converged,f.warnings);
 const inv=link==="identity"?e=>e:e=>e*e; let best=[-Infinity]; // brute force
 let c=[f.coefficients[0],f.coefficients[1],Math.log(f.theta)],b=-Infinity,st=[.5,.5,.5]; const val=c=>{const eta=s.x.map(x=>c[0]+c[1]*x); if(eta.some(e=>e<=0)) return -Infinity; return ll(s.y,eta.map(inv),Math.exp(c[2]))};
 b=val(c); const b0=b; let sd=7;const u=()=>(sd=sd*48271%2147483647)/2147483647-.5; for(let k=0;k<400000;k++){const h=Math.pow(10,-7*(k%1000)/1000);const d=c.map((v)=>v+u()*2*h); const v=val(d); if(v>b){b=v;c=d}} console.log("  own",2*b0,"search",2*b,c[0],c[1],Math.exp(c[2]));
}catch(e){console.log(link,e.message)}}
