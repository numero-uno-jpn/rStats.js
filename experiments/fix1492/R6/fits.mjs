import * as N from './now.mjs';import * as W from '../r26/lib/new.mjs';import * as M from '../r26/lib/mid.mjs';import * as O from '../r26/lib/old.mjs';import {best,llAt} from './own.mjs';import {make,parOf} from './data.mjs';
for(const L of [N,W,M,O])L.setWarningHandler?.(()=>{});
const [,,a,b]=process.argv,T0=Date.now();const T={now:0,prev:0},sh={own:0,mid:0,old:0,prev:0},cn={...sh};let n=0,w=0,mx=0;
for(let s=+a;s<+b&&Date.now()-T0<58000;s++){const P=make(s);n++;let t=performance.now();const f=N.rmaMv(P.y,P.v,P.opt);T.now+=performance.now()-t;t=performance.now();const h=W.rmaMv(P.y,P.v,P.opt);T.prev+=performance.now()-t;
 const rep=f['fit.stats'][f.method].ll,l=llAt(P.sp,parOf(f)).ll;mx=Math.max(mx,Math.abs(rep-l));const fl=f.warnings.some(q=>/flat or/.test(q));w+=fl;const out=[];
 const cmp=(k,v,z='')=>{if(v>l+1e-5){cn[k]++;sh[k]=Math.max(sh[k],v-l);out.push(k+' '+(v-l).toExponential(1)+z);}};
 const B=best(P.sp);if(B.tau2<1e18)cmp('own',B.ll,` (${B.tau2.toPrecision(3)}, ${B.range.toPrecision(3)})`);const lp=llAt(P.sp,parOf(h)).ll;cmp('prev',lp);
 for(const [k,L] of [['mid',M],['old',O]]){try{const q=L.rmaMv(P.y,P.v,P.opt);cmp(k,llAt(P.sp,parOf(q)).ll)}catch(e){}}
 if(Math.abs(rep-l)>1e-6*Math.max(1,Math.abs(l)/10))out.push('reported-exact '+(rep-l).toExponential(1));
 if(out.length)console.log(P.tag,fl?'WARN':'','est',f.tau2[0].toPrecision(3),f.rho[0].toPrecision(3),f.sigma2.map(z=>z.toPrecision(3)).join(),'|',out.join('; '));}
console.log('n',n,'warned',w,'below',JSON.stringify(cn),'most',JSON.stringify(sh),'rep-exact',mx.toExponential(1),'ms/fit',(T.now/n).toFixed(0),(T.prev/n).toFixed(0));
