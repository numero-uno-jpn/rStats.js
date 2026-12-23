import {N,O,t,both,rng} from './h.mjs';
const r=rng(5),n=60;const T=Array.from({length:n},()=>Math.ceil(r()*30)),S=T.map(()=>+(r()<.7)),a=T.map(()=>+(r()*3).toFixed(1)),g=T.map((_,i)=>['lo','hi','mid'][i%3]);
const d={T,S,a,g};
for(const nn of [{a:[1,3]},{a:[2]},undefined]){
 const q=N.survfitCoxph(N.coxph('Surv(T,S)~a+strata(g)',d),nn?{newdata:nn}:{});
 console.log(N.format(q)); console.log('med',JSON.stringify(q.median),JSON.stringify(q.strataNames),q.time.length,q.surv.length,q.surv[0].length);
 q.surv.forEach((s,c)=>{for(const z of q.strataNames){const idx=q.time.map((_,i)=>i).filter(i=>q.strata[i]===z);const k=idx.find(i=>s[i]<=.5);console.log(' brute',c+1,z,k===undefined?'NA':q.time[k])}});
 const p=N.survPlotData(q,{fun:'cumhaz'}); 
 for(const G of [...new Set(p.layers.steps.map(r=>r.group))]) console.log(G, p.layers.steps.filter(r=>r.group===G).slice(-2).map(r=>[r.x,r.y.toFixed(4)].join(':')).join(' '), p.layers.riskTable.filter(r=>r.group===G).map(r=>r.nRisk).join(','));
 const e=N.survPlotData(q,{fun:'event'}).layers.steps.slice(0,3); console.log(JSON.stringify(e));
}
const cx=N.coxph('Surv(T,S)~a*g',{...d}); console.log(JSON.stringify(N.coxphForestData(cx).layers.rows.map(r=>[r.term,r.level,r.coef,r.n,+r.estimate.toFixed(3),r.reference])));
const cx2=N.coxph('Surv(T,S)~g+a',d,{contrasts:{g:'contr.sum'}}); 
