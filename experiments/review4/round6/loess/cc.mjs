// threshold in the data: move one x a little; fitted values at observations, enp, s, anova
import {N,O,M,rng,nor,direct,dot,kinds as K} from "./u.mjs";
const kinds={...K,agesp:r=>r()<.6?40:20+Math.floor(r()*50)};const r=rng(77),T=Date.now(),ks=Object.keys(kinds),st={},ex=[];let c=0;
while(Date.now()-T<50000){const k=ks[c++%ks.length],n=[8,12,20,30][Math.floor(r()*4)];const x=Array.from({length:n},()=>kinds[k](r));if(new Set(x).size<3)continue;const R=Math.max(...x)-Math.min(...x),y=x.map(v=>10+Math.sin(v)+nor(r));const degree=1+Math.floor(r()*2);
 const j=Math.floor(r()*n);const step=1e-3*R;const path=Array.from({length:25},(_,i)=>i*step);
 const Fs=[N,O].map(L=>path.map(d=>{const xx=x.slice();xx[j]+=d+step*.37;const f=L.loess(xx,y,{degree});return{f:f.fitted,e:f.enp}}));
 const q=st[k]??={fits:0,jN:0,jO:0,maxN:0,maxO:0,eN:0,eO:0};q.fits++;const J=Fs.map(F=>{let m=0,e=0,at=0;for(let i=2;i<F.length;i++){F[i].f.forEach((v,a)=>{const d=Math.abs(v-F[i-1].f[a]);if(d>m){m=d;at=[i,a]}});e=Math.max(e,Math.abs(F[i].e-F[i-1].e))}return[m,e,at]});
 if(J[0][0]>.5)q.jN++;if(J[1][0]>.5)q.jO++;q.maxN=Math.max(q.maxN,J[0][0]);q.maxO=Math.max(q.maxO,J[1][0]);q.eN=Math.max(q.eN,J[0][1]);q.eO=Math.max(q.eO,J[1][1]);
 if(J[0][0]>.5&&J[1][0]<.2)ex.push({k,n,degree,j,J,x:n<13?x.map(v=>+v.toFixed(3)).join():''})}
console.table(st);ex.sort((a,b)=>b.J[0][0]-a.J[0][0]);console.log(ex.length,JSON.stringify(ex.slice(0,6)).replace(/},/g,'},\n'));
