import * as N from '../lib/new.mjs';import * as M from '../lib/mid.mjs';import * as O from '../lib/old.mjs';
let s=9;const U=()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648};const R=k=>Math.floor(U()*k);
const c={};const nt=(k,m)=>(c[k]??=[]).push(m);let tot=0;
for(let r=0;r<1500;r++){const p=1+R(3);const u=10**(R(7)-3);const lo=Array.from({length:p},()=>U()<.2?-Infinity:(U()*2-1)*u),up=lo.map(l=>U()<.2?Infinity:(l===-Infinity?0:l)+U()*u+1e-3*u);const cen=lo.map(()=>(U()*4-2)*u);const wt=lo.map(()=>.2+U()*3);const rho=.3*U();
 const f=x=>{if(x.some((v,i)=>v<lo[i]||v>up[i])){out++;}let t=0;for(let i=0;i<p;i++){t+=wt[i]*((x[i]-cen[i])/u)**2;if(i)t+=rho*((x[i]-cen[i])/u)*((x[i-1]-cen[i-1])/u)}return t+1};
 const st=lo.map((l,i)=>Math.min(Math.max(l===-Infinity?(up[i]===Infinity?0:up[i]-u):l+Math.min(1e-3*u,(up[i]-l)/2),l),up[i]));let out=0;
 // brute reference by coordinate descent projected
 let z=[...st];for(let it=0;it<400;it++)for(let i=0;i<p;i++){let g=0;if(i)g+=rho*((z[i-1]-cen[i-1])/u);if(i<p-1)g+=rho*((z[i+1]-cen[i+1])/u);const v=cen[i]-u*g/(2*wt[i]);z[i]=Math.min(Math.max(v,lo[i]),up[i])}const best=f(z);out=0;tot++;
 const scale=lo.map(()=>.1+U()*7);
 for(const [nm,L] of [['N',N],['O',O]]){for(const [w,g] of [['nlminb',()=>L.nlminb(st,f,{lower:lo,upper:up})],['nlminb scale',()=>L.nlminb(st,f,{lower:lo,upper:up,scale})],['lbfgsb',()=>L.optim(st,f,{method:'L-BFGS-B',lower:lo,upper:up,...(w0=>w0)({})})]]){out=0;let q;try{q=g()}catch(e){nt(nm+w+' err '+e.message.slice(0,60),JSON.stringify({st,lo,up}));continue}
  if(out)nt(nm+w+' out',out);const v=q.objective??q.value;if(!(v<=best+1e-5*Math.abs(best)))nt(nm+w+' subopt',JSON.stringify({v,best,u,lo,up,st,cen,m:q.message}));if(q.par.some((x,i)=>x<lo[i]||x>up[i]))nt(nm+w+' parout','')}}}
for(const [k,v] of Object.entries(c))console.log(k,v.length,String(v[0]).slice(0,400));console.log(tot)
