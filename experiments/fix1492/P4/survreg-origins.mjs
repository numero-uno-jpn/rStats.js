// survreg at far origins and other units against the same data at the origin
import {N,O,rng,norm,data} from './h.mjs';
const L=process.argv[2]==='old'?O:N, sets=+(process.argv[3]??40);
const forms=['x','x+I(x^2)','x*z','(x+I(x^2))*z','x*x2','x*x2*z','x*g','x*z*g+strata(s)','x+I(x^2)+strata(s)','x+x2+z','x+I(x^2)-1','x*z+cluster(id)'];
const dists=['weibull','lognormal','loglogistic','gaussian','exponential'];
const out={};const t0=Date.now();
const rel=(a,b)=>Math.max(0,...a.flat().map((v,i)=>{const w=b.flat()[i];if(Number.isNaN(v)&&Number.isNaN(w))return 0;const d=Math.abs(v-w)/Math.max(1e-6,Math.abs(w));return Number.isNaN(d)?Infinity:d}));
for(let s=0;s<sets;s++){const r=rng(s+31),n=60+Math.floor(r()*60),d=data(r,n);const hw=[3,15,60][s%3];
 const m=d.x.length;const X=d.x.map(()=>Math.round((2*r()-1)*hw*10)/10),X2=d.x.map(()=>Math.round((2*r()-1)*hw*10)/10);
 for(const f of forms){const dist=dists[Math.floor(r()*(f.includes('strata')?4:5))];
  const at=(o,u)=>{const q=v=>(v+o)*u;const D={...d,x:X.map(q),x2:X2.map(q)};
   const fit=L.survreg('Surv(time,status)~'+f,D,{dist});
   const nd={x:[-.5*hw,0,hw].map(q),x2:[.3*hw,.1*hw,-hw].map(q),z:[0,1,1],g:['a','b','c'],s:['u','v','u'],id:[1,1,1]};
   let p;try{p=L.survregPredict(fit,{newdata:nd,type:'uquantile',p:[.3,.7],seFit:true})}catch(e){p={fit:[NaN],seFit:[NaN],e:e.message}}
   const db=L.survregResiduals(fit,{type:'ldcase'}),dr=L.survregResiduals(fit,{type:'ldresp'}),dz=L.survregResiduals(fit,{type:'dfbetas'}).map(v=>v[v.length-1]);
   return {fit,p,db,dr,dz,lp:fit.linearPredictors}};
  if(f.endsWith('-1')) { const b=at(0,1);for(const u of [1e-6,1e5]){cmp(f,'unit '+u,b,at(0,u))} continue}
  const b=at(0,1);
  for(const o of [100,2000,5000,45000,2.46e6])cmp(f,'origin '+o,b,at(o,1));
  cmp(f,'45000 day->s',b,at(45000,86400));cmp(f,'45000 1e-6',b,at(45000,1e-6));}}
function cmp(f,o,b,c){const k=o;const e=out[k]??={n:0,ll:0,lp:0,fit:0,se:0,ld:0,dfbetas:0,nan:0,warn:0,iter:0,where:{}};e.n++;
 const v={ll:Math.abs(b.fit.loglik[1]-c.fit.loglik[1]),lp:rel(c.lp,b.lp),fit:rel(c.p.fit,b.p.fit),se:rel(c.p.seFit,b.p.seFit),ld:Math.max(rel(c.db,b.db),rel(c.dr,b.dr)),dfbetas:rel(c.dz,b.dz)};
 for(const q in v)if(!(v[q]<=e[q])){e[q]=v[q];e.where[q]=f}
 const nn=q=>q.fit.coefficients.filter(Number.isNaN).length;if(nn(b)!==nn(c)){e.nan++;}
 if(b.fit.warnings.length!==c.fit.warnings.length)e.warn++;if(b.fit.iter!==c.fit.iter)e.iter++}
for(const k in out){const e=out[k];console.log(k.padEnd(14),'n',e.n,'ll',e.ll.toExponential(1),'lp',e.lp.toExponential(1),'fit',e.fit.toExponential(1),'se',e.se.toExponential(1),'ld',e.ld.toExponential(1),'dfbetas',e.dfbetas.toExponential(1),'NaN',e.nan,'warn',e.warn,'iter',e.iter,JSON.stringify(e.where))}
console.log((Date.now()-t0)/1000,'s');
