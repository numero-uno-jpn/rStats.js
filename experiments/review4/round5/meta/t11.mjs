import {N,M,O,rng,best,q} from "./h.mjs";
for(const s of [5,7]){const S="CS,HCS,HAR,AR,DIAG,SPEXP,SPGAU,SPLIN,UN,UNfew".split(",");const u=rng(s*17+5),k0=S[s%S.length],J=2+Math.floor(u()*3),m=5+Math.floor(u()*8),sig=u()<.4;
 const y=[],V=[],lv=[],st=[],x=[];const r0=u.n()*.6;for(let i=0;i<m;i++){const b=u.n();for(let l=0;l<J;l++){if(u()<.2)continue;const v=.02+.1*u();lv.push(l);st.push(i);x.push(+(u()*10).toFixed(1));y.push(+(.6*Math.sin(x.at(-1))+.3*u.n()*(l===1?1:.2)+Math.sqrt(v)*u.n()).toFixed(3));V.push(+v.toFixed(3));}}
 const locs=[...new Set(x)],D=locs.map(a=>locs.map(b=>Math.abs(a-b))),reg=st.map(i=>i%2);const data={x,reg:reg.map(i=>"r"+i),g2:st.map(i=>"g"+i%3)};const method=u()<.5?"ML":"REML";
 const o={random:["~ x | reg","~ 1 | g2"],struct:k0,data,method};console.log(JSON.stringify({y,V,x,reg,g2:data.g2,k0,method}));
 for(const v of s===5?[0.001731,.026]:[.5655,null]){const b=best({y,V,X:y.map(()=>[1])},[{struct:k0,J:locs.length,D,inner:x.map(z=>locs.indexOf(z)),outer:reg,fix:v===null?undefined:{tau:0,v}},{struct:"S",outer:st.map(i=>i%3)}],method,rng(3),25);
  const w=b.x;const z=v===null?1:0;const fx={tau2:v??w[0]**2,rho:Math.exp(w[z]),sigma2:w[z+1]**2};
  console.log("own",b.f,fx,"lib there",N.rmaMv(y,V,{...o,...fx})["fit.stats"][method].ll);
  for(const[n,l]of Object.entries({N,M,O})){const f=l.rmaMv(y,V,{...o,...(v===null?{}:{tau2:v})});console.log(n,"rmaMv",f["fit.stats"][method].ll,f.tau2,f.rho,f.sigma2);if(v!==null){const f0=l.rmaMv(y,V,o);console.log("   est",f0.tau2,f0.rho,f0.sigma2,f0["fit.stats"][method].ll,"profile",l.profileRmaMv(f0,{tau2:1,xlim:[v,v+1e-6],steps:2}).ll[0]);}}}}
