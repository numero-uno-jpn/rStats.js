const L={};for(const k of ["old","mid","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
let s=+process.argv[2]||3;const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307*u()),pick=a=>a[Math.floor(u()*a.length)];
const T=Date.now(),c={},ex=[];const lim=(N,d,tau,se="rank",f="y ~ x + w")=>{try{const r=N.rqSummary(N.rq(f,d,{tau}),{se});return r.coefficients.map(q=>se==="rank"?[q.lower,q.upper]:[q.estimate,q.stdError])}catch(e){return e.message}};
const eq=(a,b,t=1e-7)=>typeof a!=="string"&&typeof b!=="string"&&a.every((p,i)=>p.every((v,j)=>v===b[i][j]||Number.isNaN(v)&&Number.isNaN(b[i][j])||Math.abs(v-b[i][j])<=t*(1+Math.abs(v))));
while(Date.now()-T<50000){const n=pick([15,30,60]),kind=pick(["cont","int","tenth"]),r=kind==="cont"?v=>v:kind==="int"?Math.round:v=>Math.round(v*10)/10;const d={x:[],w:[],y:[]};for(let i=0;i<n;i++){const x=r(5*u()*2),w=r(3*z());d.x.push(x);d.w.push(w);d.y.push(r(2*x-w+3*z()))}
 const tau=pick([.5,.25,.75,.1,.9]);const R={};for(const k in L)R[k]=lim(L[k],d,tau);const C=c[kind+" "+tau]??={n:0,errNew:0,eqOld:0,eqMid:0,permBad:0,negxBad:0,negyBad:0,unitBad:0,year:0,yearOld:0};C.n++;if(typeof R.new==="string"){C.errNew++;if(typeof R.old!=="string")ex.push(kind+tau+R.new);continue}
 if(eq(R.new,R.old))C.eqOld++;else if(kind==="cont"&&ex.length<6)ex.push("contdiff "+JSON.stringify([tau,R]));if(eq(R.new,R.mid))C.eqMid++;
 const p=d.x.map((_,i)=>i);for(let i=n-1;i>0;i--){const j=Math.floor(u()*(i+1));[p[i],p[j]]=[p[j],p[i]]}const P={};for(const k in d)P[k]=p.map(i=>d[k][i]);if(!eq(lim(L.new,P,tau),R.new,1e-6)){C.permBad++;if(ex.length<6)ex.push("perm "+kind+tau+JSON.stringify([R.new,lim(L.new,P,tau),lim(L.old,d,tau),lim(L.old,P,tau)]))}
 const nx=lim(L.new,{...d,x:d.x.map(v=>-v)},tau);if(typeof nx==="string"||!eq(nx.map((q,i)=>i===1?[-q[1],-q[0]]:q),R.new,1e-6)){C.negxBad++;if(ex.length<8)ex.push("negx "+kind+tau+JSON.stringify([R.new,nx]))}
 const ny=lim(L.new,{...d,y:d.y.map(v=>-v)},1-tau);if(typeof ny==="string"||!eq(ny.map(q=>[-q[1],-q[0]]),R.new,1e-6)){C.negyBad++;if(ex.length<10)ex.push("negy "+kind+tau+JSON.stringify([R.new,ny]))}
 // year square
 const f="y ~ x + I(x^2)",A={y:d.y,x:d.x},B={y:d.y,x:d.x.map(v=>v+2000)};const a=lim(L.new,A,tau,"nid",f),b=lim(L.new,B,tau,"nid",f);if(typeof a!=="string"&&typeof b!=="string"){const i=2;if(Math.abs(a[i][0]-b[i][0])<1e-6*(1+Math.abs(a[i][0]))&&!(Math.abs(a[i][1]-b[i][1])<=1e-4*(a[i][1])))C.year++}}
console.table(c);console.log(ex.join("\n").slice(0,5000));
