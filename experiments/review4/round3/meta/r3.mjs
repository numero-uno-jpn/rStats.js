// polynomial columns: kept / dropped, newmods, mv
import*as R from"./ref.mjs";const L={};for(const n of["new","mid","old"]){L[n]=await import(`../lib/${n}.mjs`);L[n].setWarningHandler?.(()=>{})}
const r=R.rng(5);const P=f=>{try{return f()}catch(e){return"ERR "+e.message.slice(0,150)}};
const nm=f=>f.beta.rows?f.beta.rows.length:f.beta.length;
for(const[l,x]of[["yr5",[2001,2002,2003,2004,2005]],["yr8",[2001,2002,2003,2004,2005,2006,2007,2008]],["yr20",Array.from({length:20},(_,i)=>2000+i)],["yr30",Array.from({length:30},(_,i)=>1990+i)],["day",Array.from({length:40},(_,i)=>45000+i)],["yr1gap",[2001,2001,2003,2003,2010,2015,2020]]])for(const deg of[1,2,3,4])for(const meth of["REML","EE"]){if(x.length<deg+2)continue;
 const c=x.reduce((a,b)=>a+b)/x.length|0,y=x.map(()=>R.norm(r)*.4),v=x.map(()=>.05+.1*r());const pw=(z)=>Array.from({length:deg},(_,j)=>z**(j+1));const x0=x[1]+.0;
 const ref=P(()=>{const f=L.new.rma(y,v,{method:meth,mods:x.map(z=>pw(z-c)),control:{threshold:1e-12,maxiter:9999}});return[f.tau2,f.QM,f.QE,L.new.predictRma(f,{newmods:[pw(x0-c)]}).pred]});
 for(const n in L){const g=P(()=>{const f=L[n].rma(y,v,{method:meth,mods:x.map(pw),control:{threshold:1e-12,maxiter:9999}});return[nm(f),f.tau2,f.QM,f.QE,L[n].predictRma(f,{newmods:[pw(x0)]}).pred]});
  const h=P(()=>{const f=L[n].rmaMv(y,v,{method:meth==="EE"?"ML":"REML",...(meth==="EE"?{}:{random:"~ 1 | id"}),data:{id:x.map((_,i)=>"s"+i)},mods:x.map(pw)});return[nm(f),f.sigma2?.[0],f.QM,f.QE,L[n].predictRmaMv(f,{newmods:[pw(x0)]}).pred].flat()});
  const bad=z=>typeof z==="string"||z[0]!==deg+1||z.slice(1).some((q,i)=>Math.abs(q-ref[i])>1e-4*Math.max(1e-2,Math.abs(ref[i])));
  if(bad(g))console.log(l,deg,meth,n,"rma",g,"ref",ref);if(bad(h))console.log(l,deg,meth,n,"rmaMv",h,"ref",ref)}}
// really redundant columns must go
const x=[2001,2002,2003,2004,2005,2009,2012,2013],y=x.map(()=>R.norm(r)),v=x.map(()=>.1);
for(const[l,M]of[["x,2x",x.map(z=>[z,2*z])],["x,x/3",x.map(z=>[z,z/3])],["x,x2,x2+x*.1",x.map(z=>[z,z*z,z*z+.1*z])],["x,.1x+.3",x.map(z=>[z,.1*z+.3])],["x,x2,(x-2005)^2",x.map(z=>[z,z*z,(z-2005)**2])],["x,x2,x3,(x-2005)^3",x.map(z=>[z,z*z,z**3,(z-2005)**3])],["x,x3/7,x2,(x/3)^3",x.map(z=>[z,z**3/7,z*z,(z/3)**3])],["x,x2,x3,(x-2005.3)^3/7",x.map(z=>[z,z*z,z**3,(z-2005.3)**3/7])],["const,x",x.map(z=>[5,z])],["1,x,2x",x.map(z=>[1,z,2*z])],["log",x.map(z=>[Math.log(z),Math.log(z*z),z])],["x6..",x.map(z=>[z,z**2,z**3,z**4,z**5])]])
 for(const n in L)console.log(l,n,P(()=>{const f=L[n].rma(y,v,{mods:M});return[nm(f),f.tau2,f.QM,f.QE,L[n].predictRma(f,{newmods:[M[2]]}).pred].join()}),"mv",P(()=>{const f=L[n].rmaMv(y,v,{mods:M,random:"~ 1 | id",data:{id:x.map((_,i)=>"s"+i)}});return[nm(f),f.sigma2[0],f.QM,f.QE].join()}));
