import {L,rng,kinds,ownDirect} from "./gen.mjs";
const T={line:v=>10*v,quad:v=>10*v*v,exp:v=>3*Math.exp(v)};
kinds.freq2=(r,n)=>{const q=.5+.35*r.u(),c=r.int(0,40);return Array.from({length:n},()=>r.u()<q?c:r.int(0,40))};
kinds.year=(r,n)=>Array.from({length:n},()=>r.u()<.5?2020:r.int(2010,2024));
const t0=Date.now(),tab={},ex=[];
for(let seed=1;Date.now()-t0<50000;seed++){const r=rng(seed*41+3);for(const k of ["freq","zero","dose","ageheap","freq2","year","age","score7","round1"])for(const out of [0,.05]){const n=r.pick([12,20,30,40,60,100]);const x=kinds[k](r,n),lo=Math.min(...x),hi=Math.max(...x);if(lo===hi)continue;const tn=r.pick(Object.keys(T)),F=v=>T[tn]((v-lo)/(hi-lo)),tr=x.map(F),y=tr.map(v=>v+.5*r.z()*(r.u()<out?8:1));
for(const family of ["gaussian","symmetric"]){const o={span:r.pick([.5,2/3,.75]),degree:r.int(1,2),family};const f=L.new.loess(x,y,o);const t=tab[family+" out "+out+" "+k]??={fits:0,sw:0,warn:0,miss:0,missMid:0};t.fits++;if(f.surface==="direct"){t.sw++;continue}if(f.warnings.length){t.warn++;continue}
const q=L.old.loess(x,y,o),m=L.mid.loess(x,y,o),rob=f.loessState.robust;let b=null;
x.forEach((v,i)=>{const own=ownDirect(x,y,v,{...o,weights:rob});const en=Math.abs(f.fitted[i]-own),eo=Math.abs(q.fitted[i]-own);if(en>2&&eo<en/2&&Math.abs(f.fitted[i]-tr[i])>2&&Math.abs(q.fitted[i]-tr[i])<1&&(!b||en>b[0]))b=[en,v,y[i],f.fitted[i],q.fitted[i],own,tr[i],rob[i]]});
if(b){t.miss++;ex.push({n,k,out,tn,seed,o,b,mid:m.surface,x,y})}}}}
console.table(Object.fromEntries(Object.entries(tab).filter(([k,t])=>t.miss||t.sw)));console.log(ex.length);
ex.sort((a,b)=>b.b[0]-a.b[0]);for(const e of ex.slice(0,14))console.log(e.k,e.out,e.n,e.tn,e.seed,JSON.stringify(e.o),"[err,x,y,new,old,own,true,rob]",e.b.map(v=>+v.toFixed(2)).join(" "),e.mid);
// growth ratio of the smallest, and one printed
const s=ex.filter(e=>e.n<=20).sort((a,b)=>b.b[0]-a.b[0])[0];if(s){console.log(JSON.stringify({...s,y:s.y.map(v=>+v.toFixed(1))}))}
for(const e of ex.slice(0,14)){const rob=L.new.loess(e.x,e.y,e.o).loessState.robust,o={...e.o,family:"gaussian",weights:rob,statistics:"none"};const u=e.x.map((_,j)=>{const d=e.x.map((_,i)=>+(i===j));const a=L.new.loess(e.x,d,o);return[a,L.new.loess(e.x,d,{...o,surface:"direct"})]});const G=k=>e.x.map((_,i)=>u.reduce((s,v)=>s+Math.abs(v[k].fitted[i]),0));const a=G(0),b=G(1);const i=e.x.indexOf(e.b[1]);console.log("weights→surface",u[0][0].surface,"size at x",a[i].toFixed(2),"direct",b[i].toFixed(2),"max ratio",Math.max(...a.map((v,j)=>v/b[j])).toFixed(2))}
