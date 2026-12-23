import {N,O,rng,T,show} from "./u.mjs";
const u=rng(1),n=80;
const X=[],M=[],Y=[],C=[],G=[],G2=[],B=[],P=[],ybin=[];
for(let i=0;i<n;i++){X.push(i%2);C.push(+(1+u()*5).toFixed(2));G.push(String(1+u.i(3)));G2.push(+u.n().toFixed(2));B.push(u()<.5);P.push(+(2+u()).toFixed(2));
M.push(+(4+X[i]+.3*C[i]+.5*(G[i]=="2")+u.n()*.4).toFixed(3));Y.push(+(1+.5*X[i]+.8*M[i]+.2*X[i]*M[i]+.1*M[i]**2+.3*C[i]+u.n()*.5).toFixed(3));ybin.push(+(u()<1/(1+Math.exp(-(M[i]-5)))))}
const d={X,M,Y,C,G,G2,B,P,ybin,XM:X.map((x,i)=>x*M[i]),M2:M.map(m=>m*m),lC:C.map(Math.log),Gf:G.map(g=>"g"+g)};
const eff=(L,fm,fy,dd,o,y=null)=>T(()=>{const s=o.boot?200:400;L.setSeed(5);const m=L.lm(fm,dd),yy=y?L.glm(fy,dd,{family:y}):L.lm(fy,dd);const r=L.mediate(m,yy,dd,{treat:"X",mediator:"M",sims:s,...o});return [r.d0.estimate,r.d1.estimate,r.z0.estimate,r.z1.estimate,r.tau.estimate,r.dAvg.ci?.[0],r.dAvg.ci?.[1],r.INT].map(v=>typeof v=="number"?+v.toPrecision(9):v)});
const dn={...d};for(const k of Object.keys(dn))dn[k]=[...dn[k]];for(const [k,i] of [["C",3],["M",10],["Y",20],["G",31]])dn[k][i]=null;
const drop=Object.fromEntries(Object.entries(d).map(([k,v])=>[k,v.filter((_,i)=>![3,10,20,31].includes(i))]));
for(const boot of [false,true]){show("== boot "+boot);const o={boot};
const pairs=[
["M ~ X + C","Y ~ X * M + C"],["M ~ X + C","Y ~ X + M + C + I(X*M)"],["M ~ X + C","Y ~ X + M + C + I(X * M)"],
["M ~ X + log(C)","Y ~ X + M + log(C)"],["M ~ X + lC","Y ~ X + M + lC"],
["M ~ X + G","Y ~ X + M + G"],["M ~ X + G","Y ~ X + M + factor(G)"],["M ~ X + Gf","Y ~ X + M + Gf"],
["M ~ X + G + G2","Y ~ X + M + G + G2"],["M ~ X + Gf + G2","Y ~ X + M + Gf + G2"],["M ~ X + G2 + G","Y ~ X + M + G2 + G"],
["M ~ X + G + G2","Y ~ X + G * M + G2*M"],["M ~ X + Gf + G2","Y ~ X + Gf * M + G2*M"],
["M ~ X + C","Y ~ X + M + I(M^2) + C"],["M ~ X + C","Y ~ X + poly(M,2) + C"],["M ~ X + C","Y ~ X + poly(M,2,raw=TRUE) + C"],
["M ~ X + C","Y ~ X + M + C"],["M ~ X + C","Y ~ X + scale(M) + C"],["M ~ X + C","Y ~ scale(X) + scale(M) + C"],["M ~ scale(X) + C","Y ~ X + M + scale(C)"],
["M ~ X + C","Y ~ X + ns(M,3)"],["M ~ X","Y ~ X + bs(M,4)"],["M ~ X + C","Y ~ X + log(M)"],["M ~ X*B","Y ~ X*M + B"],
["M ~ factor(X)","Y ~ X+M"],["M ~ X","Y ~ X*M + X:M:C + C"],
];
for(const [a,b] of pairs){show(a+" | "+b,eff(N,a,b,d,o));const o1=eff(O,a,b,d,o),n1=eff(N,a,b,d,o);if(JSON.stringify(o1)!=JSON.stringify(n1))show("    old",o1);
 const x=eff(N,a,b,dn,o),y=eff(N,a,b,drop,o);if(JSON.stringify(x)!=JSON.stringify(y))show("   MISSDIFF",x,y)}
show("glm",eff(N,"M ~ X + C","ybin ~ X * M + C",d,o,"binomial"));show("glm",eff(N,"M ~ X + C","ybin ~ X + M + C + I(X*M)",d,o,"binomial"));
for(const c of [{C:2},{C:4}]){show("cov",eff(N,"M ~ X*log(C)","Y ~ X*M + log(C)*M",d,{...o,covariates:c}));show("cov lC",eff(N,"M ~ X*lC","Y ~ X*M + lC*M",d,{...o,covariates:{lC:Math.log(c.C)}}))}
}
