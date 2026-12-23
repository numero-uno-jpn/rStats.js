import {L,N,M,O,js,t,u,z,seed} from "./common.mjs";
seed(5);let c=0,d=0,sh=0;const T0=Date.now();
while(Date.now()-T0<15000){c++;const n=3+Math.floor(u()*40),m=u()<.7?n:3+Math.floor(u()*40),s=u()<.3?-1:1,mix=u()<.3;const g=()=>(mix&&u()<.4?-1:s)*(1+Math.floor(u()*12))/(c%2?1:10);const x=Array.from({length:m},g),y=Array.from({length:n},g);const f=(q)=>t(()=>{const r=q.ansariTest(x,y,{confInt:true,alternative:["two.sided","less","greater"][c%3]});return js([r.estimate,r.confInt])});const a=f(N),b=f(M);if(a!==b){d++;if(sh++<4)console.log(js({x,y}),a,b)}}
console.log("tied ansari",c,"differ",d);
const lu=(a,b)=>Math.exp(Math.log(a)+u()*Math.log(b/a));const bad={},cn={};const T1=Date.now();
const rt=(fn,o,k)=>{const p=t(()=>N[fn]({...o,power:null}).power);if(!(p>1e-3&&p<.999))return;cn[fn+k]=(cn[fn+k]??0)+1;const r=t(()=>N[fn]({...o,power:p,[k]:null}));const v=r[k];const q=typeof r==="string"?r:t(()=>N[fn]({...o,[k]:v,power:null}).power);if(typeof q==="string"||!(Math.abs(q-p)<=.0051*Math.min(p,1-p))){bad[fn+k]=(bad[fn+k]??0)+1;if(bad[fn+k]<3)console.log(fn,k,js(o),p,v??r,q)}};
while(Date.now()-T1<20000){const sl=lu(1e-5,.3),sg=u()<.5?-1:1;const alt=["two.sided","greater","less"][Math.floor(u()*3)];const d0=(alt==="less"?-1:1)*lu(1e-5,3);
 for(const k of ["n","d","sigLevel"])rt("pwrTTest",{n:2+lu(.5,1e5),d:d0,sigLevel:sl,alternative:alt,type:"one.sample"},k);
 for(const k of ["n","r","sigLevel"])rt("pwrRTest",{n:4+lu(1,1e5),r:Math.sign(d0)*Math.min(.99,Math.abs(d0)),sigLevel:sl,alternative:alt},k);
 for(const k of ["n","f","sigLevel"])rt("pwrAnovaTest",{k:3,n:2+lu(.5,1e4),f:lu(1e-4,2),sigLevel:sl},k);
 for(const k of ["v","f2","sigLevel"])rt("pwrF2Test",{u:2,v:lu(3,1e5),f2:lu(1e-6,2),sigLevel:sl},k);}
console.log(cn,bad);
