// change scores: I(pre - M), I(pre + M); treatment inside the mediator; offset. Exact identity of least squares: a*b + c = coefficient of X in Y ~ X + pre
const d={X:[],M:[],pre:[],Y:[]};let s=9;const u=()=>(s=(s*48271)%2147483647)/2147483647;
for(let i=0;i<40;i++){const X=i%2,pre=Math.round(50+20*(u()-.5)),M=Math.round(pre-4*X+10*(u()-.5));d.X.push(X);d.pre.push(pre);d.M.push(M);d.Y.push(Math.round(10*(.5*M+.3*pre+X+4*(u()-.5)))/10)}
d.D=d.pre.map((v,i)=>v-d.M[i]);d.S=d.pre.map((v,i)=>v+d.M[i]);d.W=d.X.map(()=>Math.round(10*u()));
for(const k of ["old","mid","new"]){const N=await import("../lib/"+k+".mjs");N.setWarningHandler?.(()=>{});const f=v=>v.toFixed(4);
 const total=N.lm("Y ~ X + pre",d).coefficients[1];
 for(const m of ["D","I(pre - M)","S","I(pre + M)","I(M + pre)","I(M - pre)"]){const a=N.lm(`${m} ~ X + pre`,d),b=N.lm(`Y ~ X + ${m} + pre`,d),r=N.sobelTest(a,b,{treat:"X",mediator:m});N.setSeed(1);let mc;try{mc=N.mediationMonteCarlo(a,b,{treat:"X",mediator:m,nmc:1000})}catch(e){mc=e.message}
  console.log(k,m.padEnd(11),"b",f(r.b),"a*b",f(r.a*r.b),"p",f(r.pValue??r.p??NaN),"MC total",mc.total?f(mc.total.estimate):mc,"| a*b+c",f(r.a*r.b+b.coefficients[1]),"total by lm",f(total))}
 for(const m of ["D","I(pre - M)"]){const y=N.lm(`Y ~ ${m} * W + pre`,d);const r=N.simSlopes(y,d,{pred:m,modx:"W"});console.log(k,"simSlopes",m,r.estimate.map(f).join(" "))}
 // treatment = baseline
 {const a=N.lm("I(M - pre) ~ pre",d),b=N.lm("Y ~ pre + I(M - pre)",d);let mc;try{N.setSeed(1);mc=f(N.mediationMonteCarlo(a,b,{treat:"pre",mediator:"I(M - pre)",nmc:1000}).total.estimate)}catch(e){mc=e.message.slice(0,80)}console.log(k,"treat pre: MC total",mc,"total by lm",f(N.lm("Y ~ pre",d).coefficients[1]));
 try{N.setSeed(1);const g={...d,E:d.M.map((v,i)=>v-d.pre[i])};const r=N.mediate(N.lm("E ~ pre",g),N.lm("Y ~ pre + E",g),g,{treat:"pre",mediator:"E",sims:500});console.log(k,"mediate on the column E: total",JSON.stringify(r.tau??r.total??Object.keys(r)).slice(0,120))}catch(e){console.log(e.message)}}
 // offset
 {const a=N.lm("M ~ X + pre",d),b=N.lm("Y ~ X + M + pre + offset(0.3 * M)",d),e=N.lm("Y ~ X + M + pre",d);const g=(q)=>f(N.sobelTest(a,q,{treat:"X",mediator:"M"}).b);console.log(k,"offset b",g(b),"without offset",g(e))}}
