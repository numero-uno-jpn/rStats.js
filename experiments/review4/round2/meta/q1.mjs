import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';import{u,z,seed}from'./util.mjs';
seed(3);const T0=Date.now();
// P(sum of exponentials with means m_j <= q), distinct means; use for well separated
const hypo=(q,m)=>{if(q<=0)return 0;let s=0;for(let j=0;j<m.length;j++){let c=1;for(let k=0;k<m.length;k++)if(k!==j)c*=m[j]/(m[j]-m[k]);s+=c*-Math.expm1(-q/m[j])}return s};
// GL nodes
const gl=n=>{const x=[],w=[];for(let i=0;i<n;i++){let t=Math.cos(Math.PI*(i+.75)/(n+.5)),d;for(let k=0;k<100;k++){let a=1,b=0;for(let j=0;j<n;j++){const c=b;b=a;a=((2*j+1)*t*b-j*c)/(j+1)}d=n*(t*a-b)/(t*t-1);const e=a/d;t-=e;if(Math.abs(e)<1e-16)break}x.push(t);w.push(2/((1-t*t)*d*d))}return{x,w}};const G=gl(40);
const ref=(q,even,odd)=>{const m=even.map(l=>2*l);if(!odd.length)return hypo(q,m);// condition on odd l*z^2
 const l=odd[0],zm=Math.min(9,Math.sqrt(q/l));let s=0;// piecewise in z near the end singular scale: substitute z=zm*sin? use graded panels
 const P=[0];const pts=new Set([0,zm]);for(let k=1;k<40;k++)pts.add(zm*(1-2**-k));for(let k=1;k<12;k++)pts.add(zm*k/12);const a=[...pts].sort((x,y)=>x-y);
 for(let i=0;i+1<a.length;i++){const c=(a[i]+a[i+1])/2,h=(a[i+1]-a[i])/2;for(let g=0;g<40;g++){const t=c+h*G.x[g];s+=G.w[g]*h*Math.exp(-t*t/2)*Math.sqrt(2/Math.PI)*(m.length?hypo(q-l*t*t,m):1)}}return s};
let worst={};let n=0;
while(Date.now()-T0<30000){n++;const ne=Math.floor(u()*6),no=ne===0?1:+(u()<.5);const sp=2.5+u()*4;const even=[];for(let q=0;q<500&&even.length<ne;q++){const l=10**(sp*u());if(even.every(e=>Math.abs(Math.log(e/l))>.25))even.push(l)}const odd=no?[10**(sp*u())]:[];
const lam=[...even,...even,...odd];const mean=lam.reduce((a,b)=>a+b,0);const q=mean*10**((u()*3-2.0));const r=ref(q,even,odd);for(const[nm,L]of[['new',N],['mid',M],['old',O]]){const p=L.pWeightedChisq(q,lam);const e=Math.abs(p-r),k=nm+lam.length;if(!worst[k]||e>worst[k].e)worst[k]={e,p,r,q,lam}}}
console.log(n);for(const k of Object.keys(worst).sort())console.log(k,JSON.stringify(worst[k],(a,v)=>typeof v==='number'?+v.toPrecision(10):v));
// 9 equal clusters handled? continuity at r=8->9
