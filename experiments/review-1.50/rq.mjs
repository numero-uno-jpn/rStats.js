import * as N from "./now.mjs"; import * as P from "./before.mjs"; import * as O from "./merge.mjs";
let s=5000+process.argv[2]*7919; const R=()=>{s=(s*1664525+1013904223)%4294967296;return s/4294967296;}; const T=Date.now(); const c={},add=k=>c[k]=(c[k]??0)+1; let slow=0,bad=[];
while(Date.now()-T<45000){const n=[20,60,150,400][Math.floor(R()*4)],p=1+Math.floor(R()*Math.min(14,n/3)),qx=R()<.6?2+Math.floor(R()*5):0,qy=R()<.6?3+Math.floor(R()*8):0,tau=[.1,.25,.5,.9][Math.floor(R()*4)];
 const d={y:Array.from({length:n},()=>qy?Math.floor(R()*qy):R()*6*(R()<.05?50:1))};for(let j=0;j<p;j++)d["x"+j]=Array.from({length:n},()=>qx?Math.floor(R()*qx):R()*4);const f="y ~ "+Array.from({length:p},(_,j)=>"x"+j).join("+");
 const o={tau,...(R()<.2?{weights:d.y.map(()=>1+Math.floor(R()*3))}:{})}, run=(L,o)=>{const t=performance.now();try{const r=L.rq(f,d,o);return {r,t:performance.now()-t}}catch(e){return {e:e.message,t:performance.now()-t}}};
 const b=run(O,o); if(b.r){const a=run(N,o); add("old ok"); if(JSON.stringify(a.r?.coefficients)!==JSON.stringify(b.r.coefficients)||a.r.iterations!==b.r.iterations){add("old ok, differs");bad.push([n,p,tau,a.e])}}
 else {const a=run(N,o),h=run(N,{...o,method:"fn"}); add(b.e.slice(0,40)); slow=Math.max(slow,a.t); if(!a.r!==!h.r)add("one errs "+a.e+h.e); else if(a.r){const q=(a.r.rho-h.r.rho)/h.r.rho;add(Math.abs(q)<1e-9?"loss as fn":q<0?"loss lower":"LOSS HIGHER");
  const res=a.r.residuals.filter(v=>Math.abs(v)<1e-9).length;add(res>=p+1?"vertex":"not a vertex");if(R()<.05){const v=run(P,o);if(v.r)add("loss as whole walk "+(Math.abs(v.r.rho-a.r.rho)<1e-9*v.r.rho))}}}}
console.log(c,"slowest ms",slow|0,bad.slice(0,3));
