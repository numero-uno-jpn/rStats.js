// ordinary data: the same bits as before
import {N,O,rng,data} from './h.mjs';
const S=x=>JSON.stringify(x,(k,v)=>/basis|residualInputs|Info|dataUsage/.test(k)?undefined:typeof v==='number'&&!Number.isFinite(v)?String(v):v);let n=0,bad={};
const T=f=>{try{return S(f())}catch(e){return e.message}};
for(let s=1;s<=150;s++){const r=rng(s),d=data(r,20+Math.floor(r()*100),{ties:s%2===0});const cl=d.time.map((_,i)=>Math.floor(i/4));const cause=d.status.map(v=>v?(r()<.6?1:2):0);d.x=d.x.map(v=>v*[1,10,0.1][s%3]+[0,3,1][s%3]);
 const c={sr:L=>L.survreg('Surv(time,status)~x*g+strata(s)',d,{dist:['weibull','lognormal','t'][s%3]}),sr2:L=>L.survreg('Surv(time,status)~x+z+cluster(id)',d,{dist:'gaussian',weights:'wf'}),sr3:L=>L.survregPredict(L.survreg('Surv(time,status)~x+I(x^2)',d),{type:'quantile',seFit:true}),res:L=>L.survregResiduals(L.survreg('Surv(time,status)~x*z',d),{type:'dfbetas'}),
 crr:L=>L.crr(d.time,cause,d.x.map((v,i)=>[v,d.z[i]])),cl:L=>L.clogit(d.status,d.x.map((v,i)=>[v,d.z[i],v*d.z[i]]),cl),cox:L=>L.coxph('Surv(time,status)~x+z',d,{id:'id',weights:'w'}),sf:L=>L.survfit('Surv(start,time,status)~g',d,{id:'id',weights:'w'}),tm:L=>L.survSplit('Surv(time,status)~.',d,{cut:[1,4]})};
 for(const k in c){n++;if(T(()=>c[k](N))!==T(()=>c[k](O)))(bad[k]??=[]).push(s)}}
console.log(n,JSON.stringify(bad));
{const s=146,r=rng(s),d=data(r,20+Math.floor(r()*100),{ties:true});d.x=d.x.map(v=>v*[1,10,0.1][s%3]+[0,3,1][s%3]);const cl=d.time.map((_,i)=>Math.floor(i/4));for(const L of [O,N]){const m=L.clogit(d.status,d.x.map((v,i)=>[v,d.z[i],v*d.z[i]]),cl);console.log(m.coefficients,m.se,m.wald,m.warnings,m.iter)}}
