import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';import {rng,bfgs,nm,chol} from './h.mjs';
const lf=[0];for(let i=1;i<3000;i++)lf[i]=lf[i-1]+Math.log(i);const lc=(n,k)=>lf[n]-lf[k]-lf[n-k];
const tab=(a,b,c,d)=>{const n1=a+b,n2=c+d,m1=a+c,lo=Math.max(0,m1-n2),hi=Math.min(n1,m1),w=[];for(let u=lo;u<=hi;u++)w.push(lc(n1,u)+lc(n2,m1-u));return{a,lo,hi,w}};
const dens=(t,th)=>{let mx=-1/0;const z=t.w.map((w,i)=>{const v=w+(t.lo+i)*th;if(v>mx)mx=v;return v});let s=0;for(const v of z)s+=Math.exp(v-mx);return z[t.a-t.lo]-mx-Math.log(s)};
const marg=(t,e,tau)=>{if(t.lo===t.hi)return 0;if(tau<1e-7)return dens(t,e);let s=0;const h=.15;for(let u=-8;u<=8.0001;u+=h)s+=Math.exp(-u*u/2+dens(t,e+tau*u));return Math.log(s*h/Math.sqrt(2*Math.PI))};
const [a0,b0]=[+process.argv[2],+process.argv[3]];const T0=Date.now();let cnt=0,errs={};const tm=[0,0,0];
for(let s=a0;s<b0&&Date.now()-T0<35000;s++){const R=rng(s*37+5),k=R.i(5,12),n=R.pick([20,50,200]),pr=R.pick([.03,.1,.3]);const ai=[],n1i=[],ci=[],n2i=[],yr=[],g=[];for(let i=0;i<k;i++){const n1=R.i(n/2,n),n2=R.i(n/2,n),x=2000+R.i(0,20),q=R.i(0,1),lo=Math.log(pr/(1-pr))+.3*R.n(),e=-.4+.03*(x-2010)+.3*q+(+process.argv[4]||.4)*R.n();const bin=(n,p)=>{let c=0;for(let j=0;j<n;j++)c+=R.u()<p;return c};ai.push(bin(n1,1/(1+Math.exp(-lo-e))));ci.push(bin(n2,1/(1+Math.exp(-lo))));n1i.push(n1);n2i.push(n2);yr.push(x);g.push(q)}
 const ex=R.i(0,3);if(ex===1){ai[0]=0;n1i[0]=0}if(ex===2){ai[0]=0;ci[0]=0}if(ex===3){ai[1]=n1i[1];ci[1]=n2i[1]}
 const mo=R.i(0,3);const X=yr.map((z,i)=>mo===0?[1]:mo===1?[1,z]:mo===2?[1,g[i]]:[1,z,g[i]]);const mods=mo===0?undefined:X.map(r=>r.slice(1));const Xc=X.map(r=>mo===1||mo===3?[1,r[1]-2010,...r.slice(2)]:r);
 const meth=R.u()<.75?'ML':'EE';const call=(L,xm)=>L.rmaGlmm({measure:'OR',ai,n1i,ci,n2i,model:'CM.EL',method:meth,...(xm?{mods:xm}:{})});
 let r=[];for(const [i,L] of [N,M,O].entries()){const t=performance.now();try{r.push(call(L,mods))}catch(e){r.push(e.message)}tm[i]+=performance.now()-t}
 let f=r[0];cnt++;const T=ai.map((v,i)=>tab(v,n1i[i]-v,ci[i],n2i[i]-ci[i]));
 const nl=w=>-T.reduce((q,t,i)=>q+marg(t,Xc[i].reduce((p,x,j)=>p+x*w[j],0),meth==='EE'?0:Math.abs(w[Xc[0].length])),0);
 const tag=`${s} k${k} n${n} p${pr} ex${ex} mo${mo} ${meth}`;
 if(typeof f==='string'){errs[f.slice(0,70)]=(errs[f.slice(0,70)]||0)+1;const other=r.slice(1).map(z=>typeof z==='string'?'ERR '+z.slice(0,50):`b ${z.beta.map(v=>v.toFixed(4))} t2 ${z.tau2.toFixed(4)} ll ${z['fit.stats'].ll}`);let w=bfgs(nl,[...Xc[0].map(()=>0),...(meth==='EE'?[]:[.5])],200);console.log(tag,'NEW ERR',f.slice(0,120),'|',other.join(' | '),'| own',w.f.toFixed(5),w.x.map(v=>v.toFixed(3))+'',JSON.stringify({ai,ci}));continue}
 const P=Xc[0].length,b=f.beta.slice();if(mo===1||mo===3)b[0]+=2010*b[1];const w0=[...b,...(meth==='EE'?[]:[Math.sqrt(f.tau2)])];const at=nl(w0);let best=at,bw=w0;for(const st of [w0,[...Xc[0].map(()=>0),.5],[...Xc[0].map(()=>.1),1.5]]){const z=bfgs(nl,(meth==='EE'?st.slice(0,P):st).map(v=>v+.01),100);if(z.f<best){best=z.f;bw=z.x}}
 const c2=mods&&(mo===1||mo===3)?call(N,mods.map(q=>[q[0]-2010,...q.slice(1)])):f;const ds=Math.max(...f.beta.slice(1).map((v,j)=>Math.abs(v-c2.beta[j+1])/f.se[j+1]),...f.se.slice(1).map((v,j)=>Math.abs(v/c2.se[j+1]-1)),Math.abs(f.tau2-c2.tau2),0);
 const dm=(z)=>typeof z==='string'?'ERR':Math.max(...f.beta.map((v,j)=>Math.abs(v-z.beta[j])/f.se[j]),...f.se.map((v,j)=>Math.abs(v/z.se[j]-1)),Math.abs(f.tau2-z.tau2));const d1=dm(r[1]),d2=dm(r[2]);
 // SE by own Hessian (beta,tau2)
 if(at-best>1e-6||ds>1e-3||!(d1<1e-2)||f.se.some(v=>!(v>0)))console.log(tag,'gap',(at-best).toExponential(1),'origin',ds.toExponential(1),'mid',typeof d1==='number'?d1.toExponential(1):d1,'old',typeof d2==='number'?d2.toExponential(1):d2,'new',f.beta.map(v=>v.toFixed(4))+'','se',f.se.map(v=>v.toFixed(4))+'','t2',f.tau2.toFixed(5),'mid se',typeof r[1]==='string'?r[1].slice(0,60):r[1].beta.map(v=>v.toFixed(4))+' '+r[1].se.map(v=>v.toFixed(4))+' t2 '+r[1].tau2.toFixed(5),'ownx',bw.map(v=>v.toFixed(4))+'')}
console.log({cnt,errs,tm})
