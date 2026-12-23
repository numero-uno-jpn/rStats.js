import {N,O,T} from "./h.mjs";import {gen} from "./a2.mjs";
const d=gen(8,"big");const q=c=>N.kenwardRoger(N.lmer("y~x+(x|g)",{...d,x:d.x.map(v=>v+c)}));const a=q(0),b=q(20000);const c=20000;
// (s00,s10,s11,s2) at 0 from those at c: s00 = S00+2c S10+c^2 S11; s10=S10+c S11
const M=[[1,2*c,c*c,0],[0,1,c,0],[0,0,1,0],[0,0,0,1]];const mul=(P,Q)=>P.map(r=>Q[0].map((_,k)=>r.reduce((t,v,m)=>t+v*Q[m][k],0)));const W=mul(mul(M,b.W),M[0].map((_,k)=>M.map(r=>r[k])));console.log(a.W,W);
