// node cmp.mjs <dev> <seed0> <seconds> <links> <modes> <nlo> <nhi>: limits of new.mjs against mine; differences judged by refits
import{make,N,tr}from"./gen.mjs";import{judge}from"./judge.mjs";import{stat}from"./prof.mjs";import{bfgs}from"./clmlib.mjs";
const[,,dev,s0,sec,links,modes,lo,hi]=process.argv,L=await import(dev),T0=Date.now(),ls=links.split(","),ms=modes.split(",");let n=0,lims=0,dif=0,ta=0,tb=0,nana=0,nanb=0,better=0,worse=0;const slow=[];
const pr=x=>+x.toPrecision(7);
for(let k=0;Date.now()-T0<sec*1e3;k++){const seed=+s0+k,mode=ms[k%ms.length],link=ls[Math.floor(k/ms.length)%ls.length];const q=make(seed,+lo,+hi,mode,link);if(!q||q.A.warnings.length)continue;
 const time=f=>{const t=performance.now();const r=tr(f);return[r,performance.now()-t]};const F=L.clm(q.fm,q.d,q.o);let a,b,x,y;if(k&1){[a,x]=time(()=>N.clmConfint(q.A));[b,y]=time(()=>L.clmConfint(F))}else{[b,y]=time(()=>L.clmConfint(F));[a,x]=time(()=>N.clmConfint(q.A))}
 n++;ta+=x;tb+=y;if(Math.max(x,y)>3000)slow.push([seed,Math.round(x),Math.round(y)].join(":"));if(a.err||b.err){console.log(seed,mode,link,a.err,b.err);continue}
 const nA=(q.P.K-1)*q.P.N[0].length;
 a.values.forEach((r,j)=>r.forEach((u,h)=>{const v=b.values[j][h];lims++;nana+=u!==u;nanb+=v!==v;if(Object.is(u,v)||Math.abs(u-v)<=1e-6*Math.max(1e-3,Math.abs(u)))return;dif++;const kk=nA+j,e=q.A.coefficients[kk];
  // the statistic at each limit, where one is finite, a little inside and outside
  const at=w=>{if(!Number.isFinite(w))return"";const S=judge(q,kk,[w-1e-3*(w-e),w,w+1e-3*(w-e)]).map(o=>o[0]);return"("+S.join(" ")+")"};
  const free=2*(bfgs(q.P,q.A.coefficients).f+q.A.logLik);
  console.log(seed,mode,link,"n"+q.n,a.rows[j],h?"hi":"lo","est",pr(e),"new",pr(u),at(u),"mine",pr(v),at(v),free<-1e-4?"FIT NOT MAX "+free:"",b.warnings.filter(w=>w.includes(a.rows[j]+" ")).map(w=>w.slice(-34)).join())}))}
console.log("fits",n,"limits",lims,"different",dif,"NaN new",nana,"mine",nanb,"ms/fit new",(ta/n).toFixed(1),"mine",(tb/n).toFixed(1),"slow (seed:new:mine)",slow.join(" "));
