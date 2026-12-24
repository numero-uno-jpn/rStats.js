import {parentPort as P} from "worker_threads";import {N,M,O,rng,run} from "./h.mjs";
const MO=[["y ~ a*exp(-b*x)+c",p=>x=>p[0]*Math.exp(-p[1]*x)+p[2],["a","b","c"],[5,.6,1]],["y ~ a*x/(b+x)",p=>x=>p[0]*x/(p[1]+x),["a","b"],[8,2]],["y ~ a/(1+exp((b-x)/c))",p=>x=>p[0]/(1+Math.exp((p[1]-x)/p[2])),["a","b","c"],[6,3,.8]],["y ~ a*exp(-b*x)+c*exp(-d*x)",p=>x=>p[0]*Math.exp(-p[1]*x)+p[2]*Math.exp(-p[3]*x),["a","b","c","d"],[4,2,3,.3]],["y ~ a + b*x^c",p=>x=>p[0]+p[1]*x**p[2],["a","b","c"],[1,2,.7]],["y ~ a*sin(b*x+c)",p=>x=>p[0]*Math.sin(p[1]*x+p[2]),["a","b","c"],[2,1.2,.5]]];
P?.on("message",s=>{const c={};const C=k=>c[k]=(c[k]??0)+1;const log=t=>P.postMessage({log:t.slice(0,600)});const r=rng(s+100),n=r.int(10,40);const [f,mk,nm,tr]=r.pick(MO);const x=Array.from({length:n},()=>.2+r.u()*7);const sd=r.pick([.05,.3,1]);const y=x.map(v=>mk(tr)(v)+sd*r.z());const wt=r.u()<.25?x.map(()=>r.pick([1,2,.5])):null;
const lo={},up={},st={};const L=[],U=[];nm.forEach((k,i)=>{const t=tr[i];let a=-Infinity,b=Infinity;const q=r.u();if(q<.35)a=t*(.3+r.u());else if(q<.7)b=t*(.5+r.u());else if(q<.85){a=t*(.5+.5*r.u());b=t*(1+r.u())}L.push(a);U.push(b);lo[k]=a;up[k]=b;st[k]=Math.min(b,Math.max(a,t*(.6+.8*r.u())))});
const S=p=>x.reduce((t,v,i)=>t+(wt?wt[i]:1)*(y[i]-mk(p)(v))**2,0);
const fit=(m,start)=>run(()=>m.nls(f,{x,y},{start,lower:lo,upper:up,algorithm:"port",...(wt?{weights:wt}:{})}));
const lab=`${s} ${f} n${n} sd${sd}${wt?" w":""} L${L.map(v=>+v.toPrecision(3))} U${U.map(v=>+v.toPrecision(3))}`;P.postMessage({at:lab});
let t=performance.now();const a=fit(N,st);c.tn=performance.now()-t;t=performance.now();const o=fit(O,st);c.to=performance.now()-t;const mi=fit(M,st);C("n");if(a.e)C("newErr "+a.e.slice(0,40));if(o.e)C("oldErr");if(mi.e)C("midErr");if(a.e&&(!o.e||!mi.e))log(`NEWERR ${lab} ${a.e} old ${o.e??"ok"} mid ${mi.e??"ok"}`);
if(a.e){P.postMessage({c,done:1});return}
const p=nm.map(k=>a.v.coefficients[k]);const s0=S(p);
if(p.some((v,i)=>v<L[i]||v>U[i])){C("OUT");log("OUT "+lab+p)}
// local descent: coordinate + random pattern search nearby
let b=p.slice(),sb=s0;for(const h of [1e-2,1e-3,1e-4])for(let k=0;k<400;k++){const q=b.map((v,i)=>Math.min(U[i],Math.max(L[i],v+h*(Math.abs(v)+.1)*(k%3?r.z():(k%nm.length===i?r.z():0)))));const v=S(q);if(v<sb){sb=v;b=q}}
if(sb<s0*(1-1e-5)-1e-12){C("NOTMIN");log(`NOTMIN ${lab} p ${p} S ${s0} found ${b} ${sb} code ${a.v.convergence?.code??a.v.converged} w ${a.v.warnings}`)}
if(!o.e){const so=S(nm.map(k=>o.v.coefficients[k]));if(so<s0*(1-1e-6)-1e-12){C("oldBetter");log(`OLDBETTER ${lab} new ${s0} old ${so} start ${JSON.stringify(st)}`)}else if(so>s0*(1+1e-6)+1e-12)C("newBetter")}
if([3,12,45,78,162,195].includes(s)){const v=process.env.V;const m={o:O,m:M,n:N}[v];const g=fit(m,st);const t=performance.now();const q=g.e?g:run(()=>m.nlsConfint(g.v));log(`CI ${v} ${s} ${(performance.now()-t)|0}ms ${q.e??JSON.stringify(q.v.values??q.v)}`)}
P.postMessage({c,done:1})});
