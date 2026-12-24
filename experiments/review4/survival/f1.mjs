import {N,O,rng,norm,diff,T,data} from './h.mjs';
const rel=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(b[i]/v-1)));
for(const [far,half] of [[2000,5],[2000,10],[45000,3],[45000,15],[45000,60],[45000,365],[20000,15]])for(const f of ['x+I(x^2)','x*z+I(x^2)','x*x2'])for(const [n,L] of [['new',N],['old',O]]){let w=0,nan=0,ex,wf=0;
 for(let seed=1;seed<=15;seed++){const r=rng(seed);const d=data(r,100);d.x=d.x.map(()=>Math.round((2*r()-1)*half*100)/100);d.x2=d.x.map(()=>Math.round((2*r()-1)*half*100)/100);const e={...d,x:d.x.map(v=>v+far),x2:d.x2.map(v=>v+far)};
 const q=(D,off)=>L.survregPredict(L.survreg('Surv(time,status)~'+f,D),{newdata:{x:[-half/2,0,half].map(v=>v+off),x2:[0,half/2,half].map(v=>v+off),z:[0,1,1]},type:'response',seFit:true});
 const a=q(d,0),b=q(e,far);if(b.seFit.some(Number.isNaN)){nan++;continue}const m=rel(a.seFit,b.seFit);if(m>w){w=m;ex=[a.seFit,b.seFit]}wf=Math.max(wf,rel(a.fit,b.fit))}
 console.log(far,half,f,n,'max rel err se',w.toExponential(1),'fit',wf.toExponential(1),'nan',nan,w>.05?JSON.stringify(ex):'')}
