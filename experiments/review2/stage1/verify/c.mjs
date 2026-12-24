import * as m from "../lib/rstats.mjs";
let s=5;const u=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return(s+.5)/2**32},g=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(2*Math.PI*u());
const n=200,X=Array.from({length:n},(_,i)=>i%2),M=X.map(x=>1+x+0.5*g()),Y=M.map((v,i)=>.5*X[i]+v+.5*v*v+.5*g()),M2=M.map(v=>v*v),d={X,M,Y,M2};
const o={treat:"X",mediator:"M",sims:2000},show=(k,r)=>console.log(k,"d0",r.d0?.estimate??JSON.stringify(r).slice(0,200),"d1",r.d1?.estimate);
const fm=m.lm("M ~ X",d),fy=m.lm("Y ~ X + M + I(M^2)",d);m.setSeed(1);show("I(M^2)",m.mediate(fm,fy,d,o));
const [,bx]=fm.coefficients,a0=fm.coefficients[0],s2=fm.sigma**2,c=fy.coefficients;console.log("by formula",c[2]*bx+c[3]*((a0+bx)**2-a0**2));
m.setSeed(1);show("M ~ X",m.mediate(m.lm("M ~ X",d),m.lm("Y ~ X + M",d),d,o));m.setSeed(1);show("M ~ X + offset(X)",m.mediate(m.lm("M ~ X + offset(X)",d),m.lm("Y ~ X + M",d),d,o));
