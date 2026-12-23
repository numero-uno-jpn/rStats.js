const L={};for(const k of ["old","mid","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
let s=7722;const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307*u());
const n=80,I=[...Array(n).keys()],d={X:I.map(i=>i%2),pre:I.map(z),C:I.map(z),W:I.map(z),K:I.map(()=>1+Math.floor(3*u())),ldl:I.map(()=>Math.exp(4.7+.35*z())),hdl:I.map(()=>Math.exp(3.9+.25*z()))};
d.M=I.map(i=>.5*d.X[i]+.6*d.pre[i]+z());d.P=I.map(()=>Math.exp(.4*z()));d.Y=I.map(i=>.3*d.X[i]+.5*d.M[i]+.3*d.X[i]*d.W[i]+.4*d.C[i]+Math.log(d.ldl[i])+z());
const V={"I(M - pre)":i=>d.M[i]-d.pre[i],"I(pre - M)":i=>d.pre[i]-d.M[i],"I(M/P)":i=>d.M[i]/d.P[i],"log(ldl/hdl)":i=>Math.log(d.ldl[i]/d.hdl[i])};
const show=(id,m,cm,cy,tr="X")=>{d.col=I.map(V[m]);console.log("\n"+id,m,"~",cm,"| Y ~",cy);for(const [k,mm] of [["old",m],["mid",m],["new",m],["new","col"]]){let r;try{const l=L[k],q=l.mediationMonteCarlo(l.lm(mm+" ~ "+cm,d),l.lm("Y ~ "+cy.replace("@",mm),d),{treat:tr,mediator:mm,nmc:4});r="a*b="+q.indirect.estimate.toFixed(6)+" c="+q.direct.estimate.toFixed(6)+" total="+q.total.estimate.toFixed(6)}catch(e){r=e.message.slice(0,175)}console.log(" ",k,mm==="col"?"(column)":"",r)}};
show("F1a","I(M/P)","X + I(C - X) + log(P)","X + @ + I(C - X) + log(P)");show("F1b","I(M/P)","X*W + log(P)","X*W + @ + log(P)");show("F1b0","I(M/P)","X + W + log(P)","X*W + @ + log(P)");show("F1c","I(M/P)","X + W","X*W + @");
{const f=L.new.lm("Y ~ X + I(C - X) + log(P)",d);const p=L.new.predict(f,d).fit,q=L.new.predict(f,{...d,X:d.X.map(v=>v+1)}).fit;console.log("total by prediction (F1a)",q[0]-p[0],q[9]-p[9])}
show("F2","log(ldl/hdl)","X","X + @");show("F2b","log(ldl/hdl)","X + C","X + @ + C");
show("F3","I(M - pre)","X","X + @ + pre + factor(K)");show("F3b","I(M - pre)","factor(X)","factor(X) + @ + pre","factor(X)1");show("F3c","I(M - pre)","X + pre + factor(K)","X + @ + pre + factor(K)");
show("F4","I(pre - M)","X","X + @ + pre*C");show("F4'","I(M - pre)","X","X + @ + pre*C");
show("F5","I(M - pre)","X","X + @ + I(M + C)");
show("F6","I(M - pre)","X + pre","X + @ + I(M^3)");show("F6'","I(M - pre)","X + pre","X + @ + M");
for(const F of ["Y ~ M + I(M - W) * W","Y ~ I(M - W) * W + M","Y ~ I(M - W) * W"])console.log(F,L.new.simSlopes(L.new.lm(F,d),d,{pred:"I(M - W)",modx:"W",modxValues:[0,1]}).estimate);
try{L.new.sobelTest(L.new.lm("M ~ X",d),L.new.lm("Y ~ X + M + offset(C) + offset(I(M * C))",d),{treat:"X",mediator:"M"})}catch(e){console.log(e.message.slice(0,120))}
