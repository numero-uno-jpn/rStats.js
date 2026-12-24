const L={};for(const k of ["old","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
let s=(+process.argv[2]||1)*7919+3,N=+process.argv[3]||300;const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307*u());
const pick=a=>a[Math.floor(u()*a.length)];const l=L.new;const st={};const seen={};
const meds=["I(M - pre)","I(M + pre)","I(M - 0.5 * pre)","I(M/P)","I(M - pre - H)","I(M - X)"];
const covs=["pre","H","C","G","M","I(M + H)","I(pre - H)","pre*C","C*G","H*C","log(A)","I(H - M)","G*pre","I(X + C)","S"];
const go=(d,F1,F2,m,tr,o)=>{try{const q=l.mediationMonteCarlo(l.lm(F1,d,o),l.lm(F2,d,o),{treat:tr,mediator:m,nmc:3});const r=l.sobelTest(l.lm(F1,d,o),l.lm(F2,d,o),{treat:tr,mediator:m});return [r.a,r.b,q.direct.estimate,r.sa,r.sb,r.p]}catch(e){return "E "+e.message.slice(0,120)}};
for(let it=0;it<N;it++){const n=60,I=[...Array(n).keys()],d={X:I.map(i=>i%2),pre:I.map(z),H:I.map(z),C:I.map(z),P:I.map(()=>5+u()),A:I.map(()=>20+30*u()),G:I.map(()=>"abc"[Math.floor(3*u())]),S:I.map(()=>u()<.5)};d.M=I.map(i=>.5*d.X[i]+.6*d.pre[i]+z());d.Y=I.map(i=>.3*d.X[i]+.5*d.M[i]+d.C[i]*.2+z());d.T=d.X.map(v=>v?"trt":"ctl");d.B=d.X.map(v=>v===1);
 const m=pick(meds),set=()=>[...new Set(Array.from({length:Math.floor(u()*4)},()=>pick(covs)))];const cy=set(),cm=u()<.4?cy:set();const sh=a=>a.map(x=>[u(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]).join(" + ");
 const F1=m+" ~ "+["X",...cm].join(" + "),F2="Y ~ "+["X",m,...cy].join(" + ");const base=go(d,F1,F2,m,"X");
 const cmp=(name,r,sc=[1,1,1,1,1,1])=>{const okv=(v,w)=>Math.abs(v-w)<=1e-5*Math.max(Math.abs(v),Math.abs(w));let k;if(typeof r!==typeof base)k="TYPE";else if(typeof r==="string")k="ok";else k=r.every((v,i)=>(okv(v,base[i]*sc[i])||Math.abs(v)<1e-9*Math.abs(sc[i])))?"ok":"DIFF";st[name+" "+k]=(st[name+" "+k]||0)+1;if(k!=="ok"&&(seen[name+k]=(seen[name+k]||0)+1)<=4)console.log(name,k,"|",F1,"|",F2,"| base",base,"| now",r)};
 const col=(f)=>I.map(f);
 if(m!=="I(M/P)"&&m!=="I(M - X)")for(const q of [1e-6,1e6])cmp("unit"+q,go({...d,M:d.M.map(v=>v*q),pre:d.pre.map(v=>v*q),H:d.H.map(v=>v*q)},F1,F2,m,"X"),[q,1/q,1,q,1/q,1]);
 if(!/M\/P|M - X/.test(m)&&!/pre\*C|H\*C|G\*pre/.test(F1+F2))for(const o of [2000,45000])cmp("origin"+o,go({...d,M:d.M.map(v=>v+o),pre:d.pre.map(v=>v+o),H:d.H.map(v=>v+o)},F1,F2,m,"X"));
 {const p=I.map(i=>[u(),i]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]);cmp("rows",go(Object.fromEntries(Object.entries(d).map(([k,v])=>[k,p.map(i=>v[i])])),F1,F2,m,"X"))}
 {const dd=Object.fromEntries(Object.entries(d).map(([k,v])=>[k,[...v,v[3]]]));const w=[...I.map(()=>1)];w[3]=2;const e=go(d,F1,F2,m,"X",{weights:w}),f=go(dd,F1,F2,m,"X");st["dup "+(typeof e===typeof f&&(typeof e==="string"||e.slice(0,3).every((v,i)=>Math.abs(v-f[i])<1e-6*Math.max(1,Math.abs(v))))?"ok":"DIFF")]=(st["dup "+(typeof e===typeof f&&(typeof e==="string"||e.slice(0,3).every((v,i)=>Math.abs(v-f[i])<1e-6*Math.max(1,Math.abs(v))))?"ok":"DIFF")]||0)+1}
 for(const miss of [null,NaN,""]){const dd=Object.fromEntries(Object.entries(d).map(([k,v])=>[k,v.slice()]));dd.M.push(miss);for(const k in dd)if(k!=="M")dd[k].push(d[k][0]);cmp("miss"+(miss===""?"empty":miss),go(dd,F1,F2,m,"X"))}
 if(m!=="I(M - X)"&&!/X \+ C\)/.test(F1+F2)){const R=(F,t)=>F.replace(/\bX\b/,t).replace(/~ X/,"~ "+t);cmp("strT",go(d,F1.replace("~ X","~ T"),F2.replace("~ X","~ T"),m,"Ttrt"));cmp("boolT",go(d,F1.replace("~ X","~ B"),F2.replace("~ X","~ B"),m,"BTRUE"));cmp("facT",go(d,F1.replace("~ X","~ factor(X)"),F2.replace("~ X","~ factor(X)"),m,"factor(X)1"))}
 {const ms=sh(["X",...cm]),ys=sh(["X",m,...cy]);if(!/\*|G/.test(F1+F2))cmp("order",go(d,m+" ~ "+ms,"Y ~ "+ys,m,"X"))}
 if(m==="I(M - pre)"){const M2="I(pre - M)";cmp("sign",go(d,F1.replace(m,M2),F2.replace(m,M2),M2,"X"),[-1,-1,1,1,1,1]);const M3="I(-pre + M)";cmp("respell",go(d,F1.replace(m,M3),F2.replace(m,M3),M3,"X"))}
}
console.log(st);
