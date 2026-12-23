// lm-level interplay: does log(P) of one variable work with interactions, simSlopes?
const L={};for(const k of ["old","mid","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
let s=17;const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307*u());
const n=60,I=Array.from({length:n},(_,i)=>i),d={X:I.map(i=>i%2),K:I.map(()=>1+Math.floor(3*u())),P:I.map(()=>Math.exp(.3*z())),Q:I.map(()=>Math.exp(.3*z())),C:I.map(z),pre:I.map(z),W:I.map(z)};
d.M=I.map(i=>.5*d.X[i]+.6*d.pre[i]+z());d.Y=I.map(i=>.3*d.X[i]+.5*d.M[i]+d.P[i]+.3*d.K[i]+.3*d.W[i]*d.M[i]+z());
const T=f=>{try{return f()}catch(e){return "E: "+e.message.slice(0,230)}};
const ss=(f,p,x="W",o={})=>{for(const k of Object.keys(L)){const l=L[k];console.log(k,"simSlopes",f,p,JSON.stringify(T(()=>{const q=l.simSlopes(l.lm(f,d),d,{pred:p,modx:x,modxValues:[0,1],johnsonNeyman:false});return [q.estimate,q.se]})))}};
ss("Y ~ log(P/Q) * W","log(P/Q)");ss("Y ~ I(M - pre) * W","I(M - pre)");ss("Y ~ I(M - pre) * W + factor(K)","I(M - pre)");ss("Y ~ I(M - pre) * W + factor(K) + pre","I(M - pre)");ss("Y ~ I(M/P) * W + sqrt(P)","I(M/P)");ss("Y ~ log(P) * W + C","log(P)");ss("Y ~ I(M/K) * W + factor(K)","I(M/K)");ss("Y ~ I(M/P) * W + log(P)","I(M/P)");
