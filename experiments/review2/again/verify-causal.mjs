import * as m from "../stage1/lib/rstats.mjs";
m.setSeed(3);const n=300,e=m.rnorm(n),u=m.rnorm(n),x=m.rnorm(n),w=x.map((_,i)=>i%2);
const M=x.map((v,i)=>v+w[i]*v*2+e[i]),Y=M.map((v,i)=>v+w[i]*v+.5*x[i]+u[i]);
const show=(k,f)=>{try{const r=f();console.log(k,JSON.stringify(r,(q,v)=>Array.isArray(v)&&v.length>6?`[${v.length}]`:typeof v==="number"?+v.toFixed(4):v).slice(0,700))}catch(z){console.log(k,"ERR",z.message.slice(0,150))}};
for(const [k,W] of [["number",w],["boolean",w.map(v=>v===1)],["string",w.map(String)]]){const d={X:x,M,Y,W};show("C2 "+k,()=>m.moderatedMediation(m.lm("M ~ X*W",d),m.lm("Y ~ X*W + M*W",d),d,{treat:"X",mediator:"M",moderator:"W",seed:1}))}
const w2=m.rnorm(n),Y3=M.map((v,i)=>v+.5*x[i]+x[i]*v+.3*w2[i]+u[i]),d={X:x,M,Y:Y3,W:w2};
for(const method of ["monteCarlo","mediate"])show("C3 "+method,()=>m.moderatedMediation(m.lm("M ~ X + W",d),m.lm("Y ~ X*M + W",d),d,{treat:"X",mediator:"M",moderator:"W",wLow:.2,wHigh:.8,method,seed:1}));
