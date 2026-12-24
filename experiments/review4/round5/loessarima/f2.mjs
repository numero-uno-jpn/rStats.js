import * as A from '../lib/new.mjs';import * as O from '../lib/old.mjs';import{mk,lls,tric}from'./u.mjs';import{gen}from'./one.mjs';
const t0=Date.now();let seed=+process.argv[2]||1;const out=[];let c=0,worse=0,better=0;const byk={};
while(Date.now()-t0<45000){seed++;const g=gen(seed);const{x,y,op}=g;if(Math.max(...x)===Math.min(...x))continue;let a,o;try{a=A.loess(x,y,op);o=O.loess(x,y,op)}catch{continue}
const lo=Math.min(...x);const hi=Math.max(...x);const ex=(op.weights??x.map(()=>1)).map((v,i)=>v*a.loessState.robust[i]);const exo=(op.weights??x.map(()=>1)).map((v,i)=>v*o.loessState.robust[i]);
const xs=[...new Set(x)].sort((p,q)=>p-q);const pts=xs.slice(1).flatMap((v,i)=>[.03,.2,.5,.8,.97].map(t=>xs[i]+t*(v-xs[i])));
const pa=A.predictLoess(a,pts).fit,po=O.predictLoess(o,pts).fit;const ylo=Math.min(...y),yhi=Math.max(...y);
pts.forEach((v,i)=>{const d=Math.abs(pa[i]-po[i]);if(!(d>.3))return;c++;const e=lls(x,y,tric(x,v,op.span,ex),v,op.degree);
 // penalty relative: distance to exact when g small
 if(e.g>10||!(e.g>0)||e.deg<op.degree)return;const da=Math.abs(pa[i]-e.v),dO=Math.abs(po[i]-e.v);if(da>dO+.3){worse++;out.push([da-dO,seed,g.kind,g.n,op.span,op.degree,op.family[0],!!op.weights,v,pa[i],po[i],e.v,e.g])}else better++})}
out.sort((a,b)=>b[0]-a[0]);console.log(seed,c,worse,better);out.slice(0,25).forEach(r=>console.log(r.map(v=>typeof v==='number'?+v.toPrecision(7):v).join(' ')));
