import {M,rng,st} from "./h.mjs";import * as A from "./a.mjs";
const [from,to,gaps,big]=process.argv.slice(2).map(Number);const T0=Date.now();
let tot=0,badLL=0,low=0,warnBad=0,rows=[];const lvl=big?[0,100,45000]:[0];
for(let s=from;s<=to&&Date.now()-T0<50000;s++){const r=rng(s*13);const S=[1,4,4,1,12][s%5];const d=Math.floor(r.u()*3),D=S>1?Math.floor(r.u()*(d==2&&S==12?2:3)):0;if(d+D===0)continue;let p=Math.floor(r.u()*3),q=Math.floor(r.u()*(p==2?2:3)),P=S>1&&r.u()<.4?1:0,Q=S>1&&r.u()<.4?1:0;if(p+q+P+Q===0)p=1;if(S==12){P=0;}const a=A.dpoly(d,D,S);const n=a.length-1+30+Math.floor(r.u()*20);
 const c=[];const ar=p==0?[]:p==1?[[-.5,.5,.9,.98][Math.floor(r.u()*4)]]:[[1.2,-.4],[.3,.4],[1.6,-.65]][Math.floor(r.u()*3)];c.push(...ar);for(let i=0;i<q;i++)c.push((r.u()-.5)*1.2/(i+1));if(P)c.push((r.u()-.3)*1.2);if(Q)c.push(-r.u()*.9);
 const ord=[p,q,P,Q,S];const{phi,theta}=A.expand(c,ord);const e=Array.from({length:n+150},()=>r.z());const w=[];for(let t=0;t<n+150;t++)w.push(e[t]+theta.reduce((z,b,i)=>z+(t>i?b*e[t-i-1]:0),0)+phi.reduce((z,b,i)=>z+(t>i?b*w[t-i-1]:0),0));const y=[];for(let t=0;t<n;t++)y.push(t<a.length-1?r.z():w[t+150]-a.slice(1).reduce((z,b,k)=>z+b*y[t-k-1],0));
 if(gaps){const m=1+Math.floor(r.u()*6);for(let i=0;i<m;i++)y[Math.floor(r.u()*n)]=NaN;if(r.u()<.3){const b=10+Math.floor(r.u()*10);for(let i=0;i<8;i++)y[b+i]=NaN}}
 for(const L of lvl)for(const method of ["ML","CSS-ML"]){if(L&&method=="ML"&&!big)continue;const x=y.map(v=>v+L);let f;const o={order:[p,d,q],seasonal:{order:[P,D,Q],period:S},method};if(S==1)delete o.seasonal;try{f=M.new.arima(x,o)}catch(err){rows.push([s,ord,d,D,n,method,"ERR",err.message.slice(0,90)]);continue}
  const m=A.make(y,ord,d,D);if(m.full===false)continue;const at=m.ll(f.coef),s2=m.s2,nu=m.nu;let best=-1e9,bp;const obj=c=>{const v=-m.ll(c);return v===Infinity?1e9:v};
  const starts=[f.coef.slice(),c,c.map(()=>0),...[1,2,3].map(()=>c.map(()=>(r.u()-.5)*1.4))];if(p==1)starts.push(c.map((v,i)=>i?0:.95));for(const z of starts){const g=A.nm(obj,z,z.map(()=>.15),250);if(-g[0]>best){best=-g[0];bp=g[1]}}
  tot++;const LL=f.loglik??f.logLik;const w=(f.warnings??[]);const e1=Math.abs(LL-at),gap=best-at;const uw=w.some(z=>/beside a unit root/.test(z));
  if(e1>.02||Math.abs(f.sigma2/s2-1)>.002||f.nobs!==nu){badLL++;rows.push([s,ord,"d",d,D,n,L,method,"LL",LL,"dense",at,"s2",f.sigma2,s2,"nobs",f.nobs,nu,f.coef])}
  if(gap>.05){low++;rows.push([s,ord,"d",d,D,n,L,method,"LOWER by",gap,f.coef,"best",bp,w.map(z=>z.slice(0,30))])}
 }}
console.log("fits",tot,"LL/s2/nobs off",badLL,"below max",low);rows.slice(0,24).forEach(z=>console.log(st(z)));console.log((Date.now()-T0)/1000);
