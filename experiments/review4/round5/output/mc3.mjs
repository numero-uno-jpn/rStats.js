const L={};for(const k of ["old","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
let s=+process.argv[2];const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307*u());
const T0=Date.now(),c={};
while(Date.now()-T0<50000){for(const [dec,n,me,sl] of [[1,15,"PaBa",1],[1,30,"PaBa",1],[1,15,"PaBa",1.2],[1,15,"TS",1],[1,15,"PBequi",1],[4,15,"PaBa",1],[.25,30,"PaBa",1]]){
const x=[],y=[];for(let i=0;i<n;i++){const v=20+5*z();x.push(Math.round((v+(me==="TS"?0:z()))*dec)/dec);y.push(Math.round((sl*v+z())*dec)/dec)}
const key=[1/dec,n,me,sl].join(" ");const k=c[key]??={n:0,old_s:0,new_s:0,old_i:0,new_i:0};let r={};try{for(const v in L){L[v].setSeed(k.n+1);r[v]=L[v].mcreg(x,y,{methodReg:me,methodCi:"bootstrap",methodBootstrapCi:"BCa",nsamples:299})}}catch{continue}
k.n++;for(const v in L){const[a,b]=r[v].slope.confInt,[d,e]=r[v].intercept.confInt;if(a<=sl+1e-9&&b>=sl-1e-9)k[v+"_s"]++;if(d<=1e-9&&e>=-1e-9)k[v+"_i"]++}}}
for(const k of Object.values(c))for(const v of ["old_s","new_s","old_i","new_i"])k[v]=(k[v]/k.n).toFixed(3);console.table(c)
