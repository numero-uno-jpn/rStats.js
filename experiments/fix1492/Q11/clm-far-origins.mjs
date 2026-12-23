const m=await import(process.argv[2]);const {genFar}=await import("./gen.mjs");m.setWarningHandler(()=>{});
const [a,b]=process.argv[3].split("-").map(Number),V=process.argv[4]==="v";let n=0,off=0,tot=0,mx=0,lims=0,inf=0;const t0=Date.now();
const OR=[[-1.5,1],[1990,1],[45000,10],[1.7e12,8.64e8],[1.7e9,86400]];
for(let s=a;s<=b&&Date.now()-t0<+(process.argv[5]??70)*1000;s++){let base;for(const [o0,u] of OR){const {f,o,...d}=genFar(s);if(!o.scale&&!V)continue;d.x=d.X.map(q=>o0+u*q);let F;try{F=m.clm(f,d,o)}catch(e){console.log(s,o0,"fit",e.message);continue}if(F.convergence.code!==0)continue;
const t=performance.now();const q=m.clmConfint(F);const ms=performance.now()-t;tot+=ms;n++;mx=Math.max(mx,ms);
const S={};q.rows.forEach((r,i)=>{if(r.startsWith("sca")){const e=(r.match(/x/g)??[]).length&&/x/.test(r.slice(4))?(r.includes("^2")?2:1):0;S[r]=q.values[i].map(v=>v*u**e)}});
let msg="";if(!base)base=S;else for(const r in S){if(/x\^2|^sca\.x$/.test(r)&&!(r==="sca.x"&&/x\^2|\*/.test(o.scale)))S[r].forEach((v,i)=>{const w=base[r]?.[i];if(w!==v&&Math.abs(v-w)>1e-4*(1e-3+Math.abs(w)))msg+=` ${r}[${i}] ${v} vs ${w}`})}
q.rows.forEach((r,i)=>{if(r.startsWith("sca"))return;const col=r==="x"?d.x:r==="z"?d.z:/^g[bc]$/.test(r)?d.g.map(v=>+(v===r[1])):r==="I(x^2)"?d.x.map(v=>v*v):null;if(!col)return;q.values[i].forEach((v,k)=>{if(!Number.isFinite(v)){inf++;return}const T=f.slice(4).split(" + ").filter(z=>z!==r);if(/^g[bc]$/.test(r)){const g2=r==="gb"?"gc":"gb";T.splice(T.indexOf("g"),1);d[g2]=d.g.map(z=>+(z===g2[1]));if(!/[*:]/.test(f))T.push(g2);else return}
d.o9=col.map(z=>z*v);let ll;try{ll=m.clm("y ~ "+[...T,"offset(o9)"].join(" + "),d,o).logLik}catch(e){ll=NaN}const lr=2*(F.logLik-ll);lims++;if(!(Math.abs(lr-3.8414588)<3e-3)&&!q.warnings.some(w=>w.includes(` ${r} `))){msg+=` ${r}[${k}]=${v.toPrecision(4)} LR ${lr.toPrecision(4)}`}})});
if(msg)off++;if(msg||ms>1000||V)console.log(s,o0,f,JSON.stringify(o),"n"+d.x.length,ms|0,"ms",msg,q.warnings.join(";"),V?q.rows.map((r,i)=>r+" "+q.values[i].map(v=>v.toPrecision(5)).join()).join(" | "):"")}}
console.log("fits",n,"off",off,"limits checked",lims,"infinite/NaN",inf,"ms",tot|0,"max",mx|0)
