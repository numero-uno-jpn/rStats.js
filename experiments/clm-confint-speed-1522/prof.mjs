import {Session} from "node:inspector";const F="/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/";const {caseOf}=await import(F+"cases.mjs"),{functions}=await import(F+"functions.mjs");const N=await import(process.env.T+"/ci/before.mjs");
const id=process.argv[2],c=caseOf(id),st=functions.clm.steps(c);const fit=new Function("R","d","return "+st[0].js)(N,c.frames.d);
const ss=new Session();ss.connect();const p=(m,a)=>new Promise((r,j)=>ss.post(m,a,(e,v)=>e?j(e):r(v)));await p("Profiler.enable");await p("Profiler.start");
const t0=performance.now();const r=N.clmConfint(fit);const ms=performance.now()-t0;const {profile}=await p("Profiler.stop");
const self={},dt=profile.timeDeltas,nm=new Map(profile.nodes.map(n=>[n.id,n.callFrame.functionName+":"+n.callFrame.lineNumber]));profile.samples.forEach((s,i)=>{const n=nm.get(s);self[n]=(self[n]??0)+dt[i]});
console.log("##",id,ms.toFixed(0),"ms code",fit.convergence.code,JSON.stringify(r.rows.map((n,i)=>[n,...r.values[i].map(v=>String(+v.toPrecision(6)))])),r.warnings);
console.log(Object.entries(self).sort((a,b)=>b[1]-a[1]).slice(0,9).map(([k,v])=>k+" "+(v/1000).toFixed(0)).join(" | "));
