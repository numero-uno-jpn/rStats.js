// Times and limits of clmConfint with a scale model: node f13.mjs <folder with old.mjs, new.mjs, now.mjs>
setTimeout(()=>process.exit(9),90000).unref();
const L={};for(const k of ["old","new","now"]){L[k]=await import(process.argv[2] + "/" + k + ".mjs");L[k].setWarningHandler?.(()=>{})}
for(const n of [60,150,300,2000]){let s=5;const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307*u());const I=[...Array(n).keys()];
const d={x:I.map(z),g:I.map(i=>i%2)};d.y=I.map(i=>{const v=.5*d.x[i]+.4*d.g[i]+Math.exp(.3*d.g[i])*Math.log(1/u()-1);return "L"+[-1,.5,1.8].filter(c=>v>c).length});let ref;
for(const k of ["old","new","now"]){const l=L[k],f=l.clm("y ~ x + g",d,{scale:"~ g"});l.clmConfint(f);const t=performance.now(),r=l.clmConfint(f);ref??=r.values;console.log(n,k,(performance.now()-t).toFixed(0)+" ms","difference from 1.49.1",Math.max(...r.values.flat().map((v,i)=>Math.abs(v-ref.flat()[i]))))}}
