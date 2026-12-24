import * as N from '../lib/new.mjs';import {rng,LL} from './h.mjs';import {gen} from './a3.mjs';import {maxOwn,thOf,cov,psd,Rm} from './g.mjs';
const [a,b,mode]=[+process.argv[2],+process.argv[3],process.argv[4]];const T0=Date.now();let c=0,pts=0,ms=0;const G5=['sigma2','tau2','rho','gamma2','phi'];
for(let s=a;s<b&&Date.now()-T0<50000;s++){const G=gen(s);const {D,opt,V,fix,R}=G;if(D.k<9||D.k>32||!G.struct.some(z=>z==='UN'||z==='GEN'))continue;let f;try{f=N.rmaMv(D.y,V,opt)}catch(e){console.log(s,'ERR',e.message);continue}
 const fr=G5.flatMap(g=>f[g].map((v,i)=>[g,i]).filter(([g,i])=>!f.fixed[g][i]));if(!fr.length)continue;c++;const M=opt.method;
 // singular refit: everything fixed at the estimates; and start by control
 if(mode==='refit'){const o={...opt};for(const g of G5)if(f[g].length)o[g]=f[g];try{const h=N.rmaMv(D.y,V,o);if(Math.abs(h['fit.stats'][M].ll-f['fit.stats'][M].ll)>1e-7)console.log(s,'refit ll',h['fit.stats'][M].ll,f['fit.stats'][M].ll)}catch(e){console.log(s,G.struct,'REFIT ERR',e.message,JSON.stringify([f.rho,f.phi]))}
  // fix only the correlations
  const o2={...opt};for(const g of ['rho','phi'])if(f[g].length)o2[g]=f[g];try{const h=N.rmaMv(D.y,V,o2);if(Math.abs(h['fit.stats'][M].ll-f['fit.stats'][M].ll)>1e-5)console.log(s,'refit2 ll',h['fit.stats'][M].ll,f['fit.stats'][M].ll)}catch(e){console.log(s,G.struct,'REFIT2 ERR',e.message,JSON.stringify([f.rho,f.phi]))}
  // starts
  const ctl={};const RR=()=>R.u()*1.98-.99;if(f.tau2.length)ctl.tau2Init=f.tau2.map(()=>R.u());if(f.rho.length)ctl.rhoInit=f.rho.map(RR);if(f.phi.length)ctl.phiInit=f.phi.map(RR);try{const h=N.rmaMv(D.y,V,{...opt,control:ctl});const d=h['fit.stats'][M].ll-f['fit.stats'][M].ll;if(Math.abs(d)>1e-5)console.log(s,G.struct,'k',D.k,'start gives',d.toExponential(2),JSON.stringify([f.rho,h.rho].map(z=>z.map(v=>+v.toFixed(3)))))}catch(e){console.log(s,'START ERR',e.message,JSON.stringify(ctl))}
  continue}
 for(let q=0;q<2;q++){const [g,i]=R.pick(fr);const co=g==='rho'||g==='phi';const xs=co?[f[g][i]+.2*R.n(),R.u()*1.8-.9].map(v=>Math.max(-.99,Math.min(.99,v))):[f[g][i]*2+.02,f[g][i]*.3,0];
  const t=performance.now();const p=N.profileRmaMv(f,{[g]:i+1,steps:xs});ms+=performance.now()-t;
  xs.forEach((x,j)=>{const fx={sigma2:fix.sigma2.slice(),terms:fix.terms.map(z=>({t:z.t.slice(),r:z.r.slice()}))};if(g==='sigma2')fx.sigma2[i]=x;else{const ti=g==='tau2'||g==='rho'?0:1;fx.terms[ti][co?'r':'t'][i]=x}
   const st=D.terms[g==='gamma2'||g==='phi'?1:0]?.struct;const o=maxOwn(D,fx,R,{starts:5,polish:D.k<30});pts++;const ll=p.ll[j];
   if(!(ll>=o.ll-1e-5)&&!(Number.isNaN(ll)&&o.ll===-Infinity)||(o.ll===-Infinity&&!Number.isNaN(ll))||ll>p.llMax+1e-6)console.log(s,G.struct,'k'+D.k,M,g+(i+1),'x',x.toFixed(4),'profile',ll,'own',o.ll,'llMax',p.llMax,'fix',JSON.stringify(fx.terms.map(z=>[z.t,z.r])),'ownbest',o.th?JSON.stringify(o.th.terms.map(z=>[z.t,z.r].map(w=>w.map(v=>+v.toFixed(3))))):'')})}}
console.log({c,pts,ms})
