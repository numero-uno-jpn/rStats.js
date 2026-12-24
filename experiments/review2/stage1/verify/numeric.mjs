import * as m from "../../stage1/lib/rstats.mjs";
const X=[1,2,3,4,5,6].map(v=>v*1000),Y=X.map((v,i)=>50+.002*v+[.3,-.2,.1,-.4,.2,0][i]),sse=p=>X.reduce((a,v,i)=>a+(Y[i]-p[0]-p[1]*v)**2,0);
const r=m.nlm(sse,[0,0]);console.log("nlm",r.estimate,r.minimum,"code",r.code,"lm",m.lm(X,Y).coefficients,"sse",sse(m.lm(X,Y).coefficients));
for(const A of [1,1e-6,1e-8]){const t=[0,1,2,3,4,5,6,7],y=t.map(v=>A*(2*Math.exp(-.5*v)+(v%2?-.01:.01)));const q=m.nlminb([1,1],p=>t.reduce((s,v,i)=>s+(y[i]-A*p[0]*Math.exp(-p[1]*v))**2,0));console.log("nlminb A",A,q.par,q.convergence,q.message)}
