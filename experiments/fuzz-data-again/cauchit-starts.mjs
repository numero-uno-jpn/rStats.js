const [F,L,from,sec]=process.argv.slice(2);const {makeCase}=await import(`${F}/src/cases.mjs`);const R=await import(L);R.setWarningHandler?.(()=>{});
let n=0,miss={},big={},q={},out=0,outMiss=0;const end=Date.now()+1000*sec,ex=[];
for(let s=+from;Date.now()<end;s++){const c=makeCase("clmm",s),a=c.args,d0=c.frames.d,ok=d0.y.map((y,i)=>y!==null&&a.terms.every(t=>d0[t][i]!==null&&!Number.isNaN(d0[t][i])));const d=Object.fromEntries(Object.entries(d0).map(([k,v])=>[k,v.filter((_,i)=>ok[i])])),f=`y ~ ${a.terms.join(" + ")}`,o={link:"cauchit"};
 let m;try{m=R.clm(f,d,o)}catch{continue}if((m.warnings??[]).length)continue;n++;const hasOut=c.quirks.includes("outlier");if(hasOut)out++;
 const coef=x=>R.clmSummary(x).values.map(r=>r[0]);let best=m.logLik,by="default";const tryS=(name,st)=>{try{const g=R.clm(f,d,{...o,start:st});if(g.logLik>m.logLik+1e-4)miss[name]=(miss[name]??0)+1;if(g.logLik>best+1e-4){best=g.logLik;by=name}}catch{}};
 try{tryS("logit",coef(R.clm(f,d,{link:"logit"})))}catch{}try{tryS("probit",coef(R.clm(f,d,{link:"probit"})))}catch{}
 for(const p of [1,3]){try{const far=new Set();for(const t of a.terms){const v=d[t],u=[...v].sort((x,y)=>x-y),med=u[u.length>>1];[...v.keys()].sort((i,j)=>Math.abs(v[j]-med)-Math.abs(v[i]-med)).slice(0,p).forEach(i=>far.add(i))}const e=Object.fromEntries(Object.entries(d).map(([k,v])=>[k,v.filter((_,i)=>!far.has(i))]));tryS("without far "+p,coef(R.clm(f,e,o)))}catch{}}
 for(let k=0;k<6;k++){const b=coef(m),se=R.clmSummary(m).values.map(r=>r[1]),K=b.length-a.terms.length;tryS("random",b.map((v,i)=>i<K?v:v+se[i]*[4,-4,8,-8,15,-15][k]))}
 if(best>m.logLik+1e-4){big[by]=(big[by]??0)+1;if(hasOut)outMiss++;if(ex.length<5||best-m.logLik>3)ex.push(`${s}: +${(best-m.logLik).toFixed(3)} ${by} ${c.quirks.join()}`)}}
console.log(JSON.stringify({n,higher:Object.values(big).reduce((a,b)=>a+b,0),out,outMiss,bestBy:big,anyBetter:miss}),ex.slice(0,7).join(" ; "));
