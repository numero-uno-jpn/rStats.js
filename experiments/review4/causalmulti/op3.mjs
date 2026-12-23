import {N,O,rng,T,show,rel} from "./u.mjs";const u=rng(77);const st={},ex={};const b=k=>st[k]=(st[k]??0)+1;
const t0=Date.now();
for(let it=0;it<1e6&&Date.now()-t0<45000;it++){
 const n=15+u.i(20),p=1+u.i(3),us=10**(u.i(9)-4),ys=10**(u.i(9)-4),X=Array.from({length:n},()=>[1,...Array.from({length:p},(_,j)=>j==0?u.n()*us+(it%3==0?3*us:0):u.n())]),bt=X[0].map(()=>u.n());const kind=["ls","logit","pois","neg2ll"][it%4];
 const eta=r=>r.reduce((s,v,j)=>s+v*bt[j]/(j==1?us:1),0);
 let f,start=X[0].map(()=>0);
 if(kind=="ls"){const y=X.map(r=>(eta(r)+u.n())*ys);f=q=>X.reduce((s,r,i)=>s+(y[i]-r.reduce((a,v,j)=>a+v*q[j],0))**2,0)}
 else if(kind=="logit"){const y=X.map(r=>+(u()<1/(1+Math.exp(-eta(r)))));f=q=>X.reduce((s,r,i)=>{const e=r.reduce((a,v,j)=>a+v*q[j],0);return s+(e>0?e+Math.log1p(Math.exp(-e)):Math.log1p(Math.exp(e)))-y[i]*e},0)}
 else if(kind=="pois"){const y=X.map(r=>u.i(5));f=q=>X.reduce((s,r,i)=>{const e=r.reduce((a,v,j)=>a+v*q[j],0);return s+Math.exp(e)-y[i]*e},0)}
 else {const y=X.map(r=>(eta(r)+u.n())*ys);start=[...start,Math.log(ys)+1];f=q=>{const s2=Math.exp(2*q[p+1]);return X.reduce((s,r,i)=>s+.5*(y[i]-r.reduce((a,v,j)=>a+v*q[j],0))**2/s2+q[p+1],0)}}
 // truth: best of many (scaled param)
 const g=z=>f(z.map((v,j)=>v/(j==1?us:1)*((kind=="ls"||kind=="neg2ll")&&j<=p?ys:1)));
 let tr=Infinity;for(const m of ["BFGS"]){let z=start.map((v,j)=>j==p+1?v:0);for(let k=0;k<4;k++){const r=T(()=>O.optim(z,g,{method:m,control:{reltol:1e-14,maxit:500,fnscale:Math.max(1e-300,Math.abs(g(z)))}}));if(typeof r=="string")break;z=r.par;tr=Math.min(tr,r.value)}}
const H={}; for(const [L,nm] of [[N,"new"],[O,"old"]])for(const alg of ["nlminb","nlm","BFGS","CG"]){const r=T(()=>alg=="nlminb"?L.nlminb(start,f):alg=="nlm"?L.nlm(f,start):L.optim(start,f,{method:alg}));if(typeof r=="string"){b([kind,alg,nm,r.slice(0,60)].join());continue}
  const v=r.objective??r.minimum??r.value,ok=alg=="nlm"?r.code==1:r.convergence==0,par=r.par??r.estimate;
  if(!Object.is(f(par),v)&&rel(f(par),v)>1e-9){b(alg+nm+" value!=f(par)");ex[alg+nm+"v"]??=[kind,us,ys,v,f(par)]}
  const gap=(v-tr)/Math.max(Math.abs(tr),1e-300);const k=[alg,nm,ok?"conv":"noconv",gap>1e-3?"BAD":gap>1e-6?"meh":"good"].join(" ");b(k);H[alg+nm]=[v,ok];if(nm==='old'&&H[alg+'new']){const w=H[alg+'new'];const wo=(w[0]-v)/Math.max(Math.abs(tr),1e-300);if(w[0]>1e-6&&wo>1e-5){b(alg+' new worse '+(w[1]?'conv':'nc'));(ex[alg+w[1]]??=[]).push([kind,n,us,ys,'new',w[0],'old',v,ok,'truth',tr])}}if(false&&/new conv BAD/.test(k)&&(alg=="nlminb"||alg=="nlm")){(ex[k]??=[]).push([kind,"n",n,"us",us,"ys",ys,v,tr,r.message??r.code])}}
}
show(Object.fromEntries(Object.entries(st).filter(([k])=>/worse/.test(k))));for(const k in ex)if(!/v$/.test(k))show(k,ex[k].length,ex[k].slice(0,8));
