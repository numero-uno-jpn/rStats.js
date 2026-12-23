import*as R from"./ref.mjs";const m=await import("../lib/new.mjs");m.setWarningHandler?.(()=>{});
const h={};let r0=[];for(let s=1000;s<1400;s++){const r=R.rng(s*7919);const a=[r(),r(),r()];if(s<1003)console.log(a);const k=3+Math.floor(a[0]*6);h[k]=(h[k]||0)+1}console.log(h);
const t=R.table(1,49,0,50);console.log(t,t.ld(0),t.int(0,1),t.int(0,1.0001),t.int(.5,5));
const go=(o,l)=>{const t0=Date.now();try{const f=m.rmaGlmm({measure:"OR",model:"CM.EL",...o});console.log(l,f.beta,f.se,f.tau2,f["fit.stats"].ll,Date.now()-t0,"ms");return f}catch(e){console.log(l,"ERR",e.message,Date.now()-t0,"ms")}};
go({ai:[1,2,1],bi:[49,48,49],ci:[0,0,0],di:[50,50,50]},"all hi");
go({ai:[1,0,2,0,1],n1i:[50,60,40,80,50],ci:[0,1,0,1,0],n2i:[50,60,40,80,50]},"me");
const d={ai:[3,5,9,2,14],n1i:[50,60,40,80,50],ci:[6,1,4,1,3],n2i:[50,60,40,80,50]};const f=go(d,"plain");
const T=d.ai.map((a,i)=>R.table(a,d.n1i[i]-a,d.ci[i],d.n2i[i]-d.ci[i]));const ll=R.LL(T,T.map(()=>[1]));console.log("ref",ll(f.beta,Math.sqrt(f.tau2)),"moved",ll([f.beta[0]+.3],Math.sqrt(f.tau2)));
