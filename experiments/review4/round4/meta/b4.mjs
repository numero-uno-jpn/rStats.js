import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';import {gen} from './a3.mjs';import {rng,LL} from './h.mjs';import {cov,thOf} from './g.mjs';
let n=0,sing=0,bad=[0,0,0],bad4=[0,0,0];
for(let s=0;s<80;s++){const R=rng(s+77),J=3,m=10;const y=[],v=[],a=[],o=[];for(let q=0;q<m;q++){const u=R.n()*.4,w=R.n()*.25;for(let j=0;j<J;j++){const vv=.02+.06*R.u();y.push(+(.3+.1*j+u+w*(j-1)+Math.sqrt(vv)*R.n()).toFixed(3));v.push(+vv.toFixed(4));a.push('abc'[j]);o.push('s'+q)}}
 const base={mods:'~ a',random:'~ a | o',struct:'UN',data:{a,o}};const f=N.rmaMv(y,v,base);n++;const r=f.rho,det=1-r[0]**2-r[1]**2-r[2]**2+2*r[0]*r[1]*r[2];if(det<1e-9)sing++;
 [N,M,O].forEach((L,i)=>{for(const [b,rr] of [[bad,r],[bad4,r.map(z=>+z.toFixed(4))]])try{const h=L.rmaMv(y,v,{...base,rho:rr});if(Math.abs(h['fit.stats'].REML.ll-f['fit.stats'].REML.ll)>1e-3)b[i]+=.001}catch(e){b[i]++}});
 if(s<14&&det<1e-9){console.log(s,'det',det,r);[N,M,O].forEach(L=>{try{console.log('   ',L.rmaMv(y,v,{...base,rho:r})['fit.stats'].REML.ll,f['fit.stats'].REML.ll)}catch(e){console.log('   ',e.message)}})}}
console.log({n,sing,bad,bad4});
// profile at the estimate, where two are fixed by the user and the third ends at its limit
const G=gen(150),f=N.rmaMv(G.D.y,G.V,G.opt);for(const L of [N,M,O]){const f=L.rmaMv(G.D.y,G.V,G.opt);console.log(JSON.stringify(f.rho),f['fit.stats'].REML.ll,f['fit.stats'].ML.ll,L.profileRmaMv(f,{rho:2,steps:[f.rho[1]-.01,f.rho[1]-1e-6,f.rho[1]]}).ll,JSON.stringify(L.confintRmaMv(f,{rho:2}).random))}
