import {N,O,rng,data} from './h.mjs';
const r=rng(1);const n=100,d=data(r,n);d.x=d.x.map(()=>Math.round((2*r()-1)*150)/10);d.x2=d.x.map(()=>Math.round((2*r()-1)*150)/10);
const sh=(o)=>({...d,x:d.x.map(v=>v+o),x2:d.x2.map(v=>v+o)});
for(const [nm,L] of [['1.49.1',O],['1.49.2',N]]){
 console.log('S1',nm,[0,45000].map(o=>{const m=L.survreg('Surv(time,status)~x+I(x^2)',sh(o));const p=L.survregPredict(m,{newdata:{x:[-7.5,0,15].map(v=>v+o)},type:'response',seFit:true});return ['origin '+o,'ll',m.loglik[1],'fit',p.fit,'se',p.seFit,m.warnings]}));
 for(const f of ['(x+I(x^2))*z','x*x2*z'])for(const o of [0,2000,5000,10000,20000,45000]){const m=L.survreg('Surv(time,status)~'+f,sh(o));console.log('S2',nm,f,'origin',o,'loglik',m.loglik[1].toFixed(5),'NaN coef',m.coefficients.filter(Number.isNaN).length,'warnings',m.warnings.length)}}
