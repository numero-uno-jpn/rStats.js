import {N,M,O,tr,crit} from './lib.mjs';
const x0=[34.66,1.436,0.170,1.036,-0.703,-0.202,-0.054],x1=[-1.41,-1.235,0.0378,1.165,-1.188,0.988,2.04],y0=[46.98,0.582,1.279,-2.90,-3.60,-0.88,1.36],g=['g0','g1','g2','g3','g4','g2','g4'],w=[30,2,.1,1,1,.1,1];
for(const oy of [0,100,1e4,1e6]){const y=y0.map(v=>v+oy);for(const [k,D] of [['new',N],['mid',M],['old',O]]){const f=tr(()=>D.lmer('y~x0+x1+(0+x0|g)',{y,x0,x1,g},{REML:true,weights:w}));console.log(oy,k,f.err?.slice(0,60)??[f.theta[0],f.logLik,f.sigma,...f.fixef])}
}
const c=crit(y0,x0.map((v,i)=>[1,v,x1[i]]),x0,g,w,true);console.log([0,.1,1,3,6.24,10,30,100,1e3,1e4,1e5,1e6].map(t=>t+':'+(-c(t)/2).toFixed(5)).join(' '));
