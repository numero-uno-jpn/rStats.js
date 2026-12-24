import {N,M,O,rng,q} from "./h.mjs";
for(const s of [2,3]){const S="SPEXP,SPGAU,SPLIN,SPSPH".split(",");const u=rng(s*19+5),k0=S[s%4],m=6+Math.floor(u()*6),J=3,sig=u()<.6;
 const y=[],V=[],x=[],st=[];for(let i=0;i<m;i++){const b=u.n()*.5;for(let l=0;l<J;l++){if(u()<.2)continue;const v=.02+.1*u();st.push(i);x.push(+(u()*10).toFixed(1));y.push(+(b*sig+.6*Math.sin(x.at(-1))+Math.sqrt(v)*u.n()).toFixed(3));V.push(+v.toFixed(3));}}
 const method=u()<.5?"ML":"REML";console.log(JSON.stringify({y,V,x,st,k0,method}));
 const o={random:["~ x | reg","~ 1 | st"],struct:k0,data:{x,reg:st.map(i=>"r"+i%2),st:st.map(i=>"s"+i)},method};const L=f=>f["fit.stats"][method].ll;
 for(const[n,l]of Object.entries({N,M,O})){const f=l.rmaMv(y,V,o);console.log(n,"ll",L(f),"cut",L(f)-1.920729410347062,f.tau2,f.rho,f.sigma2,JSON.stringify(l.confintRmaMv(f,{tau2:1}).random));
  if(n==="N"){const xs=s===2?[.4,.65,1,1.5,2,2.7,2.72]:[.1,.157,.17,.1868,.188];for(const t of xs){const g=l.rmaMv(y,V,{...o,tau2:t});console.log("  tau2",t,"plain fit ll",L(g).toFixed(4),g.rho,g.sigma2,"profile",l.profileRmaMv(f,{tau2:1,xlim:[t,t+1e-7],steps:2}).ll[0].toFixed(4),"all fixed",L(l.rmaMv(y,V,{...o,tau2:t,rho:g.rho[0],sigma2:g.sigma2[0]})).toFixed(4));}}}}
