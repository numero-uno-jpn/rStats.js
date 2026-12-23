import {L,N,O,M,js,t,u,z,seed} from "./common.mjs";
seed(12345);const n=200;const X=Array.from({length:n},()=>u()<.5?1:0),C=X.map(()=>2+.5*z()),G=X.map(()=>z()),M0=X.map((x,i)=>1+x+C[i]+.5*z());const Y=X.map((x,i)=>x+.5*(M0[i]-C[i])+.8*x*M0[i]+z()*.3+G[i]*.2*M0[i]);
const f=(m,fy,k,fm="I(M - C) ~ X + C")=>t(()=>{const d={X,G,Y,C:C.map(v=>v+k),M:M0.map(v=>v+k)};return m.sobelTest(m.lm(fm,d),m.lm(fy,d),{treat:"X",mediator:"I(M - C)"}).ab});
for(const [fy,fm] of [["Y ~ X + C + I(M - C) + X:M"],["Y ~ X + C + I(M - C) + I(X * M)"],["Y ~ X + C + G + I(M - C) + M:G"],["Y ~ X + C + G + I(M - C) + I(M * G)"],["Y ~ X + I(M - C) + X:M","I(M - C) ~ X"]])for(const [k,m]of Object.entries(L))console.log(fy,k,"origin 0:",f(m,fy,0,fm),"| origin of M and C +10:",f(m,fy,10,fm));
// correct: average causal effect with interaction, from the generating equation: (E[M-C|1]-E[M-C|0]) * (b + g*x + ...) 
const x=[1,2,3,4,5,6,7],zz=[1,0,2,1,3,2,5],y=[3,1,4,1,5,9,2];const d={x,z:zz,y};
for(const [k,m]of Object.entries(L))console.log(k,t(()=>js(m.simSlopes(m.lm("y ~ I(x - z) * z + x",d),d,{pred:"I(x - z)",modx:"z"}).estimate)),"without the aliased x:",t(()=>js(m.simSlopes(m.lm("y ~ I(x - z) * z",d),d,{pred:"I(x - z)",modx:"z"}).estimate)));
