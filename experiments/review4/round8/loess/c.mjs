import {L,rng,kinds,ownDirect} from "./gen.mjs";
// scale, order, translation, dup, warnings, symmetric
const t0=Date.now();const g={};const add=(k,...a)=>{(g[k]??=[]).push(a.join(" "))};let c=0,sw=0;
kinds.jit=(r,n)=>Array.from({length:n},()=>r.int(1,5)+(r.u()<.4?1e-5*r.int(-2,2):0));
kinds.gap=(r,n)=>Array.from({length:n},()=>(r.u()<.5?0:300)+3*r.u());
for(let seed=1;Date.now()-t0<52000;seed++){const r=rng(seed*13+5),k=r.pick([...Object.keys(kinds),"freq","freq","zero","dose","jit","gap"]),n=r.pick([6,8,12,20,30,45]);const x=kinds[k](r,n);if(new Set(x).size<2)continue;const y=x.map(()=>r.z());
const weights=r.u()<.4?x.map(()=>.2+r.u()):undefined;const o={span:r.pick([.3,.5,.75,1.2]),degree:r.int(0,2),family:r.pick(["gaussian","symmetric"]),weights};
const N=L.new,at=[...x,...x.map(v=>v*.5+.5*x[0])];const P=(X,Y,oo,A)=>{const f=N.loess(X,Y,oo);const p=N.predictLoess(f,A,{se:true});return{f,p}};
let a;try{a=P(x,y,o,at)}catch(e){continue}c++;if(a.f.surface==="direct")sw++;const D=JSON.stringify({seed,k,n,...o,weights:!!weights,sf:a.f.surface});
const W=a.f.warnings;if(new Set(W).size!==W.length||W.length>1)add("warn",D,W.join("|"));
if((a.f.surface==="direct")!==W.some(w=>/computed at every point/.test(w)))add("warnmismatch",D,W);
if(a.f.surface==="direct"){const d=N.loess(x,y,{...o,surface:"direct"});const e=Math.max(...d.fitted.map((v,i)=>Math.abs(v-a.f.fitted[i])),Math.abs(d.s-a.f.s)||0,Math.abs(d.oneDelta-a.f.oneDelta));if(e>1e-9)add("direct≠",D,e);if(d.surface!=="direct"||d.warnings.some(w=>/every point/.test(w)))add("dw",D,d.warnings)}
const cmp=(name,b,fy=1,fs=1)=>{const T=1e-6;if(b.f.surface!==a.f.surface){add(name+" surface",D,b.f.surface);return}
 for(const [q,u,v] of [["fit",a.p.fit,b.p.fit.map(v=>v/fy)],["se",a.p.se,b.p.se.map(v=>v/fy)],["stats",[a.f.s,a.f.enp,a.f.oneDelta,a.f.twoDelta],[b.f.s/fs,b.f.enp,b.f.oneDelta,b.f.twoDelta]]]){const m=u.findIndex((z,i)=>!(Object.is(z,v[i])||z===v[i]||Math.abs(z-v[i])<=T*(1e-3+Math.abs(z))));if(m>=0){add(name+" "+q,D,m,u[m],v[m]);return}}};
const tr=(name,X,Y,oo,A,fy,fs)=>{try{cmp(name,P(X,Y,oo,A),fy,fs)}catch(e){add(name+" throws",D,e.message)}};
const e=r.pick([-1000,-660,-520,-30,30,500,660,990]);const s=2**e;
tr("x*2^"+e,x.map(v=>v*s),y,o,at.map(v=>v*s));
tr("y*2^"+e,x,y.map(v=>v*s),o,at,s,s);
const e2=r.pick([-900,-600,-40,40,600,900]),s2=2**e2;tr("w*2^"+e2,x,y,{...o,weights:(weights??x.map(()=>1)).map(v=>v*s2)},at,1,2**(e2/2));
const s1=1e6;tr("x*1e6",x.map(v=>v*s1),y,o,at.map(v=>v*s1));tr("x/1e6",x.map(v=>v/s1),y,o,at.map(v=>v/s1));
tr("rev",x.map(v=>-v),y,o,at.map(v=>-v));
const pm=x.map((_,i)=>i).sort(()=>r.u()-.5);tr("perm",pm.map(i=>x[i]),pm.map(i=>y[i]),{...o,weights:weights&&pm.map(i=>weights[i])},at);
}
console.log(c,"switched",sw);for(const k in g)console.log(k,g[k].length,"\n  "+g[k].slice(0,3).join("\n  "));
