// truth2.mjs out s0 s1 extra formulas(;): lowest real minimum of the review's gen.mjs sets (random descents, new, mid)
import {rng,data} from "../r26/mixed/gen.mjs";import {prep} from "./struct.mjs";import {writeFileSync} from "fs";console.warn=()=>{};
const [out,s0,s1,ex,F="y ~ x + (x|g) + (x|h)"]=process.argv.slice(2);const L=await import("./base.mjs"),M=await import("../r26/lib/mid.mjs");const extra=JSON.parse(ex);const t0=Date.now();const res=[];let s;const cnt={new:0,mid:0,rs:0};const FF=F.split(";");
for(s=+s0;s<+s1&&Date.now()-t0<+(process.env.T||110000);s++){const f=FF[s%FF.length];const e={s,extra,f};let p;try{p=prep(e)}catch{continue}const {d,st,n,c,shift,REML}=p;if(d.y.length>+(process.env.MAXN||60))continue;
 const R=rng(s);data(R,extra);R.u();const w=R.u()<.25,o=R.u()<.2;const opt={REML,...(w?{weights:d.w}:{}),...(o?{offset:d.o}:{})};const fit=X=>{try{const a=X.lmer(f,d,opt);return REML?a.REMLcrit:a.deviance}catch{return Infinity}};const fn=fit(L),fm=fit(M);if(fn===Infinity)continue;
 const g=L.G.growthOfCriterion(n.structure,REML);const k=st.theta.length;const r=rng(s*31+7);let best={f:Infinity};const seen=[];
 for(let j=0;j<20*k;j++){let th;if(j%2){const v=4*16**r.u();th=[];for(const t of st.terms){const nc=t.columns.length;for(let a=0;a<nc;a++)for(let b=a;b<nc;b++)th.push(a===0?v*(b===0?1:r.n()):a===b?.2*v:0)}}else{const e=10**(r.u()*3.5-.8);th=Array.from({length:k},()=>e*r.n()*(r.u()<.25?0:1)*Math.exp(r.n()))}
  let q=L.G.descend(c,th,seen,x=>x);if(!q||q.f>best.f-1e-6)continue;for(let i=0;i<8;i++){const z=L.G.descend(c,q.theta,[],x=>x);if(!z||z.f>q.f-1e-7)break;q=z}
  const big=Math.max(...q.theta.map(Math.abs));if(g!=="rises"&&(big>1e3||!(c(q.theta.map(v=>30*v),false)?.f>q.f+1e-3)))continue;if(q.f<best.f){best=q;seen.push(q)}}
 const b=Math.min(best.f+shift,fn,fm);if(fn>b+1e-2)cnt.new++;if(fm>b+1e-2)cnt.mid++;if(best.f+shift>b+1e-2)cnt.rs++;res.push({s,extra,f,g,best:b,n:d.y.length,q:st.z.length,new:fn-b,mid:fm-b,th:best.theta?.map(v=>+v.toPrecision(3))})}
writeFileSync(out,JSON.stringify(res));console.log(out,res.length,"last",s,cnt);
