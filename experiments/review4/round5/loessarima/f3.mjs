import * as A from '../lib/new.mjs';import * as O from '../lib/old.mjs';import * as M from '../lib/mid.mjs';import{mk,lls,tric}from'./u.mjs';
const t0=Date.now();let seed=+process.argv[2]||1;const out=[];const T={};
while(Date.now()-t0<50000){seed++;const R=mk(seed);const n=R.int(10,50),L=R.int(4,10),dl=R.int(2,8),jit=10**-dl;const shape=R.pick(['lev','levsome','grid']);
const x=Array.from({length:n},(_,i)=>shape==='grid'?+(i+jit*(R.u()-.5)).toFixed(9):R.int(1,L)+(shape==='lev'||R.u()<.3?jit*(R.u()-.5):0));const y=x.map(v=>30+5*Math.sin(v/2)+R.N());
const span=R.pick([.3,.4,.5,.6,.75,.75,1]),degree=R.pick([1,2]);let f;try{f=[A,M,O].map(Z=>Z.loess(x,y,{span,degree}))}catch{continue}
const lo=Math.min(...x),hi=Math.max(...x);const pts=[];for(let k=1;k<60;k++)pts.push(lo+(hi-lo)*k/60);const p=[A,M,O].map((Z,i)=>Z.predictLoess(f[i],pts).fit);
const key=shape+' 1e-'+dl;T[key]??={n:0,badN:0,badM:0,badO:0,newOnly:0};const t=T[key];t.n++;const ex=pts.map(v=>lls(x,y,tric(x,v,span,x.map(()=>1)),v,degree));
const bad=p.map(q=>Math.max(0,...q.map((v,i)=>ex[i].g<5&&ex[i].deg===degree?Math.abs(v-ex[i].v):0)));if(bad[0]>4)t.badN++;if(bad[1]>4)t.badM++;if(bad[2]>4)t.badO++;if(bad[0]>4&&bad[2]<2){t.newOnly++;out.push([bad[0],seed,shape,dl,n,L,span,degree,bad[1],bad[2]])}}
out.sort((a,b)=>b[0]-a[0]);console.log(seed);console.table(T);out.slice(0,20).forEach(r=>console.log(r.map(v=>typeof v==='number'?+v.toPrecision(5):v).join(' ')));
