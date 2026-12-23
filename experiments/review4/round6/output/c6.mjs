const L={};for(const k of ["old","mid","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
let s=17;const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307*u());
const n=80,I=Array.from({length:n},(_,i)=>i),d={X:I.map(i=>i%2),Z:I.map(z),P:I.map(()=>Math.exp(.3*z())),C:I.map(z),pre:I.map(z)};
d.M=I.map(i=>.5*d.X[i]+.6*d.pre[i]+z());d.Y=I.map(i=>.3*d.X[i]+.5*d.M[i]+d.P[i]+.4*d.C[i]+z());
d.mm=I.map(i=>d.M[i]*d.P[i]);d.D=I.map(i=>d.M[i]-d.pre[i]);
const run=(m,cm,cy,kind)=>{for(const k of Object.keys(L)){let r;try{const l=L[k];const q=l.mediationMonteCarlo(l.lm(m+" ~ "+cm,d),kind?l.glm("Y ~ "+cy.replace("@",m),d,{family:kind}):l.lm("Y ~ "+cy.replace("@",m),d),{treat:"X",mediator:m,nmc:4});r=[q.indirect.estimate,q.direct.estimate,q.total.estimate]}catch(e){r=e.message.slice(0,200)}console.log(k,m,"|",cm,"|",cy,r)}};
for(const m of ["I(M * P)","mm"]){run(m,"X + I(C - X)","offset(C) + X + log(P) + I(C - X) + @");run(m,"X + I(C - X)","offset(C) + X + I(C - X) + @");run(m,"X + I(C - X)","X + log(P) + I(C - X) + @");run(m,"X + I(C - X)","X + I(C - X) + @");run(m,"X","X + I(C - X) + @");run(m,"X + C","X + I(C - X) + @")}
for(const m of ["I(M - pre)","D"]){run(m,"X + I(C - X)","X + I(C - X) + @");run(m,"X + pre + I(C - X)","X + pre + I(C - X) + @");}
{const l=L.new,f=l.lm("Y ~ X + I(C - X)",d);console.log("total coef X in Y ~ X + I(C-X)",f.coefficients[1],"minus coef I(C-X):",f.coefficients[1]-f.coefficients[2]);const g=l.lm("Y ~ X + C",d);console.log("Y~X+C",g.coefficients[1])}
