import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';import{gls}from'./util.mjs';
const y=[0.89,-1.62,-0.51,0.95,-0.34,-0.39,-3.63,-1.27,-1.93,-0.45,-1.51,0.13],v=[0.18,0.096,0.041,0.34,0.041,5.6,5.7,0.013,7,0.04,0.25,0.24],id=["g0","g1","g1","g2","g3","g3","g4","g4","g5","g5","g6","g6"],inn=[2,1,2,2,1,2,1,2,1,2,1,2];
const own=(t,r)=>gls(y,y.map(()=>[1]),y.map((_,i)=>y.map((_,j)=>(i===j?v[i]:0)+(id[i]===id[j]?(inn[i]===inn[j]?t:t*r):0))),true).ll+.5*Math.log(12);
const pr=t=>{let b=-1e9,a;for(let i=0;i<=4000;i++){const r=-1+i/2000;const l=own(t,r);if(l>b){b=l;a=r}}return[b,a]};
for(const[nm,L]of[['new',N],['mid',M],['old',O]]){const f=L.rmaMv(y,v,{random:'~ inn | id',struct:'CS',data:{id,inn}});console.log(nm,f.tau2,f.rho,f['fit.stats'].REML.ll,L.confintRmaMv(f,{tau2:1}).random[0],L.profileRmaMv(f,{tau2:1,steps:[2,2.8186,3.4]}).ll)}
let top=-1e9;for(let t=.05;t<5;t*=1.01){const l=pr(t)[0];if(l>top)top=l}console.log('own max',top,'cut',top-1.920729410347);for(const t of[2,2.8186,3,3.4,3.41,3.45])console.log(t,pr(t));
