import { writeFileSync } from "node:fs";
const S=process.argv[2]; const A=await import(S+"/n2/fixed.mjs"),B=await import(S+"/n3/fixed.mjs"); let u=77; const r=()=>{u=(Math.imul(u,1664525)+1013904223)>>>0;return u/2**32;};
const g=()=>Math.sqrt(-2*Math.log(r()+1e-12))*Math.cos(6.283185307*r()); const pick=(a)=>a[Math.floor(r()*a.length)];
const str=(v)=>JSON.stringify(v,(k,x)=>typeof x==="number"?(Object.is(x,-0)?"-0":Number.isFinite(x)?x:String(x)):ArrayBuffer.isView(x)?Array.from(x):x);
let c=0,bad=0; const T=Date.now(); while(Date.now()-T<30000){c++; const n=5+Math.floor(r()*80), sc=pick([1,1,1,1e-200,1e200,1e150,1e-300,1e9]), off=pick([0,0,50,1e9]); const x=Array.from({length:n},()=>g()*pick([1,1,sc])+off),z=Array.from({length:n},()=>Math.round(g()*3)),y=x.map((v,i)=>(r()<.05?0:g())*sc+2*(v-off)),h=x.map(()=>pick("abc")),w=x.map(()=>pick([0,1,2,.5,3]));
 if(r()<.1)y[0]=NaN; if(r()<.03)y.fill(3); const fo=pick(["y ~ x","y ~ x + z","y ~ x*h","y ~ h","y ~ x - 1","y ~ 1","y ~ offset(z) + x","y ~ x + I(2*x)"]); const o=r()<.3?{weights:w}:{};
 for(const f of [(M)=>M.lm(fo,{x,y,z,h},o),(M)=>M.lm(x.map((v,i)=>[1,v,z[i]]),y.map(v=>v===v?v:1)),(M)=>M.anova(M.lm(fo,{x,y,z,h},o)),(M)=>M.aov("y ~ h",{y,h})]){const q=(M)=>{try{return str(f(M))}catch(e){return "ERR "+e.message}};const a=q(A),b=q(B);if(a!==b){bad++;if(bad<4){let i=0;while(a[i]===b[i])i++;console.log(fo,n,sc,off,"\n ",a.slice(i-60,i+60),"\n ",b.slice(i-60,i+60));}}}}
console.log(c,"data sets",bad,"different");
const t=(f)=>{let b=1e9;const T=performance.now();while(performance.now()-T<2000){const t=performance.now();f();b=Math.min(b,performance.now()-t);}return b.toFixed(2);};
for(const n of [30,1000,1e5]){const x=Array.from({length:n},()=>50+3*g()),y=x.map(v=>v+g());console.log("lm",n,t(()=>A.lm("y ~ x",{x,y})),t(()=>B.lm("y ~ x",{x,y})));}
