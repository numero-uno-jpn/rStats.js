// effect of tie-condition: continuous with one duplicated point / nearly grid; bias share
const L={};for(const k of ["old","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
let s=5;const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307*u());
for(const n of [5,7,11,21])for(let t=0;t<3;t++){const x=[],y=[];for(let i=0;i<n;i++){const v=20+5*z();x.push(v+z());y.push(v+z())}
const f=(M,X,Y)=>{M.setSeed(3);const r=M.mcreg(X,Y,{methodReg:"PBequi",methodCi:"bootstrap",methodBootstrapCi:"BCa",nsamples:999});const e=r.slope.estimate;return [e,...r.slope.confInt,r.bootstrap.slope.filter(v=>Math.abs(v-e)<1e-9).length].map(v=>+v.toPrecision(5))};
// tie only next to estimate: duplicate one point exactly
console.log(n,"old",f(L.old,x,y),"new",f(L.new,x,y));}
// outlier, whole numbers, big n
for(const n of [60,120]){const x=[],y=[];for(let i=0;i<n;i++){const v=20+5*z();x.push(Math.round(v+z()));y.push(Math.round(v+z()))}x[0]=1000;y[0]=1003;
for(const me of ["PaBa","PBequi","TS","PaBaLarge"])for(const k in L){const M=L[k];M.setSeed(3);const t=performance.now();const r=M.mcreg(x,y,{methodReg:me,methodCi:"bootstrap",methodBootstrapCi:"BCa",nsamples:199});console.log(n,me,k,r.slope.estimate,r.slope.confInt,r.intercept.estimate,r.intercept.confInt,(performance.now()-t).toFixed(0)+"ms")}}
