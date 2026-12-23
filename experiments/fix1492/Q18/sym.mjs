// symmetric fits that take the direct surface: by which cause, before and now, and how far the fits are from the local fits with the same robustness weights
setTimeout(()=>process.exit(1),110e3).unref();
const B=await import(process.argv[2]),N=await import(process.argv[3]);for(const m of [B,N])m.setWarningHandler?.(()=>{});
let s=5;const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(2*Math.PI*u());
const G={uniform:()=>10*u(),normal:z,ages:()=>18+Math.floor(60*u()),int10:()=>Math.floor(10*u()),int5:()=>Math.floor(5*u()),"age 60%":()=>u()<.6?40:Math.round(20+45*u())};
for(const g in G)for(const family of ["gaussian","symmetric"]){const T={},b={fits:0,before:0,now:0,nan:0};for(let k=0;k<700;k++){const n=[20,40][k%2],x=Array.from({length:n},G[g]),y=x.map(()=>50+z()),o={family,span:[.3,.5,.75][k%3],degree:1+(k>>1)%2,statistics:"none"};if(new Set(x).size<3)continue;const p=B.loess(x,y,o),q=N.loess(x,y,o);b.fits++;if(p.surface==="direct")b.before++;if(q.surface==="direct"){b.now++;if(q.fitted.some(v=>v!==v))b.nan++;const w=q.warnings[0].slice(28,66);T[w]=(T[w]??0)+1}}console.log(g,family,JSON.stringify(b),JSON.stringify(T))}
