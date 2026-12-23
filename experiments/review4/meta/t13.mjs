import {N,O,rng,tr,inv,rel} from './h.mjs';
const R=rng(+process.argv[2]||5);let c={};const note=(k,s)=>{c[k]=(c[k]||0)+1;if(c[k]<=3)console.log(k,s)};
const lf=[0];for(let i=1;i<200000;i++)lf.push(lf[i-1]+Math.log(i));const lch=(n,k)=>lf[n]-lf[k]-lf[n-k];
function mk(a,b,cc,d){const n1=a+b,n2=cc+d,m=a+cc,lo=Math.max(0,m-n2),hi=Math.min(n1,m);const g=[];for(let x=lo;x<=hi;x++)g.push(lch(n1,x)+lch(n2,m-x));return{a,lo,g}}
const ld=(t,u)=>{let mx=-Infinity;const e=t.g.map((g,i)=>{const z=g+(t.lo+i)*u;if(z>mx)mx=z;return z});let s=0;for(const z of e)s+=Math.exp(z-mx);return t.g[t.a-t.lo]+t.a*u-mx-Math.log(s)};
const li=(t,mu,tau)=>{if(!(tau>1e-9))return ld(t,mu);const M=160,L=8;let mx=-Infinity;const e=[];for(let i=0;i<=M;i++){const z=-L+2*L*i/M;const l=ld(t,mu+tau*z)-z*z/2;e.push(l);if(l>mx)mx=l}let s=0;for(const z of e)s+=Math.exp(z-mx);return mx+Math.log(s*2*L/M/Math.sqrt(2*Math.PI))};
const nll=(T,X,p)=>-T.reduce((s,t,i)=>s+li(t,X[i].reduce((q,x,j)=>q+x*p[j],0),Math.abs(p[X[0].length])),0);
const t0=Date.now();let n=0,tn=0;
while(Date.now()-t0<50000){n++;const k=R.i(4,10);const sparse=R.u()<.5;const big=R.u()<.2;const ai=[],bi=[],ci=[],di=[],x=[];const mu=big?3:R.n()*.7;const tt=[0,.5,1.5][R.i(0,2)];for(let i=0;i<k;i++){const n1=R.i(10,big?300:80),n2=R.i(10,big?300:80);const p2=sparse?.03:.2;const xx=R.n();const th=mu+tt*R.n()+.4*xx;const p1=p2*Math.exp(th)/(1-p2+p2*Math.exp(th));let a=0,cc=0;for(let j=0;j<n1;j++)a+=R.u()<p1;for(let j=0;j<n2;j++)cc+=R.u()<p2;ai.push(a);bi.push(n1-a);ci.push(cc);di.push(n2-cc);x.push(xx)}
 const mods=R.u()<.5;const [o,u]=[[0,1],[2000,1],[0,1e-5],[50,1e4]][R.i(0,3)];const s=performance.now();const f=tr(()=>N.rmaGlmm({measure:'OR',model:'CM.EL',ai,bi,ci,di,...(mods?{mods:x.map(z=>(z+o)*u)}:{})}));tn+=performance.now()-s;
 if(typeof f==='string'){note(f.slice(0,90),JSON.stringify({ai,bi,ci,di}));continue}
 const kept=ai.map((_,i)=>i).filter(i=>ai[i]+ci[i]>0&&bi[i]+di[i]>0);const T=kept.map(i=>mk(ai[i],bi[i],ci[i],di[i])),X=kept.map(i=>mods?[1,x[i]]:[1]);
 const b=f.beta;const pb=mods?[b[0]+b[1]*o*u,b[1]*u,Math.sqrt(f.tau2)]:[b[0],Math.sqrt(f.tau2)];const Lg=nll(T,X,pb);
 let best=Infinity,bp;for(const st of [[.1],[1],[3],[pb.at(-1)+.05]]){const p0=[...(st[0]>2?pb.slice(0,-1).map(()=>0):pb.slice(0,-1)),st[0]];const r=N.optim(p0,p=>nll(T,X,p),{method:'Nelder-Mead',control:{reltol:1e-11,maxit:1500}});if(r.value<best){best=r.value;bp=r.par}}
 if(best<Lg-1e-4)note(`CM.EL short mods=${mods} o=${o} u=${u}`,JSON.stringify({d:Lg-best,pb,bp,ai,bi,ci,di,x:mods?x:0}));
 if(![f['QE.Wld'],f['QE.LRT'],f.se[0]].every(Number.isFinite))note('nonfinite',JSON.stringify([f['QE.Wld'],f['QE.LRT'],f.se,f.tau2,ai,bi,ci,di]));
}
console.log(n,c,tn/n);
