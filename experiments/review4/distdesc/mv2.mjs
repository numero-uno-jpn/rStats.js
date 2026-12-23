import * as N from '../lib/new.mjs';
function biv(a,b,rho,M){const s=Math.sqrt((1-rho)*(1+rho));const lo=Math.max(a[0],-12),hi=Math.min(b[0],12);const h=(hi-lo)/M;let S=0;
 const f=x=>{const l=(a[1]-rho*x)/s,u=(b[1]-rho*x)/s;const d=l>0?N.pnorm(l,{lowerTail:false})-N.pnorm(u,{lowerTail:false}):N.pnorm(u)-N.pnorm(l);return N.dnorm(x)*d};
 for(let i=0;i<=M;i++)S+=f(lo+i*h)*(i===0||i===M?1:i%2?4:2);return S*h/3;}
const a=[-1.8577468385919929,-2.7382119954563677],b=[Infinity,Infinity],rho=0.7847662495682015;
for(const M of [100,400,1000,4000,20000])console.log(M,biv(a,b,rho,M));
console.log(N.pbvnorm(a,b,rho),N.pmvnorm(a,b,{corr:[[1,rho],[rho,1]]}),N.pmvt(a,b,1e14,{corr:[[1,rho],[rho,1]]}).value);
