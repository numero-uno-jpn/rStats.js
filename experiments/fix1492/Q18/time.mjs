// n = 3000: node time.mjs (seconds 1.49.1 / before / now, and the largest relative difference of the results before to now)
// OLD, BEFORE, NOW: bundles of 1.49.1, of the commit before this block and of the working tree (../Q16/bundle.sh), as absolute paths
setTimeout(()=>process.exit(1),290e3).unref();
let s=5;const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(2*Math.PI*u());
const M=[await import(process.env.OLD),await import(process.env.BEFORE),await import(process.env.NOW)];M.forEach(m=>m.setWarningHandler?.(()=>{}));
const G={ln2:()=>Math.exp(2*z()),ln1:()=>Math.exp(z()),uniform:u,rep:()=>Math.round(45+12*z())};
for(const g of process.argv[2].split(",")){s=5;const x=Array.from({length:3000},G[g]),y=x.map(v=>Math.sin(v)+z());for(const o of [{},{family:"symmetric"}]){const T=[],F=[];for(const m of process.argv[3]?[M[0],M[2],M[0],M[2]]:M){const t=performance.now();F.push(m.loess(x,y,o));T.push(((performance.now()-t)/1e3).toFixed(2))}
const rel=Math.max(...["s","enp","oneDelta","twoDelta","traceHat"].map(k=>Math.abs(F[1][k]/F[2][k]-1)),...F[1].fitted.map((v,i)=>Math.abs(v-F[2].fitted[i])/4));console.log(g,JSON.stringify(o),T.join(" / "),F[2].surface,"difference",rel.toExponential(1))}}
