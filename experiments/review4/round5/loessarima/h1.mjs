import * as A from '../lib/new.mjs';import * as O from '../lib/old.mjs';import * as M from '../lib/mid.mjs';import{mk,lls,tric}from'./u.mjs';
// weighed doses: nominal levels 0,1,2,4,8; read to 4 (5) decimals
let best=[];const t0=Date.now();let c=0,bad=[0,0,0],s=0;const dec=+process.argv[2]||4,sd=+process.argv[3]||3e-4,span=+process.argv[4]||.75,degree=+process.argv[5]||2;
while(Date.now()-t0<40000&&c<1500){s++;const R=mk(s);const nom=[1,1,1,2,2,2,3,3,3,4,4,4,5,5,5,7,7,7];const x=nom.map(v=>+(v+sd*R.N()).toFixed(dec));const y=nom.map(v=>+(30+5*Math.sin(v/2)+R.N()).toFixed(1));c++;
const f=[A,M,O].map(Z=>Z.loess(x,y,{span,degree}));const e=x.map(v=>lls(x,y,tric(x,v,span,x.map(()=>1)),v,degree));const w=f.map(q=>Math.max(...q.fitted.map((v,i)=>Math.abs(v-e[i].v))));w.forEach((v,k)=>{if(v>2)bad[k]++});if(w[0]>2&&w[1]<1&&w[2]<1)best.push([w[0],s,x.join(','),y.join(','),f.map(q=>q.fitted.map(v=>v.toFixed(2)).join(' ')).join('\n'),f.map(q=>q.enp).join(' '),f.map(q=>q.s).join(' ')])}
best.sort((a,b)=>b[0]-a[0]);console.log(dec,sd,span,degree,c,bad,best.length);console.log((best[0]||[]).join('\n'));
