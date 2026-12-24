// the order of the rows and the unit of x: the same limits. node inv.mjs <dev> <seed0> <seconds> <links> <modes> <lo> <hi>
import{make,tr}from"./gen.mjs";import{rng}from"./glmlib.mjs";const[,,dev,s0,sec,links,modes,lo,hi]=process.argv,L=await import(dev),T0=Date.now(),ls=links.split(","),ms=modes.split(",");let n=0,lims=0,dif=0,nan=0;
for(let k=0;Date.now()-T0<sec*1e3;k++){const seed=+s0+k,mode=ms[k%ms.length],link=ls[Math.floor(k/ms.length)%ls.length],q=make(seed,+lo,+hi,mode,link);if(!q||q.A.warnings.length)continue;n++;const r=rng(seed+1),o=q.d.x.map((_,i)=>[r(),i]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]),p=v=>o.map(i=>v[i]);
 const U=1e4,run=d=>L.clmConfint(L.clm(q.fm,d,q.o)),a=run(q.d),b=run({x:p(q.d.x),g:p(q.d.g),y:p(q.d.y)}),c=run({...q.d,x:q.d.x.map(v=>v*U)});
 a.values.forEach((row,j)=>row.forEach((u,h)=>{const f=a.rows[j]==="x"?U:1;for(const[w,v]of[["order",b.values[j][h]],["unit",c.values[j][h]*f]]){lims++;if(Object.is(u,v)||Math.abs(u-v)<=1e-6*Math.max(1e-3,Math.abs(u)))continue;if(u!==u||v!==v)nan++;else dif++;console.log(seed,mode,link,"n"+q.n,a.rows[j],h,w,u,v)}}))}
console.log("sets",n,"limits",lims,"different",dif,"NaN on one side",nan)
