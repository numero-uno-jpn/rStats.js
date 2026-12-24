import * as A from '../lib/new.mjs';import * as O from '../lib/old.mjs';import * as M from '../lib/mid.mjs';import{mk}from'./u.mjs';
// consumers on a d+D=3 and an ordinary series
for(const [phi,d,D] of [[.98,2,1],[.5,1,1],[.5,1,0]]){const R=mk(77),s=4,n=60;let x=[];for(let i=0,p=0;i<n;i++)x.push(p=p*phi+R.N());for(let k=0;k<d;k++){let a=0;x=x.map(v=>a+=v)}for(let k=0;k<D;k++)x.forEach((v,i)=>{if(i>=s)x[i]=v+x[i-s]});x=x.map(v=>v+500);
for(const [nm,Z] of [['new',A],['mid',M],['old',O]]){const f=Z.forecastArima(x,{order:[1,d,0],seasonal:[0,D,0],frequency:4,method:'ML'});const line=[nm,phi,d,D,'s2',f.sigma2,f.sigma2Mle,'r',f.residuals.slice(0,7).map(v=>v.toFixed(3)).join(' ')];
for(const k of ['checkresiduals','checkResiduals','accuracy','tsdiag','forecastAccuracy'])if(Z[k])try{const r=Z[k](f);line.push(k,JSON.stringify(r).slice(0,260))}catch(e){line.push(k,'E '+e.message)}
try{line.push('LB',JSON.stringify(Z.boxTest(f.residuals,{lag:8,type:'Ljung-Box',fitdf:1})).slice(0,120))}catch(e){line.push('LB E',e.message)}
try{const a=Z.autoArima(x,{frequency:4,d,D,method:'ML'});line.push('auto',a.order?.join()+'|'+a.arma?.join(),a.sigma2,a.aicc)}catch(e){line.push('auto E '+e.message)}console.log(line.join(' '))}}
