import {N,O,rng,data} from './h.mjs';
const L=process.argv[2]==='old'?O:N;const out={};
for(let seed=1;seed<=40;seed++){const r=rng(seed);const n=40+Math.floor(r()*40);const d=data(r,n,{ties:true});d.x=d.x.map(v=>Math.round(v*1000)/100);const cl=d.time.map((_,i)=>Math.floor(i/(seed%3?4:2)));
 for(const [f,g] of Object.entries({'x':(x)=>[x],'x*z':(x,z)=>[x,z,x*z],'x+x2':x=>[x,x*x],'alias':(x,z)=>[x,z,2*x-z]})){let a;for(const [o,u] of [[0,1],[2000,1],[45000,1],[2.46e6,1],[45000,86400]]){let m;try{m=L.clogit(d.status,d.x.map((v,i)=>g((v+o)*u,d.z[i])),cl)}catch(e){m={wald:NaN,coefficients:[NaN],loglik:[0,0],warnings:[e.message],z:[NaN]}}
  const nn=m.coefficients.filter(Number.isNaN).length;if(o===0){a={m,nn};const e=out[f+' 0']??={sep:0,nan:0};if(m.warnings.length)e.sep++;if(nn)e.nan++;continue}
  const e=out[f+' '+o+' '+u]??={wald:0,ll:0,z:0,nan:0,warn:0,silent:0,ex:''};
  e.ll=Math.max(e.ll,Math.abs(m.loglik[1]-a.m.loglik[1]));const w=Math.abs(m.wald-a.m.wald);if(!(w<=e.wald)){e.wald=w}
  const last=f==='alias'?0:m.z.length-1;const dz=Math.abs(m.z[last]-a.m.z[last]);if(dz>e.z)e.z=dz;
  if(nn!==a.nn){e.nan++;e.ex+=' '+seed}if(m.warnings.length!==a.m.warnings.length){e.warn++;e.ex+=' w'+seed}if(nn>(f==='alias'?1:0)&&!m.warnings.length){e.silent++}}}}
for(const k in out)console.log(k,JSON.stringify(out[k]));
