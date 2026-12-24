// lmer#693: does the ML deviance fall without bound? The independent criterion along large theta
import {makeCase} from '../../../../../../../rstats-fuzz/src/cases.mjs';import {problem} from './crit.mjs';
const d=makeCase('lmer',693).frames.d;const lev=[...new Set(d.g)].filter(v=>v!==null).sort();const ok=d.y.map((v,i)=>v!==null&&d.x1[i]!==null&&d.g[i]!==null);const I=ok.map((v,i)=>v?i:-1).filter(i=>i>=0),w=I.map(i=>Math.sqrt(d.w?.[i]??1));
const X=I.map((i,k)=>[1,d.x1[i],d.x1[i]**2,...lev.slice(1).map(l=>+(d.g[i]===l))].map(v=>v*w[k]));const c=problem(X,I.map((i,k)=>d.y[i]*w[k]),I.map(i=>d.id[i]),I.map((i,k)=>[w[k],w[k]*d.x1[i]]));
console.log('n',I.length,'groups',I.map(i=>d.id[i]).join());let best=[1e9];for(let it=0;it<6000;it++){const e=()=>Math.random()*8-3;const t=[10**e(),0,10**e()];t[1]=(Math.random()*2-1)*10**e();const v=c(t,false);if(v<best[0])best=[v,t]}
for(const m of [.1,.3,1,3,10,100,1e3])console.log(m,c(best[1].map(v=>v*m),false),best[1].map(v=>v*m).join())
