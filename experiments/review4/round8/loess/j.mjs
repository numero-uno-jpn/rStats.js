import {L,rng,kinds,ownDirect} from "./gen.mjs";
const T={line:v=>10*v,quad:v=>10*v*v,sin:v=>10*Math.sin(3*v),exp:v=>3*Math.exp(v)};
kinds.freq2=(r,n)=>{const q=.5+.35*r.u(),c=r.int(0,40);return Array.from({length:n},()=>r.u()<q?c:r.int(0,40))};
kinds.year=(r,n)=>Array.from({length:n},()=>r.u()<.5?2020:r.int(2010,2024));
for(const [want,s] of [["year",67],["freq2",49],["freq2",126],["year",370]]){const r=rng(s*37+3);for(const k of ["freq","zero","dose","ageheap","freq2","year","age","score7","uniform","lognorm","round1"]){const n=r.pick([12,20,30,40,60,100]);const x=kinds[k](r,n),lo=Math.min(...x),hi=Math.max(...x);if(lo===hi)continue;const tn=r.pick(Object.keys(T)),F=v=>T[tn]((v-lo)/(hi-lo)),tr=x.map(F),y=tr.map(v=>+(v+.5*r.z()*(r.u()<.08?8:1)).toFixed(1));const sm=r.u()<.6;const o=sm?{span:r.pick([.5,2/3,.75]),degree:r.int(1,2),family:"symmetric"}:{span:r.pick([.5,2/3,.75]),degree:r.int(1,2)};
if(k!==want)continue;console.log("==",k,s,JSON.stringify(o));if(n<=40)console.log("x="+JSON.stringify(x)+",y="+JSON.stringify(y));const u=[...new Set(x)].sort((a,b)=>a-b);
const f=L.new.loess(x,y,o),rob=f.loessState.robust;const at=a=>u.map(v=>v+":"+a[x.indexOf(v)].toFixed(2)).join(" ");
console.log("rob",f.surface,at(rob));for(const m of["old","mid","new"])console.log(m,at(L[m].loess(x,y,o).fitted));console.log("own local LS with these rob",at(x.map(v=>ownDirect(x,y,v,{...o,weights:rob}))));
const V=f.loessState.vertices;if(V){console.log("vertices",V.v.map((v,i)=>(v+f.loessState.centre[0]).toFixed(2)+(V.ops[i].lower?"L":"")+" slope "+V.ops[i].slope.reduce((s,b,j)=>s+b*y[j],0).toFixed(2)).join(" | "));
const {a,b}={a:1,b:1};const unit=x.map((_,j)=>{const d=x.map((_,i)=>+(i===j)),q={...o,family:"gaussian",weights:rob,statistics:"none"};return L.mid.loess(x,d,q).fitted});console.log("row size",at(x.map((_,i)=>unit.reduce((s,c)=>s+Math.abs(c[i]),0))),L.new.loess(x,y,{...o,family:"gaussian",weights:rob}).surface)}
for(const it of [1,2,3,4,5,6])console.log("iter",it,L.new.loess(x,y,{...o,iterations:it}).surface,at(L.new.loess(x,y,{...o,iterations:it}).fitted))}}
