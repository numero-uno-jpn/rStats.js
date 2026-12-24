import {N,O,t,both,rng} from './h.mjs';
const r=rng(3),n=60;const T=Array.from({length:n},()=>+(r()*30).toFixed(2)+.1),S=T.map(()=>+(r()<.7)),a=T.map(()=>+(r()*3).toFixed(1)),b=T.map(()=>+(r()*3).toFixed(1)),g=T.map((_,i)=>'c'+i%8);
const d={T,S,a,b,g};
both('coxme2',L=>L.format(L.coxme('Surv(T,S)~a+b+(1|g)',d)));
both('coxme3',L=>L.format(L.coxme('Surv(T,S)~a+(1|g)',d)));
console.log(N.coxme('Surv(T,S)~a+b+(1|g)',d).df, N.coxme('Surv(T,S)~a+(1|g)',d).df);
