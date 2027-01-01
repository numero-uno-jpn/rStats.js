// poisson, one group of zeros: the finite limit by a one-dimensional search of its own (the others refitted by glm with an offset)
// node glm-confint-poisson.mjs <seed> (edit the path of the bundle)
const R=await import("./gc-new.mjs");R.setWarningHandler?.(()=>{});let sd=+process.argv[2]||3;const u=()=>(sd=(sd*48271)%2147483647)/2147483647;const c=R.qnorm(.975);let n=0,bad=0,nan=0;
for(let k=0;k<60;k++){const m=12+Math.floor(u()*10),x=Array.from({length:m},()=>+(20+10*u()).toFixed(1)),g=x.map((_,i)=>"abc"[i%3]),y=x.map((_,i)=>{if(g[i]==="c")return 0;const L=Math.exp(-1.5);let t=u(),q=0;while(t>L){t*=u();q++}return q});
if(y.every(v=>!v))continue;const d={x,g,y},f=R.glm("y ~ x + g",d,{family:"poisson"}),q=R.glmConfint(f,{parm:[3]}),hi=q.upper[0];n++;if(Number.isNaN(hi)||Number.isNaN(q.lower[0])){nan++;continue}
const D0=R.glm("y ~ x + g",{x:x.filter((_,i)=>g[i]!=="c"),g:g.filter(v=>v!=="c"),y:y.filter((_,i)=>g[i]!=="c")},{family:"poisson"}).deviance;
const fit=R.glm("y ~ x + gb + offset(o)",{x,y,gb:g.map(v=>+(v==="b")),o:g.map(v=>v==="c"?hi:0)},{family:"poisson",epsilon:1e-12});const z=Math.sqrt(fit.deviance-D0);if(q.lower[0]!==-Infinity||Math.abs(z-c)>1e-4){bad++;if(bad<4)console.log(q.lower[0],hi,z)}}
console.log({n,bad,nan});
