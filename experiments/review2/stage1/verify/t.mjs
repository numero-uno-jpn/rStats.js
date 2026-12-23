import * as m from "../lib/rstats.mjs";
const f=m.rwf([10,20,30,40,14,24,34,44,18,28,38,48],{lag:4,drift:true,h:5});console.log("rwf",f.mean,"fitted",f.fitted?.slice(4));
const x=[.1,.7,1.3,2.9,3.1,4.6,5.2,6.8],y=[1.2,1.9,3.2,3.8,5.1,5.9,7.3,7.8];
for(const [k,X] of [["one",x.map(v=>[v])],["alias",x.map(v=>[v,2*v+1])],["third",x.map(v=>[v,v/3])]]){const r=m.cvLm(X,y);console.log("cvLm",k,JSON.stringify(r).slice(0,200))}
const h=x.map((_,i)=>{const k=x.map((_,j)=>j).filter(j=>j!==i),fit=m.lm(k.map(j=>x[j]),k.map(j=>y[j]));return (y[i]-fit.coefficients[0]-fit.coefficients[1]*x[i])**2});console.log("leave-one-out by refits",m.mean(h));
for(const a of ["two.sided","two-sided","greater"])console.log("runsTest",a,m.runsTest([0,0,0,1,1,1,0,0,0,1,1,1],{alternative:a}).pValue);
