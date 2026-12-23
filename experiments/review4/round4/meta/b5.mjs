import * as N from '../lib/new.mjs';import * as O from '../lib/old.mjs';import {rng,LL} from './h.mjs';import {gen} from './a3.mjs';import {maxOwn} from './g.mjs';
const [a,b]=[+process.argv[2],+process.argv[3]];const T0=Date.now();let c=0,rows=0,tc=0;const G5=['sigma2','tau2','rho','gamma2','phi'];
for(let s=a;s<b&&Date.now()-T0<45000;s++){const G=gen(s);const {D,opt,V,fix,R}=G;if(D.k<9||D.k>18||!G.struct.some(z=>z==='UN'||z==='GEN'))continue;let f;try{f=N.rmaMv(D.y,V,opt)}catch(e){continue}
 const fr=G5.flatMap(g=>f[g].map((v,i)=>[g,i]).filter(([g,i])=>!f.fixed[g][i]));if(!fr.length)continue;c++;const M=opt.method;const [g,i]=R.pick(fr),co=g==='rho'||g==='phi';let r,t=performance.now();try{r=N.confintRmaMv(f,{[g]:i+1}).random[0]}catch(e){console.log(s,'CONFINT ERR',e.message);continue}t=performance.now()-t;tc+=t;rows++;const cut=f['fit.stats'][M].ll-1.920729410347062;
 const at=x=>{const fx={sigma2:fix.sigma2.slice(),terms:fix.terms.map(z=>({t:z.t.slice(),r:z.r.slice()}))};if(g==='sigma2')fx.sigma2[i]=x;else fx.terms[g==='tau2'||g==='rho'?0:1][co?'r':'t'][i]=x;return maxOwn(D,fx,R,{starts:4,polish:false}).ll-cut};
 const st=D.terms[g==='gamma2'||g==='phi'?1:0]?.struct;const lo=co?(st==='CS'||st==='HCS'?-1/(D.terms[g==='rho'?0:1].lev.length-1):-1):0;
 const L=r['ci.lb'],U=r['ci.ub'];const msg=[];
 if(L<=lo+1e-9){const q=at(lo+(co?1e-6:0));if(q<-1e9)msg.push('lower at bound but own '+q)}else{const q=at(L);if(q>1e-3){const w=at(L-1e-4*Math.max(.01,co?1:L));if(!(w===-Infinity&&q>0))msg.push('lower '+q+' just below '+w)}}
 if(co&&U>=1-1e-9){const q=at(1-1e-6);if(q<-1e9)msg.push('upper at bound but own '+q)}else if(U===Infinity){const q=at(1e4);if(q<-1e9)msg.push('upper Inf own '+q)}else{const q=at(U);if(q>1e-3){const w=at(U+1e-4*Math.max(.01,co?1:U));if(!(w===-Infinity&&(q>0||q===-Infinity)))msg.push('upper '+q+' just above '+w)}}
 if(msg.length)console.log(s,G.struct,'k'+D.k,M,opt.mods??'',g+(i+1),r.estimate,L,U,msg.join('; '),'ms',t|0,'fix',JSON.stringify(fix.terms.map(z=>[z.t,z.r])))}
console.log({c,rows,tc})
