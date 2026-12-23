import {L,rng,kinds,ownDirect} from "./gen.mjs";
const T=[v=>2*v+1,v=>Math.sin(v*2),v=>v*v];const t0=Date.now();
const tab={};const ex=[];
for(let seed=1;Date.now()-t0<50000;seed++){const r=rng(seed);for(const k of Object.keys(kinds)){const n=r.pick([10,15,20,30,50,80,120]);const x=kinds[k](r,n);const lo=Math.min(...x),hi=Math.max(...x);if(lo===hi)continue;
const degree=r.pick([1,2,2]),span=r.pick([.3,.5,2/3,.75,.75]),ti=r.int(0,2),f=v=>10*T[ti]((v-lo)/(hi-lo)*2);const tr=x.map(f),y=tr.map(v=>v+r.z());
const o={span,degree};const a={};for(const m of["old","mid","new"])a[m]=L[m].loess(x,y,o);const d=L.new.loess(x,y,{...o,surface:"direct"}).fitted;
const own=x.map(v=>ownDirect(x,y,v,o));
const t=tab[k]??={fits:0,midSw:0,few:0,unst:0,ownbad:0,worse:0,better:0,small:0,miss:0};t.fits++;
if(d.some((v,i)=>Math.abs(v-own[i])>1e-6*(1+Math.abs(v))))t.ownbad++;
const E=(p,q)=>Math.max(...p.map((v,i)=>Math.abs(v-q[i])));
const rm=p=>Math.sqrt(p.reduce((s,v,i)=>s+(v-tr[i])**2,0)/n);
if(a.mid.surface==="direct")t.midSw++;
if(a.new.surface==="direct"){const few=a.new.warnings.some(w=>/too few/.test(w));few?t.few++:t.unst++;const c=E(a.old.fitted,a.new.fitted);if(few){if(c<.3)t.small++;const ro=rm(a.old.fitted),rn=rm(a.new.fitted);if(rn>ro*1.05)t.worse++;if(rn<ro*.95)t.better++;if(rn>ro*1.3)ex.push([k,seed,n,span,+degree,ti,ro.toFixed(2),rn.toFixed(2),"rmse worse"])}}
else{const en=E(a.new.fitted,own),eo=E(a.old.fitted,own);if(en>3&&eo<en/3){t.miss++;ex.push([k,seed,n,span,degree,ti,eo.toFixed(2),en.toFixed(2),"miss"])}}
if(!Number.isFinite(a.new.s)&&a.new.oneDelta!==0)ex.push(["s",k,seed]);
}}
console.table(tab);console.log(ex.length,ex.slice(0,40).map(String).join("\n"))
