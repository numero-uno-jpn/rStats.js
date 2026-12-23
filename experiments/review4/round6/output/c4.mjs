const L={};for(const k of ["old","mid","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
let s=17;const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307*u());
const n=60,I=Array.from({length:n},(_,i)=>i),d={X:I.map(i=>i%2),P:I.map(()=>Math.exp(.3*z())),C:I.map(z),pre:I.map(z),W:I.map(z),G:I.map(()=>"abc"[Math.floor(3*u())])};
d.M=I.map(i=>.5*d.X[i]+.6*d.pre[i]+z());d.Y=I.map(i=>.3*d.X[i]+.5*d.M[i]+d.P[i]+.3*d.W[i]*d.M[i]+z());
for(const k of Object.keys(L)){const l=L[k];for(const t of ["G:M + X + M:C","X + G:C + M:C","X + M:C + G:C"]){const a=l.lm("log(P) ~ "+t,d),b=l.lm("Y ~ "+t+" + log(P)",d),c=l.lm("Y ~ "+t,d);const q=l.mediationMonteCarlo(a,b,{treat:"X",mediator:"log(P)",nmc:5});console.log(k,t,q.direct.estimate,q.total.estimate,c.coefficients[c.coefNames.indexOf("X")],a.coefNames.join(),"|",b.coefNames.join())}}
