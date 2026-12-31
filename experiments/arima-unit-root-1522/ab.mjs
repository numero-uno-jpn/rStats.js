import {caseOf} from "/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/cases.mjs";
const A=await import(process.env.T+"/before-unit.mjs"),B=await import(process.env.T+"/next.mjs");const k=Number(process.argv[2]),t0=Date.now();
const st={far:0,b01:0,b1:0,worse:0,errA:0,errB:0,msA:0,msB:0,unitA:0,unitB:0,other:0,otherDiff:0};let mx=0;const ex=[];
const run=(N,y,a,e=0)=>{const t=performance.now();let r;try{const f=N.arima(y.map(v=>v===null?NaN:v*2**e),a);r={l:f.loglik+e*Math.LN2*f.nobs,m:f.method}}catch(x){r={l:-Infinity,e:x.message}}r.t=performance.now()-t;return r};
for(let s=k*1e5;Date.now()-t0<50000;s++){const id=`arima#${3600000000+s}`;let c;try{c=caseOf(id)}catch{continue}const a=c.args,y=c.frames.d.y,v=y.filter(z=>z!==null),m=v.reduce((p,q)=>p+q,0)/v.length,sd=Math.sqrt(v.reduce((p,q)=>p+(q-m)**2,0)/v.length);
 const el=a.includeMean===false&&a.method!=="CSS"&&a.order[0]>0&&!a.order[1]&&!a.seasonal?.order?.[1]&&Math.abs(m)>20*sd;
 if(!el){if(s%12)continue;const p=run(A,y,a),q=run(B,y,a);st.other++;if(!Object.is(p.l,q.l)||p.e!==q.e)st.otherDiff++;continue}
 const p=run(A,y,a),q=run(B,y,a);st.far++;st.msA+=p.t;st.msB+=q.t;mx=Math.max(mx,q.t);if(p.e)st.errA++;if(q.e)st.errB++;if(!p.e&&!q.e&&p.m!==q.m)ex.push(id+" method");
 if(q.l>p.l+.01)st.b01++;if(q.l>p.l+1)st.b1++;if(q.l<p.l-1e-9){st.worse++;ex.push(id+` ${p.l}>${q.l}`)}
 const sp=N=>{const L=[0,20,-20].map(e=>run(N,y,a,e).l);return!(Math.max(...L)-Math.min(...L)<.01)};if(sp(A))st.unitA++;if(sp(B))st.unitB++}
st.msA=Math.round(st.msA/st.far);st.msB=Math.round(st.msB/st.far);console.log(JSON.stringify(st),"max ms",mx.toFixed(0),ex.slice(0,3).join("; "));
