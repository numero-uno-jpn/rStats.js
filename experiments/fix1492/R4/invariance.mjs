// row order and units: args from secs trend combos
import {problem} from './gen.mjs';import {rng} from './own.mjs';const N=await import(process.env.NOW);N.setWarningHandler?.(()=>{});
const [,,a,secs,trend,...cs]=process.argv;const t0=Date.now();let n=0,w=0,bad=0,md=0,mt=0,mse=0;const combos=cs.map(c=>c.split('+'));
for(let s=+a;Date.now()-t0<secs*1e3;s++){const P=problem(s,combos[s%combos.length]);if(+trend)P.y=P.y.map((v,i)=>+(v*.5+.15*P.data.x[i]).toFixed(3));const k=P.k,R=rng(s);const p=[...Array(k).keys()].map(i=>[R.u(),i]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);
 const f=N.rmaMv(P.y,P.V,P.opts),D=Object.fromEntries(Object.entries(P.data).map(([c,v])=>[c,p.map(i=>v[i])]));const g=N.rmaMv(p.map(i=>P.y[i]),p.map(i=>P.V[i]),{...P.opts,data:D});
 const u=1000,D3={...P.data,x:P.data.x.map(v=>v*u),yy:P.data.yy.map(v=>v*u)};const h=N.rmaMv(P.y.map(v=>v*u),P.V.map(v=>v*u*u),{...P.opts,data:D3});
 const m=f.method,ll=f=>f['fit.stats'][m].ll,q=m==='REML'?k-f.beta.length:k;n++;const fl=f.warnings.some(z=>/flat or still/.test(z));if(fl)w++;
 for(const [name,z,c,e] of [['rows',g,1,0],['units',h,u,q*Math.log(u)]]){const d=Math.abs(ll(z)+e-ll(f)),rel=(x,y)=>Math.abs(x-y)/Math.max(1e-3,Math.abs(y));const t=Math.max(...f.tau2.map((v,i)=>rel(z.tau2[i]/c/c,v)),...f.beta.map((v,i)=>Math.abs(z.beta[i]/c-v))),se=Math.max(...f.se.map((v,i)=>rel(z.se[i]/c,v)));md=Math.max(md,d);mt=Math.max(mt,t);mse=Math.max(mse,se);
  if(d>2e-6||t>1e-3||se>1e-3||z.warnings.length!==f.warnings.length){bad++;console.log(s,combos[s%combos.length].join('+'),m,name,fl?'FLAT':'','ll',ll(f),d.toExponential(1),'tau2',f.tau2,z.tau2.map(v=>v/c/c),'rho',f.rho,z.rho,z.warnings.length,f.warnings.length);}}}
console.log('n',n,'flat',w,'bad',bad,'max diff ll',md.toExponential(1),'tau2/beta',mt.toExponential(1),'se',mse.toExponential(1));
