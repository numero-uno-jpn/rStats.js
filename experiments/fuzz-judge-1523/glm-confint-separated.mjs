// small nearly separated logistic data: NaN and mirror disagreements of 1.52.2, of the version before this change and after it
// node glm-confint-separated.mjs <seed> (edit the paths of the three bundles)
const Bs=await Promise.all(["./gold.mjs","./b6/fixed.mjs","./gc-new.mjs"].map(b=>import(b)));Bs.forEach(R=>R.setWarningHandler?.(()=>{}));
let s=+process.argv[2];const r=()=>(s=(s*48271)%2147483647)/2147483647,g=()=>Math.sqrt(-2*Math.log(r()))*Math.cos(2*Math.PI*r());const t0=Date.now(),near=(a,b)=>a===b||Math.abs(a-b)<=1e-4*Math.max(Math.abs(a),1e-3),o={n:0,nan:[0,0,0],mir:[0,0,0],fin:0};
while(Date.now()-t0<50000){const n=14+Math.floor(10*r()),L=3+Math.floor(2*r()),x1=Array.from({length:n},()=>Math.round(125+15*g())),x2=x1.map(v=>Math.round(v+8*g())),gr=x1.map(()=>"ABCD"[Math.floor(L*r())]),e=gr.map(k=>({A:-4,B:3,C:3,D:-4})[k]),y=x1.map((v,i)=>+(r()<1/(1+Math.exp(-(e[i]-(v-125)*.08)))));
if(new Set(y).size<2||new Set(gr).size<2)continue;const d={x1,x2,g:gr,y},m={...d,y:y.map(v=>1-v)};o.n++;const q=Bs.map(R=>{const f=R.glm("y ~ x1 + x2 + g",d,{family:"binomial"}),h=R.glm("y ~ x1 + x2 + g",m,{family:"binomial"});return[R.glmConfint(f),R.glmConfint(h)]});
q.forEach(([a,b],k)=>{const v=[...a.lower,...a.upper],w=[...b.upper,...b.lower].map(t=>-t);o.nan[k]+=v.filter(Number.isNaN).length;v.forEach((t,i)=>{if(!near(t,w[i]))o.mir[k]++})});
const u=[...q[1][0].lower,...q[1][0].upper],z=[...q[2][0].lower,...q[2][0].upper];u.forEach((t,i)=>{if(Number.isFinite(t)&&!near(t,z[i]))o.fin++})}
console.log(JSON.stringify(o));
