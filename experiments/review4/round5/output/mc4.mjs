const x=[15,28,14,18,26,16,29,14,20,23,23,21,26,22,13,19,18,15,29,22],y=[17,28,16,21,28,17,33,13,21,27,26,23,30,22,16,23,17,16,31,24];
for(const k of ["old","mid","new"]){const M=await import("../lib/"+k+".mjs");M.setWarningHandler?.(()=>{});
const f=(X,Y)=>{M.setSeed(865081);return M.mcreg(X,Y,{methodReg:"TS",methodCi:"bootstrap",methodBootstrapCi:"BCa",nsamples:199})};
const a=f(x,y),b=f(x.map(v=>v*.1),y.map(v=>v*7));
console.log(k,Object.keys(a).join());const bs=a.boot??a.bootstrap;console.log(a.slope,b.slope,a.intercept,b.intercept);
const B1=(a.boot??a.bootstrap).slope,B2=(b.boot??b.bootstrap).slope;let m=0;const d=[];B1.forEach((v,i)=>{const e=Math.abs(B2[i]/70/v-1);if(e>1e-9)d.push([i,v,B2[i]/70])});console.log("boot diffs",d.length,d.slice(0,5));
const j=x.map((_,i)=>f?M.mcreg(x.filter((_,q)=>q!==i),y.filter((_,q)=>q!==i),{methodReg:"TS"}).slope.estimate:0);const j2=x.map((_,i)=>M.mcreg(x.filter((_,q)=>q!==i).map(v=>v*.1),y.filter((_,q)=>q!==i).map(v=>v*7),{methodReg:"TS"}).slope.estimate/70);
console.log(j.map((v,i)=>v-j2[i]).filter(v=>Math.abs(v)>1e-10))}
