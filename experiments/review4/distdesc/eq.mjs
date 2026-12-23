import * as N from './n2.mjs';import * as O from './o2.mjs';import {rng,rd} from './lib.mjs';
const r=rng(3);const c={};const say=(k,...a)=>{c[k]=(c[k]||0)+1;if(c[k]<7)console.log(k,...a)};const lu=(a,b)=>10**(a+(b-a)*r());
const simpson=(f,lo,hi,M)=>{const h=(hi-lo)/M;let S=0;for(let i=0;i<=M;i++)S+=f(lo+i*h)*(i===0||i===M?1:i%2?4:2);return S*h/3};
const inner=(k,c,rho)=>{const b=Math.sqrt(1-rho),a=Math.sqrt(rho);const m=Math.min(38,Math.max(0,a*c));const f=x=>{const o=N.pnorm((c-a*x)/b,{lowerTail:false})+N.pnorm((-c-a*x)/b);return N.dnorm(x)*-Math.expm1(k*Math.log1p(-Math.min(1-1e-16,o)))};return 2*simpson(f,0,Math.max(14,m+12),800)};
for(const [k,q] of [[1,3],[3,2],[3,8],[3,15],[5,25],[2,40]])for(const rho of [.5]){const a=N.EQ(k,Infinity,q,rho),b=inner(k,q,rho);if(rd(a,b)>1e-8)say('inf',k,q,a,b,O.EQ(k,Infinity,q,rho))}
// bounds: P1 <= P <= k P1, k=1 exact
for(let i=0;i<500;i++){const df=r()<.3?lu(3.5,16):lu(-.5,4),q=lu(-1.5,df<5?4:df<50?1.6:1.1);const p=2*N.pt(-q,df);const a=N.EQ(1,df,q,.5);if(p>1e-280&&rd(a,p)>1e-7)say('k=1',df,q,a,p,O.EQ(1,df,q,.5));const k=2+Math.floor(r()*8);const e=N.EQ(k,df,q,.5);if(!(e>=p*(1-1e-6)&&e<=k*p*(1+1e-6)))say('bounds',k,df,q,e,p,O.EQ(k,df,q,.5));}
for(const q of [2,5])for(const df of [9999,10001,1e6,1e14,9.9e14,1.1e15,Infinity])console.log(q,df,N.EQ(4,df,q,.5),O.EQ(4,df,q,.5));
console.log(c);
console.log(N.pbvnorm([-Infinity,-Infinity],[-8,Infinity],.5),N.pnorm(-8),N.pbvnorm([-Infinity,-6],[-7,Infinity],.5),N.pbvnorm([-Infinity,-Infinity],[-7,6],-.5),N.pbvnorm([-Infinity,-Infinity],[Infinity,-9],.3),N.pnorm(-9),N.pbvnorm([-Infinity,1],[Infinity,2],1),N.pnorm(2)-N.pnorm(1));
