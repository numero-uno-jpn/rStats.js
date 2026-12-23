// time and limits per coefficient: seeds of prof2 with LR by refit (offset) using the bundle given
const m=await import(process.argv[2]),O=process.argv[5]?await import(process.argv[5]):null;const {genProf2}=await import("./gen.mjs");m.setWarningHandler(()=>{});O?.setWarningHandler(()=>{});
let tot=0,n=0,bad=0,max=0;const seeds=process.argv[3].includes("-")?(([a,b])=>Array.from({length:b-a+1},(_,i)=>a+i))(process.argv[3].split("-").map(Number)):process.argv[3].split(",").map(Number);
for(const s of seeds){const {d,o,terms,lab}=genProf2(s);let F;try{F=m.clm("y ~ "+terms.join(" + "),d,o)}catch(e){continue}if(F.convergence.code!==0)continue;const t=performance.now();const q=m.clmConfint(F);const ms=performance.now()-t;tot+=ms;n++;max=Math.max(max,ms);
const refit=(nm,b)=>{const sc=nm.startsWith("sca.");const v=sc?nm.slice(4):nm;const dd={...d,o9:d[v].map(x=>x*b)};let best=-Infinity;for(const L of [m,O].filter(Boolean))try{const G=sc?L.clm(F.formula,dd,{...o,scale:"~ offset(o9)"}):L.clm("y ~ "+[...terms.filter(x=>x!==nm),"offset(o9)"].join(" + "),dd,o);best=Math.max(best,G.logLik)}catch{}return 2*(F.logLik-best)};
const L=q.values.map((r,i)=>r.map(b=>Number.isFinite(b)?refit(q.rows[i],b):NaN));const off=L.flat().some(v=>Number.isFinite(v)&&Math.abs(v-3.8414588)>2e-3);if(off)bad++;
if(off||ms>1000||q.warnings.length||process.argv[4]==="v")console.log(lab,ms|0,"ms",JSON.stringify(q.values.map(r=>r.map(v=>+v.toPrecision(6)))),"LR",L.map(r=>r.map(v=>v.toPrecision(5)).join()).join(" "),q.warnings.join(";"))}
console.log("sets",n,"off",bad,"ms total",tot|0,"max",max|0)
