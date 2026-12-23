import * as N from '../lib/new.mjs'; import * as O from '../lib/old.mjs'; import {rng,rd} from './lib.mjs';
const r=rng(+process.argv[2]||1); const lu=(a,b)=>10**(a+(b-a)*r()); const ii=(a,b)=>Math.floor(a+(b-a+1)*r());
const pos=()=>r()<.6?lu(-2,3):lu(-18,22); const loc=()=>r()<.5?0:(r()-.5)*lu(-3,5);
const F={ // name: ()=>[positional params, opts], support kind
 norm:()=>[[],{mean:loc(),sd:pos()}],unif:()=>{const a=loc();return[[],{min:a,max:a+lu(-3,4)}]},exp:()=>[[],{rate:pos()}],
 gamma:()=>[[pos()],{rate:pos()}],beta:()=>[[pos(),pos()],{}],chisq:()=>[[pos()],r()<.3?{ncp:lu(-2,3)}:{}],t:()=>[[pos()],r()<.3?{ncp:loc()%30}:{}],
 f:()=>[[pos(),pos()],r()<.2?{ncp:lu(-2,3)}:{}],cauchy:()=>[[],{location:loc(),scale:pos()}],logis:()=>[[],{location:loc(),scale:pos()}],
 lnorm:()=>[[],{meanlog:(r()-.5)*20,sdlog:lu(-3,1)}],weibull:()=>[[lu(-3,4)],{scale:pos()}],
 laplace:()=>[[],{mu:loc(),sigma:pos()}],pareto:()=>[[lu(-2,3)],{}].length&&[[],{a:lu(-2,3),b:lu(-3,3)}],triang:()=>{const a=loc(),b=a+lu(-2,3);return[[],{a,b,c:a+(b-a)*r()}]},
 kumar:()=>[[lu(-3,3),lu(-3,3)],{}],invgamma:()=>[[lu(-2,3)],{beta:pos()}],arcsine:()=>{const a=loc();return[[],{a,b:a+lu(-2,3)}]},
 pois:()=>[[pos()],{}],binom:()=>[[ii(1,1000),r()],{}],geom:()=>[[r()<.5?r():lu(-12,0)],{}],nbinom:()=>[[pos()],r()<.5?{prob:r()}:{mu:pos()}],
 hyper:()=>[[ii(0,200),ii(0,200),ii(0,100)],{}],signrank:()=>[[ii(1,60)],{}],wilcox:()=>[[ii(1,20),ii(1,20)],{}],tukey:()=>[[ii(2,12),r()<.2?Infinity:lu(0.31,3)],{}]};
const disc=new Set(['pois','binom','geom','nbinom','hyper','signrank','wilcox']);
const only=process.argv[4]?.split(','); const T=+process.argv[3]||300; const cnt={};
const say=(k,...a)=>{cnt[k]=(cnt[k]||0)+1; if(cnt[k]<=5)console.log(k,...a.map(x=>typeof x==='string'?x:JSON.stringify(x,(k,v)=>v===Infinity?'Inf':v===-Infinity?'-Inf':Number.isNaN(v)?'NaN':v)))};
for(const [n,g] of Object.entries(F)){ if(only&&!only.includes(n))continue; const t0=Date.now();
 for(let i=0;i<T*(n==='tukey'?.1:1);i++){ if(Date.now()-t0>4500)break; const [P,o]=g(); const lt=r()<.5, lp=r()<.4; const pt=r()<.6?r():lu(-300,0); const p=lp?Math.log(pt):pt; const oo={...o,lowerTail:lt,logP:lp};
  const call=(M,f,x,oo)=>{try{return M[f](x,...P,oo)}catch(e){return 'E:'+e.message}};
  const q=call(N,'q'+n,p,oo),q0=call(O,'q'+n,p,oo);
  if(typeof q==='string'||rd(q,q0)>1e-14) say('q'+n+' new/old',p,P,oo,q,q0);
  if(typeof q==='string')continue;
  if(isFinite(q)){
   for(const x of [q,q*(1+(r()-.5)*.1)]){ if(disc.has(n)&&x!==q)continue;
    const a=call(N,'p'+n,x,oo),b=call(O,'p'+n,x,oo); if(typeof a==='string'||rd(a,b)>1e-13) say('p'+n+' new/old',x,P,oo,a,b);
    if(n!=='tukey'){const od={...o,log:lp};const c=call(N,'d'+n,x,od),d=call(O,'d'+n,x,od); if(typeof c==='string'||rd(c,d)>1e-13) say('d'+n+' new/old',x,P,od,c,d);}
    const u=call(N,'p'+n,x,{...o,lowerTail:lt}),v=call(N,'p'+n,x,{...o,lowerTail:!lt}); if(Math.abs(u+v-1)>1e-12) say('p'+n+' tails',x,P,o,u,v);
    const l=call(N,'p'+n,x,{...o,lowerTail:lt,logP:true}); if(u>1e-300&&u<.9&&rd(l,Math.log(u))>1e-12) say('p'+n+' log',x,P,o,lt,l,Math.log(u));
   }
   if(!disc.has(n)&&q!==0){ // p between p(q(1-e)),p(q(1+e))
    const e=n==='tukey'?1e-9:1e-13*Math.max(1, Math.abs((o.mean??o.location??o.mu??o.min??o.a??0)/q)); const a=call(N,'p'+n,q*(1-e),oo),b=call(N,'p'+n,q*(1+e),oo); const lo=Math.min(a,b),hi=Math.max(a,b); const m=lp?1e-12*Math.max(1,Math.abs(p)):p*1e-12;
    if(!(p>=lo-m&&p<=hi+m)) say('p(q(p)) '+n,p,P,oo,q,lo,hi,'old q',q0);
   } else if(disc.has(n)&&q>0){ const a=call(N,'p'+n,q,oo),b=call(N,'p'+n,q-1,oo); const m=lp?1e-10*Math.max(1,Math.abs(p)):p*1e-10; if(lt?!(a>=p-m&&b<=p+m):!(a<=p+m&&b>=p-m)) say('pq '+n,p,P,oo,q,a,b);
   }}
 }}
console.log(cnt);
