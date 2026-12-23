import {L,rng,kinds,ownDirect} from "./gen.mjs";
// few-switches: is it needless / worse? truth RMSE over data, by truth and noise; plus misses at data and between
const t0=Date.now();const T={line:v=>10*v,quad:v=>10*v*v,sin:v=>10*Math.sin(3*v),exp:v=>3*Math.exp(v)};const tab={},ex=[];let miss=[];
kinds.freq2=(r,n)=>{const q=.5+.35*r.u(),c=r.int(0,40);return Array.from({length:n},()=>r.u()<q?c:r.int(0,40))};
kinds.twofreq=(r,n)=>Array.from({length:n},()=>{const u=r.u();return u<.4?10:u<.7?20:r.int(0,30)});
kinds.year=(r,n)=>Array.from({length:n},()=>r.u()<.5?2020:r.int(2010,2024));
kinds.capped=(r,n)=>Array.from({length:n},()=>Math.min(20,Math.round(18+5*r.z())));
for(let seed=1;Date.now()-t0<52000;seed++){const r=rng(seed*31+3);for(const k of ["freq","zero","dose","ageheap","freq2","twofreq","year","capped","score5","pois"]){const n=r.pick([15,20,30,40,60,100]);const x=kinds[k](r,n),lo=Math.min(...x),hi=Math.max(...x);if(lo===hi)continue;const tn=r.pick(Object.keys(T)),sd=r.pick([.3,1]),tr=x.map(v=>T[tn]((v-lo)/(hi-lo))),y=tr.map(v=>v+sd*r.z());const o={span:r.pick([.5,2/3,.75]),degree:r.int(1,2),family:r.pick(["gaussian","symmetric"])};
const f=L.new.loess(x,y,{...o,statistics:"none"}),q=L.old.loess(x,y,{...o,statistics:"none"});const t=tab[k]??={fits:0,direct:0,few:0,better:0,worse:0,much:0,sumOld:0,sumNew:0};t.fits++;
const rm=p=>Math.sqrt(p.reduce((s,v,i)=>s+(v-tr[i])**2,0)/n);
if(f.surface==="direct"){t.direct++;if(f.warnings.some(w=>/too few/.test(w))){t.few++;const a=rm(q.fitted),b=rm(f.fitted);t.sumOld+=a*a;t.sumNew+=b*b;if(b<.95*a)t.better++;if(b>1.05*a)t.worse++;if(b>1.5*a&&b>sd*.7){t.much++;ex.push([k,seed,n,tn,sd,JSON.stringify(o),a.toFixed(2),b.toFixed(2)])}}}
else if(o.family==="gaussian"){const m=[];x.forEach((v,i)=>{const d=ownDirect(x,y,v,o);const en=Math.abs(f.fitted[i]-d),eo=Math.abs(q.fitted[i]-d);if(en>2*sd&&en>3*eo&&Math.abs(f.fitted[i]-tr[i])>2*sd&&Math.abs(q.fitted[i]-tr[i])<sd)m.push([v,f.fitted[i].toFixed(2),q.fitted[i].toFixed(2),d.toFixed(2),tr[i].toFixed(2)])});if(m.length)miss.push([k,seed,n,tn,sd,JSON.stringify(o),JSON.stringify(m.slice(0,3))])}
}}
for(const t of Object.values(tab)){t.sumOld=Math.sqrt(t.sumOld/t.few).toFixed(3);t.sumNew=Math.sqrt(t.sumNew/t.few).toFixed(3)}
console.table(tab);console.log("much worse",ex.length,"\n"+ex.slice(0,10).join("\n"));console.log("miss",miss.length,"\n"+miss.slice(0,12).join("\n"))
