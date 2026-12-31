const [F,A,B,C,from,n]=process.argv.slice(2); const {makeCase}=await import(`${F}/src/cases.mjs`); const Ls=await Promise.all([A,B,C].map(l=>import(l)));Ls.forEach(R=>R.setWarningHandler?.(()=>{}));
let k=0,err=0;for(let s=+from;s<+from+ +n;s++){const c=makeCase("structTS",s),y=Object.values(c.frames.d)[0];k++;
 const r=Ls.map(R=>{try{return R.structTS(y,{type:c.args.kind,frequency:c.args.period})}catch(e){return e.message}}); if(typeof r[2]==="string"){err++;console.log(s,"ERR",c.args.kind,y.length,r[2].slice(0,70))}
 const l=r.map(x=>x.loglik??-Infinity),top=Math.max(...l);if(Number.isFinite(top)&&typeof r[2]!=="string"&&top-l[2]>1e-5){const b=r[l.indexOf(top)];console.log(s,c.args.kind,c.args.period,y.length,(top-l[2]).toPrecision(3),"from",l.indexOf(top),Object.values(b.coef).map(v=>v.toPrecision(5)).join(" "),"now",Object.values(r[2].coef).map(v=>v.toPrecision(5)).join(" "))}}
console.log("done",from,k,"errors",err);
