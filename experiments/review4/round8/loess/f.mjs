import {L,rng,kinds,ownDirect} from "./gen.mjs";
// y scale in old/mid/new
{const r=rng(4),x=Array.from({length:12},(_,i)=>i),y=x.map(()=>r.z());for(const e of [-1000,-660,-520,1,520,660,990]){console.log(e,...["old","mid","new"].map(k=>{const f=L[k].loess(x,y.map(v=>v*2**e));return k+" "+f.s/2**e}))}
const X=[1,1,2,2,2,3,3,4,5,5,6,1],a=k=>[L[k].loess(X,y).fitted[0],L[k].loess(X.map(v=>-v),y).fitted[0]];console.log("rev",a("old"),a("new"))}
const t0=Date.now();const T={line:v=>10*v,quad:v=>10*v*v,sin:v=>10*Math.sin(3*v),exp:v=>3*Math.exp(v)};const tab={},ex=[],pm=[],px=[];
kinds.freq2=(r,n)=>{const q=.5+.35*r.u(),c=r.int(0,40);return Array.from({length:n},()=>r.u()<q?c:r.int(0,40))};
kinds.year=(r,n)=>Array.from({length:n},()=>r.u()<.5?2020:r.int(2010,2024));
for(let seed=1;Date.now()-t0<50000;seed++){const r=rng(seed*37+3);for(const k of ["freq","zero","dose","ageheap","freq2","year","age","score7","uniform","lognorm","round1"]){const n=r.pick([12,20,30,40,60,100]);const x=kinds[k](r,n),lo=Math.min(...x),hi=Math.max(...x);if(lo===hi)continue;const tn=r.pick(Object.keys(T)),sd=.5,F=v=>T[tn]((v-lo)/(hi-lo)),tr=x.map(F),y=tr.map(v=>v+sd*r.z()*(r.u()<.08?8:1));
const sm=r.u()<.6;const o=sm?{span:r.pick([.5,2/3,.75]),degree:r.int(1,2),family:"symmetric",statistics:"none"}:{span:r.pick([.5,2/3,.75]),degree:r.int(1,2),statistics:"none"};
const f=L.new.loess(x,y,o),m=L.mid.loess(x,y,o),q=L.old.loess(x,y,o);const t=tab[k]??={sym:0,byW:0,midDirect:0,few:0,better:0,worse:0,much:0,o:0,n:0,pred:0,predBad:0};
const rm=p=>Math.sqrt(p.reduce((s,v,i)=>s+(v-tr[i])**2,0)/n);
if(sm){t.sym++;if(f.warnings.some(w=>/robustness/.test(w))){t.byW++;if(m.surface==="direct")t.midDirect++;const a=rm(q.fitted),b=rm(f.fitted);t.o+=a*a;t.n+=b*b;if(b<.95*a)t.better++;if(b>1.05*a)t.worse++;if(b>1.5*a&&b>.4){t.much++;ex.push([k,seed,n,tn,JSON.stringify(o),m.surface,"old",a.toFixed(2),"new",b.toFixed(2)])}}}
// predictions between
const g=Array.from({length:60},(_,i)=>lo+(hi-lo)*(i+.5)/60),pn=L.new.predictLoess(f,g).fit,po=L.old.predictLoess(q,g).fit;t.pred++;
const E=p=>Math.max(...p.map((v,i)=>Math.abs(v-F(g[i]))));const en=E(pn),eo=E(po);if(!f.warnings.length&&en>4&&en>2*eo){t.predBad++;px.push([k,seed,n,tn,JSON.stringify(o),"old",eo.toFixed(2),"new",en.toFixed(2)])}
if(f.warnings.length&&en>6&&en>2*eo)pm.push([k,seed,n,tn,JSON.stringify(o),f.surface,m.surface,"old",eo.toFixed(2),"new",en.toFixed(2)])
}}
for(const t of Object.values(tab)){t.o=Math.sqrt(t.o/t.byW).toFixed(2);t.n=Math.sqrt(t.n/t.byW).toFixed(2)}
console.table(tab);console.log("much worse",ex.length,"\n"+ex.slice(0,10).join("\n"));console.log("pred no warning",px.length,"\n"+px.slice(0,10).join("\n"));console.log("pred w warning",pm.length,"\n"+pm.slice(0,10).join("\n"))
