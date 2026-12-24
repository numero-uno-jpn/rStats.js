import {N,M,O,rng,nrm,T} from './c.mjs';
const r=rng(9),n=90;const v=f=>Array.from({length:n},(_, i)=>f(i));
const d={X:v(i=>i%2),D:v(()=>nrm(r)),C:v(()=>nrm(r)+3),G:v(i=>"abc"[i%3]),W:v(()=>nrm(r)+2),pre:v(()=>nrm(r)+2)};
d.M=v(i=>.5*d.X[i]+.3*d.D[i]+d.C[i]*.4+.3*d.X[i]*d.W[i]+nrm(r)+3);d.logM=d.M.map(z=>Math.log(z+3));d.Y=v(i=>d.M[i]*(.5+.2*d.W[i])+d.X[i]+nrm(r));
const go=(mf,yf,o={})=>{for(const method of ["monteCarlo","mediate"]){const out=[N,M,O].map(L=>{L.setSeed(1);const s=T(()=>L.moderatedMediation(L.lm(mf,d),L.lm(yf,d),d,{treat:"X",mediator:"M",moderator:"W",method,nmc:200,sims:20,...o}));return s.err?"ERR "+s.err.slice(0,90):[s.indirectLow.estimate,s.indirectHigh.estimate,s.directLow.estimate].map(z=>z.toFixed(4)).join(",")});console.log(mf,"/",yf,method,out[0]==out[1]&&out[0]==out[2]?out[0]:out.join(" | "))}
 // truth
 const fm=N.lm(mf,d),fy=N.lm(yf,d);const m=N.mean(d.W),s=N.sd(d.W);const P=(f,q)=>{const z=N.predict(f,q);return Array.isArray(z)?z:z.fit};const p=(f,e)=>P(f,Object.fromEntries(Object.keys(d).map(k=>[k,k in e?v(()=>e[k]):d[k]])));
 const av=a=>a.reduce((s,z)=>s+z)/n;const t=[m-s,m+s].map(w=>{const m1=p(fm,{X:1,W:w}),m0=p(fm,{X:0,W:w});const q=(x,M)=>av(P(fy,{...d,X:v(()=>x),W:v(()=>w),M,}));return ((q(1,m1)-q(1,m0)+q(0,m1)-q(0,m0))/2).toFixed(4)});console.log("     truth",t.join(","))};
go("M ~ X*W","Y ~ X*W + M*W");go("M ~ X*W + C + G","Y ~ X*W + M*W + C + G");go("M ~ X*W + log(C)","Y ~ X*W + M*W + log(C)*W");go("M ~ X + W + C*G","Y ~ X + M + W + C*G");go("M ~ X*W + pre","Y ~ X*W + M*W + I(M*2)");go("M ~ X*W","Y ~ X*W + M*W + I(C - M)");go("M ~ X*W","Y ~ X*W + M*W + I(C - pre) + C");go("M ~ X*W + I(W^2)","Y ~ X*W + M*W + I(W^2)");go("M ~ X*W + D:G","Y ~ X*W + M*W + X:M");go("M ~ X*W + X:C + C","Y ~ X*W + M*W + C");
