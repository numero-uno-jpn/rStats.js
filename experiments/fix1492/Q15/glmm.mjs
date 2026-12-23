// glmer (binomial, poisson, 1 | id) and coxme (1 | id) with one variance: the fit against starts over a wide range
import {sets,rng} from './crit.mjs';const [lib,what,a,b]=process.argv.slice(2);const R=await import(lib);let n=0,bad=0,err=0;const L=[];
for(let s=+a;s<=+b;s++){const {d,p2}=sets(s%2?'h':'hm',s);const r=rng(s);const mx=d.x.reduce((q,v)=>q+v,0)/d.x.length;const eta=d.y.map((v,i)=>(v-d.y.reduce((q,w)=>q+w,0)/d.y.length)/2);
 let run;if(what==='coxme'){d.t=eta.map(e=>Math.round(100*-Math.log(1-r())*Math.exp(-e))+1);d.s=eta.map(()=>+(r()<.75));const f=`Surv(t, s) ~ x${p2?' + x2':''} + (1 | id)`;run=v=>{const m=R.coxme(f,d,v===undefined?{}:{vinit:[v]});return[(m.loglik?.integrated??m.logLik?.integrated??m.loglikIntegrated??m.loglik[1]),JSON.stringify(m.varcor??m.vcoef)]}}
 else{d.c=eta.map(e=>what==='poisson'?(()=>{let k=0,q=r();const m=Math.exp(Math.min(3,e));let P=Math.exp(-m),S=P;while(q>S&&k<200){k++;P*=m/k;S+=P}return k})():+(r()<1/(1+Math.exp(-e))));const f=`c ~ x${p2?' + x2':''} + (1 | id)`;run=v=>{const m=R.glmer(f,d,{family:what,...(v===undefined?{}:{start:{theta:[v]}})});return[m.logLik,String(m.theta)]}}
 let own;try{own=run()}catch(e){err++;if(err<3)L.push([s,e.message.slice(0,80)]);continue}n++;let best=own;for(const v of [.001,.05,.3,1,3,9,25])try{const g=run(v);if(g[0]>best[0])best=g}catch{}
 if(best[0]>own[0]+1e-5){bad++;L.push([s,...own,...best,'n='+d.x.length])}}
console.log(what,{n,bad,err});for(const l of L.slice(0,12))console.log(...l);
