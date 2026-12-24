import {N,O,rng,T,show,rel} from "./u.mjs";
const u=rng(3),n=60,X=[],M=[],Y=[];for(let i=0;i<n;i++){X.push(i%2);M.push(+(3+X[i]+u.n()*.5).toFixed(2));Y.push(+(1+.5*X[i]+.8*Math.log(M[i])+1.2*X[i]*Math.log(M[i])+u.n()*.2).toFixed(2))}
const d={X,M,Y,lM:M.map(Math.log),Tr:X.map(x=>x?"treated":"control"),W:X.map(()=>+(u.n()+5).toFixed(2))};
const A=N.lm("log(M) ~ X",d),B=N.lm("Y ~ X * log(M)",d),A2=N.lm("lM ~ X",d),B2=N.lm("Y ~ X * lM",d);
show(B.coefficients,"a",A.coefficients[1]);for(const L of [N,O]){show("sobel call",T(()=>L.sobelTest(A,B,{treat:"X",mediator:"log(M)"}).ab),"column",T(()=>L.sobelTest(A2,B2,{treat:"X",mediator:"lM"}).ab));show("MC call",T(()=>{L.setSeed(1);const r=L.mediationMonteCarlo(A,B,{treat:"X",mediator:"log(M)",nmc:2000});return [r.indirect.estimate,r.indirect.ci]}),T(()=>{const r=L.mediationMonteCarlo(A2,B2,{treat:"X",mediator:"lM",nmc:2000});return r.indirect.estimate}))}
N.setSeed(1);const r=N.mediate(A2,B2,d,{treat:"X",mediator:"lM",sims:2000});show("mediate acme0,1",r.d0.estimate,r.d1.estimate);
show("poly Sobel",T(()=>N.sobelTest(N.lm("M ~ X",d),N.lm("Y ~ X + M + I(M^2)",d),{treat:"X",mediator:"M"}).ab),"M+100:",T(()=>{const e={...d,M:M.map(v=>v+100)};return N.sobelTest(N.lm("M ~ X",e),N.lm("Y ~ X + M + I(M^2)",e),{treat:"X",mediator:"M"}).ab}));
// moderation
const o={modx:"W",modxValues:[4,5,6]};for(const L of [N,O]){show("num",T(()=>L.simSlopes(L.lm("Y ~ X*W",d),d,{pred:"X",...o}).estimate),"factor",T(()=>L.simSlopes(L.lm("Y ~ Tr*W",d),d,{pred:"Trtreated",...o}).estimate),T(()=>L.johnsonNeyman(L.lm("Y ~ Tr*W",d),d,{pred:"Trtreated",modx:"W"}).bounds),"pred Tr",T(()=>L.simSlopes(L.lm("Y ~ Tr*W",d),d,{pred:"Tr",...o}).estimate));show("log",T(()=>L.simSlopes(L.lm("Y ~ log(M)*W",d),d,{pred:"log(M)",...o}).estimate),T(()=>L.simSlopes(L.lm("Y ~ lM*W",d),d,{pred:"lM",...o}).estimate))}
// collision: G level 2 & G2 var in sobel, simslopes
const g=X.map(()=>String(1+u.i(3))),G2=X.map(()=>+(u.n()).toFixed(2));const e={...d,G:g,G2,Gf:g.map(v=>"_"+v)};e.Y=Y.map((y,i)=>y+G2[i]*(1+.4*d.W[i])+(g[i]=="2"?3*d.W[i]:0));
show("coll",T(()=>N.simSlopes(N.lm("Y ~ G*W + G2*W",e),e,{pred:"G2",...o}).estimate),T(()=>N.simSlopes(N.lm("Y ~ Gf*W + G2*W",e),e,{pred:"G2",...o}).estimate),"HC3",T(()=>N.simSlopes(N.lm("Y ~ G*W + G2*W",e),e,{pred:"G2",...o,robust:"HC3"}).se),T(()=>N.simSlopes(N.lm("Y ~ Gf*W + G2*W",e),e,{pred:"G2",...o,robust:"HC3"}).se));
const e2={...e,MM:G2.map((v,i)=>v)};show("coll sobel",T(()=>N.sobelTest(N.lm("G2 ~ X",e),N.lm("Y ~ G + X + G2",e),{treat:"X",mediator:"G2"}).ab),T(()=>N.sobelTest(N.lm("G2 ~ X",e),N.lm("Y ~ Gf + X + G2",e),{treat:"X",mediator:"G2"}).ab));
// weight 0
const wz=X.map((_,i)=>i%7==0?0:1+i%3),kp=wz.map((_,i)=>i).filter(i=>wz[i]>0),ek=Object.fromEntries(Object.entries(e).map(([k,v])=>[k,kp.map(i=>v[i])]));
show("w0",T(()=>N.simSlopes(N.lm("Y ~ X*W+X*G2",e,{weights:wz}),e,{pred:"X",modx:"W"}).estimate),T(()=>N.simSlopes(N.lm("Y ~ X*W+X*G2",ek,{weights:kp.map(i=>wz[i])}),ek,{pred:"X",modx:"W"}).estimate));
const mm=(da,w)=>T(()=>{N.setSeed(2);const r=N.moderatedMediation(N.lm("G2 ~ X*W",da,{weights:w}),N.lm("Y ~ X*W+G2*W",da,{weights:w}),da,{treat:"X",mediator:"G2",moderator:"W",nmc:500});return [r.index.estimate,r.indirectLow.estimate,r.indirectLow.ci]});show(mm(e,wz),mm(ek,kp.map(i=>wz[i])));
