const L={};for(const k of ["old","mid","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
const cnt={};let shown={};
for(let sd=1;sd<=60;sd++){
let s=sd*7717+5;const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307*u());
const n=60,I=Array.from({length:n},(_,i)=>i),d={X:I.map(i=>i%2),P:I.map(()=>Math.exp(.3*z())),Q:I.map(()=>Math.exp(.3*z())),C:I.map(z),pre:I.map(z)};
d.M=I.map(i=>.5*d.X[i]+.6*d.pre[i]+z());d.Y=I.map(i=>.3*d.X[i]+.5*d.M[i]+d.P[i]+.4*d.C[i]+z());
for(const [m,f,cm,cy] of [["I(M * P)",i=>d.M[i]*d.P[i],"X + I(X + C) + log(P)","I(X + C) + X + @ + log(P)"],["I(M * P)",i=>d.M[i]*d.P[i],"X + I(C - X) + sqrt(P)","I(C - X) + X + @ + sqrt(P)"],["I(M * P)",i=>d.M[i]*d.P[i],"X + C + log(P)","C + X + @ + log(P)"],["log(P/Q)",i=>Math.log(d.P[i]/d.Q[i]),"X + I(C - X)","I(C - X) + X + @"],["log(P/Q)",i=>Math.log(d.P[i]/d.Q[i]),"X + C","C + X + @"]]){
 d.mm=I.map(f);const r={};
 for(const [k,mm] of [["old",m],["mid",m],["new",m],["new","mm"]]){try{const l=L[k];const q=l.mediationMonteCarlo(l.lm(mm+" ~ "+cm,d),l.lm("Y ~ "+cy.replace("@",mm),d),{treat:"X",mediator:mm,nmc:4});r[k+mm]=[q.indirect.estimate,q.direct.estimate]}catch(e){r[k+mm]=e.message.slice(0,60)}}
 const N=r["new"+m],R=r.newmm;const t=typeof N==="string"?N.slice(0,22):Math.abs(N[1]-R[1])<1e-8&&Math.abs(N[0]-R[0])<1e-8?"ok":"WRONG";const key=m+cm+" "+t;cnt[key]=(cnt[key]||0)+1;
 if(t==="WRONG"&&!(shown[key]>1)){shown[key]=(shown[key]||0)+1;console.log("seed",sd,m,"|",cm,"|",cy,JSON.stringify(r))}
}}
console.log(cnt);
