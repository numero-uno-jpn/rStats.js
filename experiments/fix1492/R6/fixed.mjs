// fits with the range or tau2 fixed: against mid, old, by the exact likelihood
const N=await import(process.env.NOW??'./now.mjs');import * as W from '../r26/lib/new.mjs';import * as M from '../r26/lib/mid.mjs';import * as O from '../r26/lib/old.mjs';import {llAt} from './own.mjs';import {make,parOf} from './data.mjs';for(const L of [N,W,M,O])L.setWarningHandler?.(()=>{});
const [,,a,b]=process.argv,T0=Date.now();let n=0,mx=0;const c={prev:0,mid:0,old:0},T=[0,0];
for(let s=+a;s<+b&&Date.now()-T0<50000;s++){const P=make(s);let hi=0;P.sp.terms[0].D.forEach(r=>r.forEach(d=>hi=Math.max(hi,d)));
 for(const o of [{rho:hi*2},{rho:hi*10},{rho:hi*100},{rho:hi*1e4},{tau2:.1},{tau2:1e3},{tau2:1e6}]){n++;const g=(L,i)=>{const t=performance.now();try{const f=L.rmaMv(P.y,P.v,{...P.opt,...o});if(i<2)T[i]+=performance.now()-t;return [llAt(P.sp,parOf(f)).ll,f]}catch(e){return [-Infinity,e]}};
  const f=g(N,0),out=[];const rep=f[1]['fit.stats']?.[f[1].method].ll;mx=Math.max(mx,Math.abs(rep-f[0])/(1+Math.abs(f[0])));if(!(Math.abs(rep-f[0])<1e-4*(1+Math.abs(f[0]))))out.push('rep-exact '+(rep-f[0]).toPrecision(2));
  for(const [k,L,i] of [['prev',W,1],['mid',M,2],['old',O,3]]){const h=g(L,i);if(h[0]>f[0]+1e-4*Math.max(1,Math.abs(f[0])/10)){c[k]++;out.push(`${k} ${(h[0]-f[0]).toPrecision(2)} (${h[1].tau2[0].toPrecision(3)}, ${h[1].rho[0].toPrecision(3)})`)}}
  if(out.length)console.log(P.tag,JSON.stringify(o),'ll',f[0].toFixed(3),'est',f[1].tau2?.[0].toPrecision(3)??f[1].message,f[1].rho?.[0].toPrecision(3),'|',out.join('; '))}}
console.log('n',n,'below',JSON.stringify(c),'rel rep-exact',mx.toExponential(1),T.map(z=>(z/n).toFixed(0)));
