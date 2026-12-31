const F="/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/src/";const {caseOf}=await import(F+"cases.mjs"),{functions}=await import(F+"functions.mjs");
const A=await import(process.env.T+"/lib-fc192a708.mjs"),B=await import(process.env.T+"/next.mjs");const mode=process.argv[2],k=+process.argv[3];
const st={n:0,same:0,seOnly:0,other:0,nanFixed:0,nanNew:0,tA:0,tB:0,maxB:0},wA=[],wB=[],ex=[];const t0=performance.now();
const run=(L,j,fr,d)=>{try{const w={...fr,d};const t=performance.now();const f=new Function("R",...Object.keys(w),"return "+j)(L,...Object.values(w));return{f,ms:performance.now()-t}}catch(e){return{e:e.message,ms:0}}};
for(let i=0;performance.now()-t0<48000;i++){const id="clmm#"+(9600000000+k*1e6+i);const c=caseOf(id),s=functions.clmm.steps(c)[0];const m=/\)\((R\.clmm\(.*\))\)\s*$/s.exec(s.js);if(!m)continue;const j=m[1],fr=c.frames;let d=fr.d;
 if(mode==="flat"){const g=Object.keys(d).find(n=>/^(id|s|g|h)$/.test(n));const q=[...new Set(d.y)];d={...d,y:d.y.map((_,a)=>d.y[(a*7+i)%d.y.length])}}
 const a=run(A,j,fr,d),b=run(B,j,fr,d);st.n++;st.tA+=a.ms;st.tB+=b.ms;st.maxB=Math.max(st.maxB,b.ms);
 if(a.e||b.e){if(a.e===b.e)st.same++;else{st.other++;ex.push(id+" "+a.e+" → "+b.e)}continue}
 const se=(L,f)=>L.vcovClmm?L.vcovClmm(f):f.vcov??f.covariance;const key=f=>JSON.stringify(f,(k,v)=>typeof v==="function"?undefined:typeof v==="number"&&!Number.isFinite(v)?String(v):v);
 if(key(a.f)===key(b.f)){st.same++;continue}
 const sa=A.clmmSummary(a.f).values.map(r=>r[1]),sb=B.clmmSummary(b.f).values.map(r=>r[1]);if(a.f.logLik!==b.f.logLik){st.other++;ex.push(id+" ll");continue}st.seOnly++;
 if(sa.some(Number.isNaN)&&!sb.some(Number.isNaN))st.nanFixed++;if(!sa.some(Number.isNaN)&&sb.some(Number.isNaN))st.nanNew++;
 const n=d.y.length,p=[...Array(n).keys()].reverse(),D=Object.fromEntries(Object.entries(d).map(([q,v])=>[q,p.map(z=>v[z])]));const sp=(L,s0)=>{const r=run(L,j,fr,D);if(r.e)return NaN;const t=L.clmmSummary(r.f).values.map(r=>r[1]);return Math.max(...t.map((v,q)=>Math.abs(v/s0[q]-1)))};
 const da=sp(A,sa),db=sp(B,sb);wA.push(da);wB.push(db);ex.push(id+" sd "+b.f.stDev[0].toExponential(1)+" 前/後の差 "+Math.max(...sa.map((v,q)=>Math.abs(v/sb[q]-1))).toExponential(1)+" 逆順: 前 "+da.toExponential(1)+" 後 "+db.toExponential(1)+" "+j.slice(7,60));}
st.tA=+(st.tA/st.n).toFixed(1);st.tB=+(st.tB/st.n).toFixed(1);console.log(mode,k,JSON.stringify(st),"\n  ",ex.slice(0,14).join("\n   "));
