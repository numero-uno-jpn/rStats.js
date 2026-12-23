// rma ML, REML: is the log-likelihood reached the same (1e-5) in every unit? 1e-6 .. 1e9
import{u,z,seed,llt}from'./util.mjs';import * as N from './now.mjs';import * as W from '../r5/lib/new.mjs';seed(11);const U=[1e-6,1e-3,1e2,1e4,1e5,1e6,1e7,1e9];const c={};
for(let q=0;q<2500;q++){const k=3+Math.floor(u()*9),v=[],y=[],x=[];const t=[0,.05,1][q%3];for(let i=0;i<k;i++){const vv=Math.exp(2.6*z()-1);v.push(vv);y.push(Math.sqrt(vv+t)*z()*1.3);x.push(z())}const mod=q%4===3&&k>4,X=y.map((_,i)=>mod?[1,x[i]]:[1]);
for(const m of['ML','REML']){let best=llt(y,v,X,0,m==='REML');for(let g=1e-4;g<1e4;g*=1.15)best=Math.max(best,llt(y,v,X,g,m==='REML'));for(const[nm,L]of[['now',N],['new',W]])for(const s of[1,...U]){let f;try{f=L.rma(y.map(a=>a*s),v.map(a=>a*s*s),{method:m,...(mod?{mods:x}:{})})}catch(e){const key=nm+' err';c[key]=(c[key]??0)+1;continue}const l=llt(y,v,X,f.tau2/s/s,m==='REML');if(l<best-1.2e-5){const key=nm+' '+m+' short '+s.toExponential(0);c[key]=(c[key]??0)+1}}}}
console.log(c)
