import {rng,attempt} from "./h.mjs";const M={};for(const L of ["new","mid","old"]){M[L]=await import("../lib/"+L+".mjs");M[L].setWarningHandler?.(()=>{})}
const cnt={};let ex=0;for(let s=1;s<=150;s++){const r=rng(s),n=60;const x=Array.from({length:n},()=>Math.round(r.z()*3*8)/8),t0=x.map(()=>r.u()*2),t=t0.map((v,i)=>v-Math.log(r.u())*Math.exp(-.1*x[i])),st=x.map(()=>r.u()<.8?1:0);
 // the first event with one subject at risk
 const T=Math.min(...t0);const i0=t0.indexOf(T);t[i0]=T+(Math.min(...t0.filter((_,i)=>i!==i0))-T)*.5;st[i0]=1;
 for(const rhs of ["x+I(x^2)"])for(const A of [0,2000,45000])for(const L of ["new","mid","old"])for(const tr of ["km","rank"]){const z=attempt(()=>{const f=M[L].coxph("Surv(t0,t,st)~"+rhs,{t0,t,st,x:x.map(v=>v+A)});const z=M[L].coxZph(f,{transform:tr});return z.chisq.at(-1)});const k=[tr,A,L,typeof z==="string"?z.slice(0,70):z<1e-3?"chisq~0":"chisq>0"].join(" ");cnt[k]=(cnt[k]||0)+1;if(typeof z==="string"&&ex++<2)console.log(s,tr,A,L,z)}}
for(const k of Object.keys(cnt).sort())console.log(k,cnt[k]);
