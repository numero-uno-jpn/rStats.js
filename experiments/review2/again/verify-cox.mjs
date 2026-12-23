import * as m from "../stage1/lib/rstats.mjs";
let q=11;const u=()=>{q=(Math.imul(q,1664525)+1013904223)>>>0;return(q+.5)/2**32},g=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307179586*u());
const n=125,s=[],x=[],y=[];for(let i=0;i<n;i++){s.push(Math.floor(i/5));x.push([g(),u()<.5?1:0]);y.push(0)}for(let k=0;k<25;k++){const r=[0,1,2,3,4].map(j=>[x[5*k+j][0]*.5+g(),5*k+j]).sort((a,b)=>b[0]-a[0]);y[r[0][1]]=1;y[r[1][1]]=1}
for(const K of [1,1e3,1e5,1e6,1e7]){const f=m.clogit(y,x.map(r=>[r[0]*K,r[1]]),s);console.log("C1",K,f.coefficients[0]*K,f.coefficients[1],f.warnings)}
const N=60,t=[],st=[],X=[],G=[];for(let i=0;i<N;i++){t.push(-Math.log(u())*10);st.push(u()<.7?1:0);X.push([g(),u()<.5?1:0]);G.push(i%6)}
for(const K of [1,100,.001])console.log("C2",K,m.survfitCoxph(t,st,X.map(r=>[r[0]*K,r[1]]),{init:[.5/K,.5],control:{iterMax:0},newdata:[[K,1]]}).surv[0].slice(0,3));
const d={time:t,status:st,x:X.map(r=>r[0]),z:X.map(r=>2*r[0]),g:G,w:X.map((_,i)=>1+.5*(i%3)),id:t.map((_,i)=>i)};
console.log("C4",m.coxph("Surv(time,status) ~ x",d).se,m.coxph("Surv(time,status) ~ x + frailty(g, theta=0)",d).se);
const f=m.coxph("Surv(time,status) ~ x + z + frailty(g, theta=0.5)",d);console.log("C5",f.coefficients,f.se,f.warnings);
const tt=(a,b)=>a.map?a.map((v,i)=>v*Math.log(b[i]+1)):a*Math.log(b+1);try{for(const c of ["","+ cluster(id)"])console.log("C6",m.coxph("Surv(time,status) ~ x + tt(x)"+c,d,{tt,weights:d.w}).robustSe)}catch(e){console.log("C6",e.message)}
