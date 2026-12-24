import * as N from '../lib/new.mjs'; import {rng,rd} from './lib.mjs';
const r=rng(+process.argv[2]||12);const c={};const say=(k,...a)=>{c[k]=(c[k]||0)+1;if(c[k]<6)console.log(k,...a.map(x=>typeof x==='string'?x:JSON.stringify(x)).map(s=>s.slice(0,500)))};const pick=a=>a[Math.floor(r()*a.length)];
const Z=()=>N.qnorm(r()*.999999+5e-7);
const ll=(x,lam,fam)=>{const n=x.length;const y=fam==='bcPower'?x.map(v=>lam===0?Math.log(v):Math.expm1(lam*Math.log(v))/lam):N.yjPower(x,lam);const m=y.reduce((a,b)=>a+b,0)/n;const s=y.reduce((a,b)=>a+(b-m)**2,0)/n;const J=fam==='bcPower'?x.reduce((a,v)=>a+Math.log(v),0):x.reduce((a,v)=>a+Math.sign(v)*Math.log1p(Math.abs(v)),0);return -n/2*(Math.log(2*Math.PI*s)+1)+(lam-1)*J};
const T0=Date.now();let it=0;
while(Date.now()-T0<45000){it++;const n=pick([3,4,5,8,15,40,200]);const fam=pick(['bcPower','yjPower']);const kind=pick(['ln','norm','unif','round','out','shift']);
 let x=Array.from({length:n},()=>kind==='ln'?Math.exp(Z()*pick([.2,1,2])):kind==='norm'?5+Z():kind==='unif'?r()*10+.01:kind==='round'?1+Math.round(r()*6):kind==='out'?1+r()+(r()<.1?100:0):2000+Math.round(r()*30));
 if(fam==='yjPower')x=x.map(v=>pick([1,1])*v-(it%3===0?3:0)).map(v=>it%7===0?-v:v);
 if(new Set(x).size<3)continue;
 let p;try{p=N.powerTransform(x,{family:fam})}catch(e){say('throw',e.message,x);continue}
 const L=ll(x,p.lambda,fam);if(kind!=='shift'&&Math.abs(p.lambda)<5&&Math.abs(L-p.logLik)>1e-7*Math.max(1,Math.abs(L)))say('ll',fam,kind,p.lambda,p.logLik,L,x);
 if(kind!=='shift'&&Math.abs(p.lambda)<5){let best=-Infinity,bl;for(let l=-6;l<=6;l+=.05){const v=ll(x,l,fam);if(v>best){best=v;bl=l}}if(best>p.logLik+1e-6*Math.max(1,Math.abs(L)))say('not max',fam,kind,p.lambda,p.logLik,bl,best,x);
  const h=1e-3*Math.max(1,p.se);const d2=(ll(x,p.lambda+h,fam)-2*L+ll(x,p.lambda-h,fam))/h/h;const se=Math.sqrt(-1/d2);if(rd(se,p.se)>1e-2)say('se',fam,kind,p.lambda,p.se,se,x);
  const l0=Math.max(0,2*(p.logLik-ll(x,0,fam))),l1=Math.max(0,2*(p.logLik-ll(x,1,fam)));if(Math.abs(l0-p.tests.lambda0.statistic)>1e-6*Math.max(1,l0)||Math.abs(l1-p.tests.lambda1.statistic)>1e-6*Math.max(1,l1))say('lrt',fam,l0,p.tests.lambda0,l1,p.tests.lambda1);}
 if(fam==='bcPower')for(const u of [1e-6,1e6,1e-200]){const q=N.powerTransform(x.map(v=>v*u));if(Math.abs(q.lambda-p.lambda)>1e-6*(1+Math.abs(p.lambda))*(kind==='shift'?10:1))say('unit',u,p.lambda,q.lambda,kind,x)}
 else {const q=N.powerTransform(x.map(v=>-v),{family:fam});if(Math.abs(q.lambda-(2-p.lambda))>1e-7*(1+Math.abs(p.lambda)))say('refl',p.lambda,q.lambda,x)}
}
console.log(it,c);
