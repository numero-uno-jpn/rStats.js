// limits and profile points against own profiles
import * as N from './now.mjs';import {llAt,nm} from './own.mjs';import {make,parOf} from './data.mjs';N.setWarningHandler?.(()=>{});
const [,,a,b]=process.argv,T0=Date.now(),C=3.841458820694124/2;let n=0,L=0,inf=0,bad=0,pt=0,badP=0,tm=0;
for(let s=+a;s<+b&&Date.now()-T0<55000;s++){const P=make(s);const f=N.rmaMv(P.y,P.v,P.opt),l0=f['fit.stats'][f.method].ll,p0=parOf(f);const e=/GAU|RAT/.test(P.st)?2:1;let hi=0;P.sp.terms[0].D.forEach((r,i)=>r.forEach((d,j)=>{if(P.sp.terms[0].outer[i]===P.sp.terms[0].outer[j])hi=Math.max(hi,d)}));if(hi===0)continue;n++;
 const ns=f.sigma2.length,s2=Math.log(.1);
 // own profile: which 0 tau2, 1 range; the other by a grid and a simplex, with sigma2
 const prof=(w,x)=>{const g=z=>{const o=w?Math.exp(z[0])*Math.max(1,(x/hi)**e):hi*Math.exp(z[0]);const l=llAt(P.sp,{sigma2:z.slice(1).map(Math.exp),t:[w?[o,x]:[x,o]]}).ll;return Number.isFinite(l)?l:-1e99};
  let c=[];const lo=w?-16:-6,up=w?9:Math.max(8,Math.log(Math.max(1,x)*1e4)/e+3);for(let i=0;i<=60;i++)for(const q of ns?[-14,-3,-.5]:[0]){const z=[lo+(up-lo)*i/60,...(ns?[q]:[])];c.push([z,g(z)])}c.sort((a,b)=>b[1]-a[1]);return Math.max(...c.slice(0,6).filter((_,i)=>i%2===0).map(z=>nm(g,z[0],.3,200,1e-9)[1]));};
 let t=performance.now();const r=N.confintRmaMv(f).random.filter(z=>/tau|rho/.test(z.component));tm+=performance.now()-t;
 const out=[];r.forEach((z,w)=>{for(const k of ['ci.lb','ci.ub']){L++;const x=z[k];if(x===Infinity){inf++;const v=Math.max(prof(w,(w?hi:1)*1e6))-l0+C;if(v<-1e-4){bad++;out.push(z.component+' '+k+' Inf, own '+v.toFixed(5))}}else if(x===0){const v=prof(w,0)-l0+C;if(v<-1e-4){bad++;out.push(z.component+' lb 0, own '+v.toFixed(5))}}else{const v=prof(w,x)-l0+C;if(Math.abs(v)>1e-3){bad++;out.push(z.component+' '+k+' '+x.toPrecision(5)+' own '+v.toFixed(5))}}}
  if(z.estimate>0){const top=Math.min(z.estimate*30,1e9),p=N.profileRmaMv(f,{[w?'rho':'tau2']:1,steps:[z.estimate*.2,z.estimate*.6,z.estimate*3,top]});p.x.forEach((x,i)=>{pt++;const v=prof(w,x);if(!(p.ll[i]>v-1e-4)){badP++;out.push('profile '+z.component+' '+x.toPrecision(4)+' short '+(v-p.ll[i]).toFixed(5))}if(p.ll[i]>l0+1e-6)out.push('ABOVE')})}});
 if(out.length)console.log(P.tag,'est',p0.t[0].map(z=>z.toPrecision(4)).join(),'|',out.join('; '))}
console.log('n',n,'limits',L,'inf',inf,'bad',bad,'points',pt,'bad',badP,'confint ms',(tm/n).toFixed(0));
