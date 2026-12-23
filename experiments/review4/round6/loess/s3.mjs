import {N,O,M,rng,nor,direct,dot,kinds as K} from "./u.mjs";
const kinds={...K,spike5:r=>r()<.5?5:r()*10,spike3:r=>r()<.35?5:r()*10,agesp:r=>r()<.6?40:20+Math.floor(r()*50),zero6:r=>r()<.65?0:-Math.log(1-r())*3,zero7n:r=>r()<.7?0:Math.floor(-Math.log(1-r())*20),limit:r=>Math.max(1,Math.exp(nor(r))),cap:r=>Math.min(60,50+10*nor(r)),bmi:r=>r()<.6?25:18+r()*20,mode:r=>r()<.68?100:Math.round(60+r()*90)};
const which=process.argv[3]?.split(',')??Object.keys(kinds);const deg=process.argv[2]==='d'?undefined:+process.argv[2];
const r=rng(11),T=Date.now();let c=0;const st={},w=[];
while(Date.now()-T<48000){const k=which[c++%which.length];const n=[20,30,50,80,150][Math.floor(r()*5)];const x=Array.from({length:n},()=>kinds[k](r));
 if(new Set(x).size<4)continue;const lo=Math.min(...x),hi=Math.max(...x),f=v=>10+5*Math.sin(3*(v-lo)/(hi-lo));const y=x.map(v=>f(v)+nor(r));
 const opt=process.argv[2]==='d'?{}:{degree:deg,span:2/3,family:'symmetric'};
 const F=[N,M,O].map(L=>L.loess(x,y,opt));const g=Array.from({length:50},(_,i)=>lo+(hi-lo)*i/49);const P=F.map((q,i)=>[N,M,O][i].predictLoess(q,g).fit);
 const q=st[k]??={fits:0,badN:0,badM:0,badO:0,maxN:0,maxM:0,maxO:0,obsN:0,obsO:0};q.fits++;
 const e=P.map(p=>Math.max(...p.map((v,i)=>Number.isNaN(v)?0:Math.abs(v-f(g[i])))));['N','M','O'].forEach((L,i)=>{if(e[i]>8)q['bad'+L]++;q['max'+L]=Math.max(q['max'+L],e[i])});
 q.obsN=Math.max(q.obsN,...x.map((v,i)=>Math.abs(F[0].fitted[i]-f(v))));q.obsO=Math.max(q.obsO,...x.map((v,i)=>Math.abs(F[2].fitted[i]-f(v))));
 if(e[0]>8&&e[2]<3&&n<=30)w.push({k,n,e,x:x.map(v=>+v.toFixed(3)).join()})}
for(const k in st)for(const j in st[k])st[k][j]=+st[k][j].toPrecision(3);console.table(st);console.log(w.length,w.sort((a,b)=>a.n-b.n).slice(0,4));
