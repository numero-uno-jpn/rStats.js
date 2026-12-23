import {N,O,rng,T,show} from "./u.mjs";
const u=rng(2),n=90;
const X=[],M=[],Y=[],C=[],G=[],W=[],B=[],w=[];
for(let i=0;i<n;i++){X.push(+(u()<.5));C.push(+(1+u()*5).toFixed(2));G.push(["lo","mid","hi"][u.i(3)]);W.push(+(3+u.n()).toFixed(2));B.push(u()<.5);w.push(1+u.i(3));
M.push(+(4+X[i]+.3*C[i]+.5*(G[i]=="mid")+u.n()*.4).toFixed(3));Y.push(+(1+.5*X[i]+.8*M[i]+.2*X[i]*M[i]+.1*M[i]**2+.3*C[i]+u.n()*.5).toFixed(3));}
const d={X,M,Y,C,G,W,B,w,Xs:X.map(x=>x?"T":"C"),X01:X.map(String),Xb:X.map(x=>!!x),G2:W.map(x=>-x*x)};
const med=(L,fm,fy,dd,o={},om={},oy={})=>T(()=>{L.setSeed(5);const r=L.mediate(L.lm(fm,dd,om),L.lm(fy,dd,oy),dd,{treat:"X",mediator:"M",sims:150,...o});return [r.d0.estimate,r.d1.estimate,r.z0.estimate,r.z1.estimate,r.tau.estimate,r.dAvg.ci?.[0]].map(v=>+v.toPrecision(8))});
const cs={contrasts:{G:"contr.sum"}},ch={contrasts:{G:"contr.helmert"}},lv={levels:{G:["lo","mid","hi"]}};
for(const boot of [false,true])for(const [n1,om] of [["def",{}],["sum",cs],["helm",ch],["lev",lv],["int0",{intercept:false}]])
 show(boot+" "+n1,med(N,"M ~ X + G","Y ~ X*M + I(M^2) + G",d,{boot},om,om),med(N,"M ~ X + G","Y ~ X*M + G",d,{boot},om,om),"old",med(O,"M ~ X + G","Y ~ X*M + G",d,{boot},om,om));
show("0+",med(N,"M ~ 0 + X + G","Y ~ 0 + X*M + I(M^2)+G",d));
const dn=Object.fromEntries(Object.entries(d).map(([k,v])=>[k,[...v]]));dn.C[3]=null;dn.M[10]=NaN;dn.X[20]=null;dn.G[31]=null;dn.W[40]=null;
const bad=[3,10,20,31],drop=Object.fromEntries(Object.entries(d).map(([k,v])=>[k,v.filter((_,i)=>!bad.includes(i))]));
for(const boot of [false,true])show("miss",med(N,"M ~ X*log(C) + G","Y ~ X*scale(M) + G+C",dn,{boot}),med(N,"M ~ X*log(C) + G","Y ~ X*scale(M) + G+C",drop,{boot}));
// sobel
const sob=(L,fm,fy,t,m)=>T(()=>{const r=L.sobelTest(L.lm(fm,d),L.lm(fy,d),{treat:t,mediator:m});return [r.ab,r.se,r.p]});
for(const a of [["M ~ X + C","Y ~ X + M + C","X","M"],["M ~ Xs + C","Y ~ Xs + M + C","XsT","M"],["M ~ Xb","Y ~ Xb + M","XbTRUE","M"],["log(M) ~ X","Y ~ X + log(M)","X","log(M)"],
["M ~ scale(X)","Y ~ scale(X) + scale(M)","scale(X)","scale(M)"],["scale(M) ~ scale(X)","Y ~ scale(X) + scale(M)","scale(X)","scale(M)"],["scale(M) ~ scale(X)","Y ~ scale(X) * scale(M)","scale(X)","scale(M)"],
["scale(M) ~ X","Y ~ X * scale(M)","X","scale(M)"],["M ~ X","Y ~ X*M","X","M"],["log(M) ~ X","Y ~ X * log(M)","X","log(M)"],["log(M) ~ X*C","Y ~ X + log(M)*C","X","log(M)"],
["M ~ X","Y ~ X + M + I(M^2)","X","M"],["M ~ X+I(X^2)","Y ~ X + M","X","M"],["M ~ C + I(C^2)","Y ~ C+M","C","M"],["M ~ X","Y ~ X + M + log(M)","X","M"],["M ~ X","Y ~ X + M + X:C","X","M"],["M ~ X","Y ~ M + X:M","X","M"],["M ~ X + G + W + G2","Y ~ X+M + G*W + G2","X","M"],["M ~ factor(X)","Y ~ factor(X)+M","factor(X)1","M"],["M ~ factor(X)","Y ~ factor(X)*M","factor(X)1","M"]])show("sobel "+a.join(" | "),sob(N,...a),"old",sob(O,...a));
// moderated
const mod=(L,fm,fy,o,om={},oy={},dd=d)=>T(()=>{L.setSeed(3);const r=L.moderatedMediation(L.lm(fm,dd,om),L.lm(fy,dd,oy),dd,{treat:"X",mediator:"M",moderator:"W",nmc:500,sims:300,...o});return [r.indirectLow.estimate,r.indirectHigh.estimate,r.directLow.estimate,r.totalHigh.estimate,r.index.estimate,r.index.ci[0],r.index.ci[1]].map(v=>+v.toPrecision(6))});
for(const [t,o,om] of [["X",{}],["Xb",{}],["X01",{}],["X01",{},{contrasts:{X01:"contr.sum"}}],["X01",{robustSE:true},{contrasts:{X01:"contr.sum"}}]])for(const mo of ["W","B"])
 show("mod "+t+" "+mo+(om?" sum":""),mod(N,`M ~ ${t}*${mo}+C`,`Y ~ ${t}*${mo}+M*${mo}+C`,{treat:t,moderator:mo,...o},om??{},om??{}),"old",mod(O,`M ~ ${t}*${mo}+C`,`Y ~ ${t}*${mo}+M*${mo}+C`,{treat:t,moderator:mo,...o},om??{},om??{}));
show("mod mediate",mod(N,"M ~ X*W","Y ~ X*W+M*W",{method:"mediate"}),mod(N,"M ~ X*W","Y ~ X*W+M*W",{}));
show("mod alias",mod(N,"M ~ C + I(2*C) + X*W","Y ~ C+ I(2*C) + X*W+M*W",{}),mod(N,"M ~ C + X*W","Y ~ C+ X*W+M*W",{}),mod(N,"M ~ C + I(2*C) + X*W","Y ~ C+ I(2*C) + X*W+M*W",{robustSE:true}),mod(N,"M ~ C + X*W","Y ~ C+ X*W+M*W",{robustSE:true}),"old",mod(O,"M ~ C + I(2*C) + X*W","Y ~ C+ I(2*C) + X*W+M*W",{robustSE:true}));
show("mod scale",mod(N,"M ~ X*scale(W)","Y ~ X*scale(W)+M",{moderator:"W"}),"old",mod(O,"M ~ X*scale(W)","Y ~ X*scale(W)+M",{moderator:"W"}));
show("mod W only calls",mod(N,"M ~ X + log(W+5)","Y ~ X + M*W",{}));
show("mod int0",mod(N,"M ~ Xb*W","Y ~ Xb + M*W",{treat:"Xb"},{intercept:false},{}));
show("mod M*G extra",mod(N,"M ~ X*W+G","Y ~ X*W+M*W+G*W",{}));
