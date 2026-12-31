const libs=process.argv.slice(2); 
let u=77;const rnd=()=>{u=(u*48271)%2147483647;return u/2147483647},g=()=>Math.sqrt(-2*Math.log(rnd()))*Math.cos(2*Math.PI*rnd());
const n=80,z1=Array.from({length:n},()=>Math.round(g()*100)/100),z2=Array.from({length:n},()=>Math.round(g()*100)/100),id=z1.map((_,i)=>i%16);
const y=z1.map((a,i)=>.6*a-.4*z2[i]+g()),b=z1.map((a)=>rnd()<1/(1+Math.exp(-a))?1:0);
for(const l of libs){const R=await import(l);console.log("##",l.split("/").pop());
for(const fam of ["gaussian","binomial"])for(const cs of ["independence","exchangeable","ar1"])for(const [m1,m2] of [[0,0],[2000,1000],[1e5,1e4],[1e6,1e6]]){
 const d={y:fam==="gaussian"?y:b,x1:z1.map(v=>v+m1),x2:z2.map(v=>v+m2),id};
 try{const f=R.geeglm("y ~ x1 * x2",d,{id:"id",family:fam,corstr:cs,epsilon:1e-10,maxit:100});const q=R.geeQIC(f);const an=R.geeAnova(f);
 console.log(fam,cs,m1,m2,[f.coefficients[3],Math.sqrt(f.covariance[3][3]),Math.sqrt(f.modelCovariance[3][3]),q.CIC,an.values[2][1]].map(v=>v.toPrecision(10)).join(" "),f.warnings.length)}catch(e){console.log(fam,cs,m1,m2,e.message)}}
 for(const [k,d] of Object.entries({alias:{y,x1:z1,x2:z1.map(v=>2*v),id},alias8:{y,x1:z1,x2:z1.map(v=>2*v+1e8),id},zero:{y,x1:z1,x2:z1.map(()=>0),id}}))try{const f=R.geeglm("y ~ x1 + x2",d,{id:"id"});console.log(k,f.coefficients.join(" "))}catch(e){console.log(k,e.message)}
}
