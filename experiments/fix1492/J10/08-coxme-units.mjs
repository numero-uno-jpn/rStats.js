// old.mjs, new.mjs: bundles of src before and after; u.mjs: rng, norm (scratch files, not kept)
import * as O from './old.mjs'; import * as N from './new.mjs'; import {rng,norm} from './u.mjs';
export function mk(seed,n,G,sl){const r=rng(seed);const b0=[],b1=[];for(let i=0;i<G;i++){b0.push(.5*norm(r));b1.push(sl*norm(r))}
const d={time:[],status:[],x:[],z:[],g:[]};
for(let i=0;i<n;i++){const k=i%G,x=norm(r),z=norm(r);const e=.5*x-.4*z+b0[k]+b1[k]*x;const t=-Math.log(1-r())/Math.exp(e),c=2*r()+.5;d.time.push(Math.ceil(50*Math.min(t,c)));d.status.push(t<=c?1:0);d.x.push(x);d.z.push(z);d.g.push('g'+String(k).padStart(2,'0'))}return d}
const run=(R,F,d,o)=>{const t=performance.now();let v;try{const f=R.coxme(F,d,o);v={ll:f.loglik[1],c:f.converged,f}}catch(e){v={ll:NaN,c:e.message}}v.t=performance.now()-t;return v};
for(const [n,G,sl] of [[120,10,.25],[300,60,.4]])
for(const bars of ['(1|g)','(x|g)','(1+x|g)','(1|g)+(x|g)','(x+z|1)']) for(const [name,tr] of [['1',x=>x],['1e4',x=>1e4*x],['1e-3',x=>1e-3*x],['2010+5x',x=>2010+Math.round(5*x)]]){
 if(name!=='1'&&bars==='(1|g)')continue;
 const F='Surv(time,status)~'+(bars==='(x+z|1)'?'':'x+z+')+bars;let same=0,ow=0,nw=0,onc=0,nnc=0,to=0,tn=0,err=0,S=G>20?6:20;const wn=[];
 for(let s=1;s<=S;s++){const d0=mk(s,n,G,sl),d={...d0,x:d0.x.map(tr)};if(bars==='(x+z|1)')d.z=d0.z.map(tr);
  const base=name==='2010+5x'?run(N,F,{...d,x:d.x.map(v=>v-2010),z:bars==='(x+z|1)'?d.z.map(v=>v-2010):d.z}):name==='1'?null:run(O,F,d0);
  const a=run(O,F,d),b=run(N,F,d);to+=a.t;tn+=b.t;
  const J=f=>JSON.stringify({...f,formulaParts:0});if(a.f&&b.f&&J(a.f)===J(b.f))same++;
  const best=Math.max(base?.ll??-Infinity,a.ll||-Infinity,b.ll||-Infinity);
  if(!(a.ll>best-1e-5))ow++;if(!(b.ll>best-1e-5)){nw++;wn.push([s,b.ll,best,b.c])}if(a.c!==true)onc++;if(b.c!==true)nnc++}
 console.log(n,G,bars,name,{same,of:S,oldWorse:ow,newWorse:nw,oldNC:onc,newNC:nnc,ms:[to/S|0,tn/S|0]},JSON.stringify(wn.slice(0,3)))}
