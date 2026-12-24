import {rng,cmp} from "./h.mjs"; process.argv[2]="new";
const {make,summ}=await import("./cox1.mjs");
const S0=+process.argv[3]||1000,N=+process.argv[4]||200,mode=process.argv[5]||"mid",tol=+process.argv[6]||1e-6;
const T=Date.now();let cnt=0;
for(let s=S0;s<S0+N&&Date.now()-T<50000;s++){const d=make(s);const r=rng(s+5);cnt++;
 if(/\^3/.test(d.rhs)&&mode!=="cubic")d.rhs="x + I(x^2)";
 let sh;
 if(mode==="mid")sh=[[d.sd*r.pick([4,7,9,12]),1],[d.sd*r.pick([20,40,80]),r.pick([1,1e-3,1e3])]];
 if(mode==="one"){let k=d.t.length>>1;const j=r.u()<.5?1:2;let c=0;d.st=d.st.map((v,i)=>i>=k&&c<j?(c++,1):0);sh=[[60,1],[2000,1],[45000,1]]}
 if(mode==="sep"){const f=r.pick(["f","s","x"]);d.st=d.st.map((v,i)=>f==="f"?(d.f[i]==="a"?0:v):f==="s"?(d.s[i]==="p"?0:v):(d.x0[i]>0?v:0));sh=[[60,1],[2000,1],[45000,1]]}
 if(mode==="alias"){d.rhs=r.pick(["x + I(x+5) + I(x^2)","x + I(x^2) + I((x-3)^2)","x*z + I(x*z+z)","x*f + I(2*x)","f + x + I(x^2) + I(x^2-x)","x*s+strata(s)"]);sh=[[60,1],[2000,1],[45000,1]]}
 if(mode==="cubic"){d.rhs="x+I(x^2)+I(x^3)";sh=[[d.sd*r.pick([4,7,9,12]),1],[d.sd*r.pick([20,40,80]),1]]}
 const ref=summ(d,0,1);
 for(const [A,B] of sh){const g=summ(d,A*B,B);if(mode==="alias"||mode==="sep"){delete g.top;delete ref.top}const diff=cmp(ref,g,tol);if(diff.length){const key=diff.map(v=>v[0].replace(/\[.*/,"")).filter((v,i,a)=>a.indexOf(v)===i).join(" ");console.log(s,A,B,d.rhs,d.ties,"n"+d.n,"sd"+d.sd,d.cp?"cp":"",d.useW?"w":"",d.robust?"rob":"",key,"|",JSON.stringify(diff.slice(0,3)).slice(0,260))}}}
console.log("done",cnt)
