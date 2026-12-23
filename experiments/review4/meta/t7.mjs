import {N,O,rng,tr,inv,rel} from './h.mjs';
const P=N.pWeightedChisq;console.log(typeof P, typeof N.genqInterval, typeof O.pWeightedChisq);
// reference: characteristic-function inversion on lattice (Gil-Pelaez trapezoid, exact aliasing control)
export function ref(q,lam){const s=Math.sqrt(2*lam.reduce((a,l)=>a+l*l,0)),mu=lam.reduce((a,l)=>a+l,0);const mx=Math.max(...lam);
 const range=Math.max(q,mu)+60*mx+14*s;const h=2*Math.PI/(range*1.5);let sum=0;for(let k=0;k<4e6;k++){const t=h*(k+.5);let th=0,lr=0;for(const l of lam){th+=Math.atan(2*l*t);lr+=Math.log1p(4*l*l*t*t)}const a=Math.exp(-.25*lr);const term=Math.sin(.5*th-q*t)*a/(k+.5);sum+=term;if(a/(k+.5)<1e-13)break}return .5-sum/Math.PI}
if(P){const R=rng(9);let w={},n=0,t0=Date.now(),worst=0;while(Date.now()-t0<40000){n++;const r=R.i(6,[8,30,100,400][R.i(0,3)]);const sp=[.1,.5,1.5,4][R.i(0,3)];const lam=Array.from({length:r},()=>Math.exp(sp*R.n()));const mu=lam.reduce((a,l)=>a+l,0),s=Math.sqrt(2*lam.reduce((a,l)=>a+l*l,0));const q=Math.max(mu*.02,mu+s*(R.u()*6-2));
 const ex=lam.slice().sort((a,b)=>b-a);const eff=lam.reduce((a,l)=>a+l*l,0)**2;const u=[1e-12,1,1e12][R.i(0,2)];
 const a=P(q*u,lam.map(l=>l*u)),b=ref(q,lam);const d=Math.abs(a-b);if(d>1e-8){const k='sp'+sp;w[k]=(w[k]||0)+1;if(w[k]<4)console.log(d,{a,b,o:O.pWeightedChisq?.(q*u,lam.map(l=>l*u)),r,sp,q,mu,u})}worst=Math.max(worst,d)}console.log(n,w,worst)}
// scaled chi2, small r
for(const r of [1,2,3,5,50,500,3000])for(const z of [.01,.5,1,2]){const q=r*z;const a=P(q*3,Array(r).fill(3)),b=N.pchisq(q,r);if(Math.abs(a-b)>1e-9)console.log('eq',r,z,a,b)}
for(const lam of [[1,100],[1e-3,1],[1,1,1e4],[1,1e-9],[5,1e-6,1e-6,1e-6]])for(const q of [.01,.5,1,3,10,200]){const a=P(q,lam),o=O.pWeightedChisq(q,lam);// numeric convolution
 let m=lam.slice().sort((a,b)=>b-a);const M=20000;let f=null;const big=m[0],rest=m.slice(1);if(rest.length===1){let s=0;for(let i=0;i<M;i++){const x=(i+.5)/M;const zz=x*9;const xx=zz*zz;if(rest[0]*xx<q)s+=2*N.dnorm(zz)*9/M*N.pchisq((q-rest[0]*xx)/big,1)}f=s;if(Math.abs(a-f)>1e-6)console.log(lam,q,a,o,f)}}
