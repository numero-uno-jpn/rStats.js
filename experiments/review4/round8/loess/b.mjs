import {L,rng,kinds} from "./gen.mjs";
// statistics from unit vectors
const t0=Date.now();let c=0,sat=0,ex=[],worst=0,worstMid=0;
for(let seed=1;Date.now()-t0<50000;seed++){const r=rng(seed*7+1);const k=r.pick(Object.keys(kinds)),n=r.pick([5,6,7,8,9,10,12,15,21,30,47]);const p=r.u()<.25?r.int(2,3):1;
const cols=Array.from({length:p},()=>kinds[r.pick(Object.keys(kinds))](r,n));const X=p===1?cols[0]:cols[0].map((_,i)=>cols.map(q=>q[i]));if(p===1&&new Set(X).size<2)continue;
const y=Array.from({length:n},()=>r.z());const wk=r.pick(["none","none","mild","wide","huge","zero"]);
const weights=wk==="none"?undefined:Array.from({length:n},()=>wk==="mild"?.2+r.u():wk==="wide"?10**r.int(-3,3):wk==="huge"?10**r.int(-15,15):r.int(0,3));if(weights&&!weights.some(v=>v>0))continue;
const o={span:r.pick([.3,.4,.5,.75,1,1.5]),degree:r.int(0,2),surface:r.pick(["interpolate","direct"]),...(weights?{weights}:{}),family:r.pick(["gaussian","gaussian","symmetric"])};
let f,m;try{f=L.new.loess(X,y,o)}catch(e){try{L.old.loess(X,y,o);ex.push(["throws",e.message])}catch{};continue}
m=L.mid.loess(X,y,o);
const og={...o,family:"gaussian"};const cs=Array.from({length:n},(_,j)=>L.new.loess(X,y.map((_,i)=>+(i===j)),{...og,statistics:"none"}));
const gs=L.new.loess(X,y,og).surface;
if(f.surface!==gs)continue; // robust switch: own check elsewhere
const w=weights??Array(n).fill(1),id=w.map((_,i)=>i).filter(i=>w[i]>0);
const B=id.map(i=>id.map(j=>(i===j?1:0)-cs[j].fitted[i]*Math.sqrt(w[i]/w[j])));
let one=0,two=0;for(const a of B)for(const b of B){let s=0;for(let q=0;q<a.length;q++)s+=a[q]*b[q];if(a===b)one+=s;two+=s*s}
c++;let tr=0,enp=0;for(let i=0;i<n;i++)for(let j=0;j<n;j++){enp+=cs[j].fitted[i]**2;if(i===j)tr+=cs[j].fitted[i]}
const desc=JSON.stringify({seed,k,n,p,wk,...o,weights:undefined});
if(f.oneDelta===0){sat++;if(one>1e-12)ex.push(["false sat",one,desc]);if(Number.isFinite(f.s))ex.push(["sat s finite",desc]);continue}
if(one<1e-12)ex.push(["missed sat",one,f.oneDelta,f.s,desc]);
if(!Number.isFinite(f.s))ex.push(["s",f.s,one,f.oneDelta,desc]);
const e=Math.max(Math.abs(f.oneDelta/one-1),Math.abs(f.twoDelta/two-1),Math.abs(f.enp-enp)/(enp+1),Math.abs(f.traceHat-tr)/(1+tr));
if(!(e<1e-7))ex.push(["stat",e,one,f.oneDelta,two,f.twoDelta,desc]);worst=Math.max(worst,e||0);
if(m.surface===f.surface){const q=Math.abs(m.oneDelta/f.oneDelta-1);if(!(q<1e-7))ex.push(["mid",m.oneDelta,f.oneDelta,one,desc])}
}
console.log(c,"sat",sat,"worst",worst,ex.length);const g={};for(const e of ex){(g[e[0]]??=[]).push(e)}for(const k in g){console.log(k,g[k].length);console.log(g[k].slice(0,7).map(e=>e.join(" ")).join("\n"))}
