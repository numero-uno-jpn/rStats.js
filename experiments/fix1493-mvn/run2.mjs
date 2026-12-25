import { Worker, isMainThread, workerData, parentPort } from "node:worker_threads";
import * as P from "./proto.mjs";
const src=(await import("node:fs")).readFileSync("run.mjs","utf8");const pick=(re)=>src.match(re)[0];
const {factor,exact,L}=new Function("P",pick(/const factor=.*/)+"\n"+pick(/const exact=.*/)+"\n"+pick(/const L=\[.*/)+"\nreturn {factor,exact,L};")(P);
// correlations of real timeROC comparisons: 150 subjects, two markers
const real=(d,seed)=>{let s=seed;const u=()=>{s=(s*1103515245+12345)%2147483648;return (s+.5)/2147483648;};const N=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(2*Math.PI*u());const T=[],D=[],a=[],c=[];for(let i=0;i<150;i++){const z=N(),t=-Math.log(u())*5*Math.exp(-.7*z),q=-Math.log(u())*12;T.push(Math.min(t,q));D.push(t<=q?1:0);a.push(z+N());c.push(z+1.3*N());}
 const srt=[...T].sort((x,y)=>x-y),times=Array.from({length:d},(_,k)=>srt[Math.floor(150*(k+1)/(d+2))]);const f=(m)=>P.timeROC(T,D,m,{times,cause:1,iid:true});return [f(a),f(c)];};
if(isMainThread){const jobs=[...L.flatMap(([n,l])=>[2,4].map(b=>({n,l,b}))),...[4,5,6,7].flatMap(d=>[1,2].map(k=>({n:"real d"+d,d,seed:k*77+d})))];const out=[];const next=async()=>{while(jobs.length){const j=jobs.shift();out.push(await new Promise((ok)=>{const w=new Worker(new URL(import.meta.url),{workerData:j});const t=setTimeout(()=>{w.terminate();ok({...j,row:(j.row??"")+" > 25 s"});},25000);w.on("message",m=>{if(m.part)j.row=m.part;else{clearTimeout(t);w.terminate();ok(m);}});w.on("error",e=>{clearTimeout(t);ok({...j,row:"ERR "+e.message});});}));}};await Promise.all(Array.from({length:4},next));out.sort((a,b)=>a.n<b.n?-1:a.n>b.n?1:0);for(const o of out)console.log(o.n.padEnd(12),o.b??"",o.row);}
else{const {n,l,b,d,seed}=workerData;const t0=()=>performance.now();
 if(l){const C=factor(l),x=exact(b,l);P.stat.points=0;const t=t0(),v=P.newC(b,C);parentPort.postMessage({n,b,row:`p ${x.toExponential(3)} C ${(t0()-t).toFixed(0)}ms err ${Math.abs(v/x-1).toExponential(1)} pts ${P.stat.points}${P.stat.capped?" CAPPED "+P.stat.capped:""}`});}
 else{const [f,g]=real(d,seed);const x=f.inference??f;let cor,b2;
  const r=P.timeROCCompare(f,g,{adjusted:false});
  // correlation from the iid differences, as comparison() does, taken from a call with adjusted on two times at a time
  const A=(o)=>{const k=o.inference;const q=k.iid??k;return q;};const keys=JSON.stringify(Object.keys(f)),ik=f.inference?JSON.stringify(Object.keys(f.inference)):"";
  const iid=f.inference?.iid?.auc??f.inference?.iid?.auc1??f.inference?.iid??f.inference?.auc?.iid;const iid2=g.inference?.iid?.auc??g.inference?.iid?.auc1??g.inference?.iid??g.inference?.auc?.iid;
  if(!Array.isArray(iid)){parentPort.postMessage({n,row:"keys "+keys+ik+JSON.stringify(f.inference).slice(0,200)});}
  else{const df=iid.map((row,i)=>row.map((v,j)=>v-iid2[i][j]));const m=df.length===d?df:df[0].map((_,j)=>df.map(r=>r[j]));const cv=(a,c)=>{const ma=a.reduce((s,v)=>s+v)/a.length,mc=c.reduce((s,v)=>s+v)/c.length;return a.reduce((s,v,i)=>s+(v-ma)*(c[i]-mc),0);};const C=m.map(a=>m.map(c=>cv(a,c)/Math.sqrt(cv(a,a)*cv(c,c))));for(let i=0;i<d;i++)C[i][i]=1;
   P.stat.points=0;const t=t0(),v=P.newC(2.2,C),e=t0()-t;const c=P.stat.capped;const pts=P.stat.points;const row=`cor ${Math.min(...C.flat()).toFixed(2)}..${Math.max(...C.flatMap((r,i)=>r.filter((_,j)=>j!==i))).toFixed(3)} C ${e.toFixed(0)}ms p ${v.toFixed(8)} pts ${pts}${c?" CAPPED "+c:""}`;parentPort.postMessage({part:row+" old"});const t2=t0(),o=P.pmaxAbsExceed(2.2,C);parentPort.postMessage({n,row:row+` old ${(t0()-t2).toFixed(0)}ms diff ${(v/o-1).toExponential(1)}`});}}}
