import * as O from './or.mjs';
const lib=await import('../lib/new.mjs'),mid=await import('../lib/mid.mjs'),old=await import('../lib/old.mjs');const T=Date.now();let n0=0,bad=0;
const Ls=[0,50,300,1000,2500,5000,7000,9000,1e5];
for(let sd=+process.argv[2];Date.now()-T<54000;sd++){const u=O.rng(sd*977+3),g=O.gauss(u);const ri=(a,b)=>a+Math.floor(u()*(b-a+1));const m=[1,4,4,12][sd%4];const M=[[0,1,1,0,1,1],[1,1,1,0,1,0],[1,1,1,0,1,1],[0,1,2,0,1,1],[2,1,1,0,1,0],[0,2,2,0,0,0],[1,2,1,0,0,0],[1,1,2,0,0,0]][ri(m>1?0:5,m>1?4:7)];const [p,d,q,P,D,Q]=M;const dl=O.deltaOf(d,D,m),nd=dl.length,n=nd+ri(24,60);
 const th=-.9+1.2*u(),TH=Q?-.8*u():0,ph=p?-.5+1.2*u():0;const e=Array.from({length:n+40},g);const y=[];let w=0;const dr=u()<.3?ri(1,4)*.1:0;for(let t=0;t<n;t++){const i=t+40;w=ph*w+e[i]+th*e[i-1]+TH*(e[i-m]+th*e[i-m-1])+dr;if(t<nd)y.push(3*g());else{let v=w;for(let k=0;k<nd;k++)v+=dl[k]*y[t-k-1];y.push(v)}}
 if(u()<.3)for(let i=0;i<4;i++)y[ri(1,n-2)]=NaN;
 const run=l=>Ls.map(L=>{try{return l.arima(y.map(v=>v+L),{order:[p,d,q],seasonal:{order:[P,D,Q],period:m}})}catch(e){return{loglik:NaN,sigma2:NaN,coef:[],varCoef:[],e:e.message}}});
 const R=run(lib);n0++;const l=R.map(r=>r.loglik),ok=l.filter(Number.isFinite);if(!ok.length)continue;if(Math.max(...ok)-Math.min(...ok)>.03||ok.length<l.length){bad++;console.log(sd,M.join(),m,'n',n,'gap',y.some(Number.isNaN));const show=(nm,R)=>console.log('  ',nm,'ll',R.map(r=>r.loglik.toFixed(3)).join(' '),'\n      s2',R.map(r=>r.sigma2.toFixed(3)).join(' '),'\n      ma1',R.map(r=>r.coef[p]?.toFixed(3)+'('+Math.sqrt(r.varCoef[p]?.[p]).toFixed(3)+')').join(' '),R.find(r=>r.e)?.e??'');show('new',R);show('old',run(old))}}
console.log('n',n0,'bad',bad);
