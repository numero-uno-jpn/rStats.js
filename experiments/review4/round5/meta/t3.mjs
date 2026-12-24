import {make,eig,cor} from "./gen.mjs";import {N,O,M,rng,best,term} from "./h.mjs";
for(const s of [9,45,53,65,72]){const g=make(s);for(const[k,l]of Object.entries({N,M,O})){const f=l.rmaMv(g.y,g.V,g.o);console.log(s,k,"eig",eig(cor(g.J,f.rho)).map(v=>v.toExponential(2)).join(" "),f.warnings.join("|"));}}
for(const s of [51,75,78]){const g=make(s);const terms=[{struct:"GEN",J:g.J,Z:g.Z,outer:g.st}];if(g.mode==="two")terms.push({struct:"S",outer:g.id});
 const b=best({y:g.y,V:g.V,X:g.y.map(()=>[1])},terms,g.method,rng(s),60);
 const T=term(terms[0]);const cov=(()=>{const n=T.n;const k=g.y.length;return null})();
 // rebuild G
 const {gUN}=await import("./h.mjs");const G=gUN(g.J).G(b.x.slice(0,T.n));const tau2=G.map((r,i)=>r[i]),rho=[];for(let i=0;i<g.J;i++)for(let j=i+1;j<g.J;j++)rho.push(G[i][j]/Math.sqrt(tau2[i]*tau2[j]));
 const fx=N.rmaMv(g.y,g.V,{...g.o,tau2,rho,...(g.mode==="two"?{sigma2:b.x.at(-1)**2}:{})});const ft=N.rmaMv(g.y,g.V,g.o);
 console.log(s,g.mode,g.y.length,"mine",b.f,"lib at mine fixed",fx["fit.stats"][g.method].ll,"lib est",ft["fit.stats"][g.method].ll,JSON.stringify({tau2,rho,beta:fx.beta,se:fx.se}),JSON.stringify({t:ft.tau2,r:ft.rho,s:ft.sigma2,beta:ft.beta,se:ft.se}));
 const h={};b.all.forEach(f=>{const k=f.toFixed(3);h[k]=(h[k]??0)+1});console.log(h);}
