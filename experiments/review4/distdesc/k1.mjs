import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {rng,rd} from './lib.mjs';
const r=rng(3);const lu=(a,b)=>10**(a+(b-a)*r());const e=Math.exp; const c={};
for(let i=0;i<4000;i++){const a=lu(-3.3,-.5),b=lu(-2,3);
 const lm=k=>Math.log(b)+N.lbeta(1+k/a,b);const [l1,l2,l3,l4]=[1,2,3,4].map(lm);
 const k2=1-e(2*l1-l2),k3=1-3*e(l1+l2-l3)+2*e(3*l1-l3),k4=1-4*e(l1+l3-l4)+6*e(2*l1+l2-l4)-3*e(4*l1-l4);
 if(k2<1e-3)continue;
 const ref={mean:e(l1),variance:e(l2)*k2,sd:e(l2/2)*Math.sqrt(k2),skewness:e(l3-1.5*l2)*k3/k2**1.5,kurtosis:e(l4-2*l2)*k4/k2**2-3};
 const n=N.distSummary('kumar',{a,b}),o=O.distSummary('kumar',{a,b});
 for(const k in ref){ if(ref[k]!==0&&rd(n[k],ref[k])>1e-9&&Math.abs(n[k]-ref[k])>1e-9*(k==='skewness'||k==='kurtosis'?1:0)&&!(Math.abs(ref[k])<1e-300)){c[k]=(c[k]||0)+1;if(c[k]<6)console.log(k,a,b,'new',n[k],'ref',ref[k],'old',o[k]);}}
}
console.log(c);
for(const [d1,d2] of [[3,Infinity],[2,Infinity],[1,Infinity],[8,Infinity],[8,1e12],[5,2],[5,1.5],[5,3],[5,5],[5,7]])console.log(d1,d2,JSON.stringify(N.distSummary('f',{df1:d1,df2:d2})));
console.log(JSON.stringify(N.distSummary('chisq',{df:8})));
