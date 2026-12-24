import * as O from './or.mjs';
const lib=await import('../lib/'+process.argv[2]+'.mjs');const T=Date.now();let n0=0;
for(let sd=+process.argv[3];Date.now()-T<52000;sd++){const u=O.rng(sd*101+3),g=O.gauss(u);const m=[1,4,4,12][sd%4],n=m===12?72:44;const d=u()<.5?1:(u()<.3?2:0),D=m>1&&u()<.6?1:0;const dl=O.deltaOf(d,D,m),nd=dl.length;const y=[];let w=0,e0=0;for(let t=0;t<n;t++){const e=g();w=.5*w+e-.4*e0+.15;e0=e;if(t<nd)y.push(3*g());else{let v=w;for(let k=0;k<nd;k++)v+=dl[k]*y[t-k-1];y.push(v)}}
 if(u()<.4)for(const t of[0,9,20,n-3])if(u()<.6)y[t]=NaN;
 const X=u()<.3?[Array.from({length:n+6},(_,t)=>t*30+Math.floor(3*u()))]:[];const R=[];
 for(const [L,o]of[[0,0],[800,2000],[7000,45000],[1e5,45000]]){try{const f=lib.autoArima(y.map(v=>v+L),{frequency:m,...(X.length?{xreg:X.map(c=>c.slice(0,n).map(v=>v+o))}:{})});const p=lib.forecast?lib.forecastFromArima(f,{h:6,...(X.length?{xreg:X.map(c=>c.slice(n).map(v=>v+o))}:{})}):0;const inS=f.residuals.map((v,i)=>v).slice(nd+2);
  R.push({L,a:f.arma.join(),dr:f.drift,s2:f.sigma2,ll:f.loglik,p:p.mean.map(v=>v-L),se:p.se,fit:f.fitted.slice(nd+6).map(v=>v-L)})}catch(e){R.push({L,a:'E'+e.message})}}
 n0++;const b=R[3];const bad=R.some(r=>r.a!==b.a||r.dr!==b.dr||!(Math.abs(r.s2/b.s2-1)<.02)||!(Math.abs(r.ll-b.ll)<.02)||r.p?.some((v,i)=>!(Math.abs(v-b.p[i])<.03*b.se[i])||!(Math.abs(r.se[i]/b.se[i]-1)<.02))||r.fit?.some((v,i)=>Math.abs(v-b.fit[i])>.05*Math.sqrt(b.s2)));
 if(bad){console.log(sd,'m',m,'d',d,'D',D,'x',X.length,'gap',y.some(Number.isNaN));for(const r of R)console.log('  ',r.L,r.a,r.dr,r.s2?.toPrecision(5),r.ll?.toFixed(3),r.p?.map(v=>v.toFixed(3)).join(' '),r.se?.[5]?.toFixed(3))}}
console.log('n',n0);
