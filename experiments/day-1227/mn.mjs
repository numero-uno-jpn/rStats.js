import * as O from "../n8/fixed.mjs"; import * as N from "../n8/multi.mjs";
let r=+process.argv[2]*7919+1;const u=()=>(r=(r*16807)%2147483647)/2147483647,g=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(2*Math.PI*u());
const c={n:0,same:0,conv_changed:0,lower:0,higher:0,warnO:0,warnN:0,bigO:0,nullbad:0},ex=[];const t0=Date.now();
while(Date.now()-t0<20000){const n=3+Math.floor(u()*(u()<.5?6:40)),K=2+Math.floor(u()*2);const x=Array.from({length:n},()=>+(5+2*g()).toFixed(2));if(u()<.7)x[0]=10**(1+Math.floor(u()*5));const y=x.map(v=>"ABC"[Math.floor(u()*K)]);const f=["y ~ I(x^2)","y ~ x","y ~ x + I(x^2)"][c.n%3];let a,b;c.n++;
 try{a=O.multinom(f,{x,y});b=N.multinom(f,{x,y});}catch{continue;}
 if(a.warnings.length)c.warnO++;if(b.warnings.length)c.warnN++;
 if(JSON.stringify([a.coefficients,a.se,a.deviance,a.converged])===JSON.stringify([b.coefficients,b.se,b.deviance,b.converged])){c.same++;continue;}
 if(a.converged||b.converged)c.conv_changed++;const e=b.deviance-a.deviance;if(e<0)c.lower++;else c.higher++;ex.push([f,n,+a.deviance.toFixed(4),+b.deviance.toFixed(4)]);}
ex.sort((p,q)=>(q[2]-q[3])-(p[2]-p[3]));console.log(JSON.stringify(c),JSON.stringify(ex.slice(0,5)),JSON.stringify(ex.slice(-2)));
