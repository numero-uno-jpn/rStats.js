import {N,O,rng,tr,rel,ll,bestTau} from './h.mjs';
const score=(y,v,t,reml)=>{const w=v.map(z=>1/(z+t)),s=w.reduce((a,b)=>a+b,0),m=w.reduce((a,z,i)=>a+z*y[i],0)/s,s2=w.reduce((a,z)=>a+z*z,0);return .5*(w.reduce((a,z,i)=>a+z*z*(y[i]-m)**2,0)-s+(reml?s2/s:0))};
const B=[[0.06761633806692399,0.1714166228204347,0.38033169208769196,0.33736414779603324,0.9623376932196328,0.08686428335960661,0.19617139585789517,0.3248587692085397],[0.013312052323301734,0.10864706638608818,0.10095829354369913,0.001577519272663779,0.43925640599757787,0.05429976628438709,0.011538483530077467,0.00146495357281815]];
const A=[[-1.6946714797306166,-0.4636114488238538,1.3703428865639065,-0.29073351301570777,0.38383463844791654,1.353801744328766,-1.4291594935110346,13.907491603510964],[0.05675138592177601,1.2572241173054473,0.014702360869365844,0.008918028613480962,0.6788703730459227,0.000010601626240882973,48.24288475229254,379.540837984994]];
console.log('B score',[0,1e-8,1e-6,1e-5,2e-5,5e-5,1e-4,1e-3,3.7e-3,4e-3].map(t=>[t,score(...B,t,true)]));
console.log('A score ML',[0,1e-8,1e-7,1e-6,1e-5,1e-4].map(t=>[t,score(...A,t,false)]));
// simple hunt: rounded data (2 decimals est, 2-3 decimals se), plausible
const R=rng(5);let hits=0,n=0,t0=Date.now(),bi=0;
while(Date.now()-t0<40000&&hits<12){n++;const k=R.i(3,12);const se=Array.from({length:k},()=>Math.max(.03,Math.round(100*Math.exp(R.n()*.9-1.6))/100));const tt=[0,.01,.1][R.i(0,2)];const y=se.map(s=>Math.round(100*(.3+R.n()*Math.sqrt(s*s+tt)))/100);const v=se.map(s=>s*s);
 for(const m of ['REML','ML']){const g=N.metagen(y,se,{methodTau:m});if(!(g.tau2<1e-9))continue;const b=bestTau(y,v,y.map(()=>[1]),m==='REML');const d=b.l-ll(y,v,y.map(()=>[1]),0,m==='REML');if(d>1e-3){hits++;const g2=N.rma(y,v,{method:m,control:{tau2Init:b.t,threshold:1e-12}});console.log(m,JSON.stringify({y,se,score0:score(y,v,0,m==='REML'),d,best:b.t,TE:g['TE.random'],p:g['pval.random'],ci:[g['lower.random'],g['upper.random']],rightTE:g2.beta.rows[0][0],rightp:g2.pval,rci:[g2['ci.lb'],g2['ci.ub']],rmaTau:N.rma(y,v,{method:m}).tau2}))}}}
console.log(n,hits);
