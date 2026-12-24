import {N,O,rng} from './h.mjs';const r=rng(1);let bad=0,tot=0;const ex=[];
for(let i=0;i<300;i++){const k=5+Math.floor(r()*8);const se=Array.from({length:k},()=>.1+r()*.6),te=se.map(s=>.2+(r()<.5?1.5*s:0)+(r()-.5)*2*s);for(const [nm,L] of [['new',N],['old',O]]){let q;try{q=L.trimfill(te,se)}catch(e){try{q=L.trimfill(L.metagen(te,se))}catch(e2){if(!i)console.log(e2.message);continue}}
 if(!q.k0)continue;tot++;const c=q['TE.random']??q.meta['TE.random'];const f=q.TE.filter((_,j)=>q.filled[j]);const real=q.TE.filter((_,j)=>!q.filled[j]);const mf=f.reduce((a,b)=>a+b)/f.length;const pos=mf<real.reduce((a,b)=>a+b)/real.length?'left':'right';if(pos!==q.side){bad++;ex.push([nm,q.side,pos,q.k0])}}}
console.log(tot,bad,ex.slice(0,5));
