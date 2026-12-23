import {N,M,O,rng,run} from "./h.mjs";
for(const s of [49,53]){const r=rng(s+700),ng=r.int(8,20),per=r.int(5,10),n=ng*per;const id=Array.from({length:n},(_,i)=>"s"+(100+i%ng)),b0=Array.from({length:ng},()=>r.z()),b1=b0.map(()=>r.z()*.5);
const X=id.map(()=>r.int(0,30)/10),z=X.map(()=>r.z()),g=X.map(()=>r.pick(["a","b","c"])),w=X.map(()=>r.pick([1,2]));
const y=X.map((v,i)=>{const u=r.u();const e=1.2*v-.2*v*v+.4*z[i]+b0[i%ng]+b1[i%ng]*(v-1.5)+(g[i]=="b"?.5:0)+Math.log(u/(1-u));return "L"+(1+[0,1.3].filter(c=>e>c).length)});
for(const [o0,u] of [[0,1],[-1.5,1],[1990,1],[1.7e12,8.64e8]])for(const [nm,m] of [["new",N],["mid",M],["old",O]]){const q=run(()=>m.clmm(s==49?"y ~ 0 + x + (1 | id)":"y ~ 0 + x + (x | id)",{y,x:X.map(v=>o0+u*v),id},s==49?{threshold:"equidistant"}:{link:"probit"}));console.log(s,o0,nm,q.e??[q.v.logLik,q.v.warnings])}}
