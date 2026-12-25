import { Worker, isMainThread, workerData, parentPort } from "node:worker_threads";
import * as P from "./proto.mjs";
const factor=(l)=>l.map((a,i)=>l.map((c,j)=>i===j?1:a*c));
// exact: Z_j = l_j T + sqrt(1-l_j^2) e_j ; P(max>=b) = int phi(t) (1 - prod P_j(t)) dt
const exact=(b,l)=>{const n=40000,h=24/n;let s=0;for(let k=0;k<=n;k++){const t=-12+k*h;let lp=0;for(const a of l){const sd=Math.sqrt(1-a*a);const out=P.pnorm((-b-a*t)/sd)+P.pnorm((b-a*t)/sd,0,1,false);lp+=Math.log1p(-Math.min(out,1-1e-17));}s+=(k%n===0?1:k%2?4:2)*Math.exp(-t*t/2)*-Math.expm1(lp);}return s*h/3/Math.sqrt(2*Math.PI);};
const L=[["d4 equal .5",[.5,.5,.5,.5].map(Math.sqrt)],["d4 mixed",[.9,.7,-.4,.3]],["d4 high .95",[.95,.95,.95,.95].map(Math.sqrt)],["d5 equal .8",Array(5).fill(Math.sqrt(.8))],["d5 mixed",[.95,.8,.6,-.5,.2]],["d6 equal .5",Array(6).fill(Math.sqrt(.5))],["d6 mixed",[.97,.9,.8,.6,.4,.2]]];
if(isMainThread){const jobs=L.flatMap(([n,l])=>[2,4].map(b=>({n,l,b})));const out=[];const next=async()=>{while(jobs.length){const j=jobs.shift();out.push(await new Promise((ok)=>{const w=new Worker(new URL(import.meta.url),{workerData:j});const t=setTimeout(()=>{w.terminate();ok({...j,row:"old > 45 s"});},45000);w.on("message",m=>{if(m.part){j.row=m.part;}else{clearTimeout(t);w.terminate();ok(m);}});}));}};await Promise.all(Array.from({length:4},next));
 out.sort((a,b)=>a.n<b.n?-1:a.n>b.n?1:a.b-b.b);for(const o of out)console.log(o.n.padEnd(12),"b",o.b,o.row);}
else{const {n,l,b}=workerData,C=factor(l),x=exact(b,l);let row="";const f=(name,g)=>{P.stat.points=0;P.stat.capped=0;const t=performance.now(),v=g();row+=`${name} ${(performance.now()-t).toFixed(0)}ms err ${(Math.abs(v/x-1)).toExponential(1)} pts ${P.stat.points}${P.stat.capped?" CAPPED":""} | `;};
 f("A",()=>P.newP(b,C));f("B",()=>P.newP(b,C,1e-6,true));f("old",()=>P.pmaxAbsExceed(b,C));parentPort.postMessage({n,b,row:`p ${x.toExponential(3)} | `+row});}
