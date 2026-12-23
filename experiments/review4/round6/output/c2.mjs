const L={};for(const k of ["old","mid","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
let s=11;const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307*u());
const n=60,I=Array.from({length:n},(_,i)=>i),d={X:I.map(i=>i%2),K:I.map(()=>1+Math.floor(3*u())),P:I.map(()=>Math.exp(.3*z())),Q:I.map(()=>Math.exp(.3*z())),C:I.map(z),pre:I.map(z)};
d.M=I.map(i=>.5*d.X[i]+.6*d.pre[i]+z());d.Y=I.map(i=>.3*d.X[i]+.5*d.M[i]+d.P[i]+.3*d.K[i]+z());
const run=(m,cm,cy)=>{for(const k of Object.keys(L)){let r;try{const l=L[k];const q=l.sobelTest(l.lm(m+" ~ "+cm,d),l.lm("Y ~ "+cy+" + "+m,d),{treat:"X",mediator:m});r=[q.a,q.b,q.sb]}catch(e){r=e.stack.split("\n").slice(0,5).join(" ").slice(0,500)}console.log(k,m,"|",cm,"|",cy,r)}};
run("log(P/Q)","X","X");run("I(log(P/Q))","X","X");run("I(P/Q)","X","X");run("I(M * P)","X","X + sqrt(P)");run("I(M * P)","X","X");
run("I(M/P)","X","X + I(M + pre) + factor(K)");run("I(M/P)","X + factor(K)","X + factor(K)");run("I(M - pre)","X","X + pre+ factor(K)");
run("I(M/K)","X","X + factor(K)");run("I(M/K)","X + factor(K)","X + factor(K)");run("I(M - K)","X + factor(K)","X + factor(K)");run("I(M - K)","X","X + factor(K)");run("I(M - K)","X + K","X + factor(K)");run("I(M - pre)","X + factor(K)","X + pre");
