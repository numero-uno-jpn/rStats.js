const L={};for(const k of ["old","mid","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
let s=17;const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307*u());
const n=80,I=[...Array(n).keys()],d={M:I.map(z),C:I.map(()=>2+z()),W:I.map(()=>3+z()),inc:I.map(()=>Math.exp(.6*z()+3)),G:I.map(()=>"ab"[+(u()<.5)])};d.linc=d.inc.map(Math.log);d.inc2=d.inc.map(v=>v+2000);d.linc2=d.inc2.map(Math.log);d.D=I.map(i=>d.M[i]-d.W[i]);
d.Y=I.map(i=>.4*d.M[i]+.2*d.M[i]*d.W[i]+d.linc[i]*(1+.3*d.C[i])+z());
const run=(F,p)=>{for(const k of Object.keys(L)){let r;try{const q=L[k].simSlopes(L[k].lm(F,d),d,{pred:p,modx:"W",modxValues:[2,4],johnsonNeyman:false});r=[...q.estimate,...q.se]}catch(e){r=e.message.slice(0,150)}console.log(k,F,p,r)}};
run("Y ~ log(inc) * W + log(inc):C","log(inc)");run("Y ~ linc * W + linc:C","linc");run("Y ~ log(inc) * W + log(inc):C + C","log(inc)");run("Y ~ linc * W + linc:C + C","linc");run("Y ~ log(inc) * W + log(inc):G + C","log(inc)");run("Y ~ linc * W + linc:G + C","linc");run("Y ~ log(inc2) * W + log(inc2):C","log(inc2)");run("Y ~ linc2 * W + linc2:C","linc2");
run("Y ~ I(M - W) * W + M","I(M - W)");run("Y ~ D * W + M","D");run("Y ~ I(M - C) * W + M","I(M - C)");
