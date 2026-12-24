import * as N from '../lib/new.mjs';import * as O from '../lib/old.mjs';import{rng,norm}from'./lib.mjs';import{rankLimits}from'./rank.mjs';
const T0=Date.now(),c={},sh={};let first=true;
for(let s=1;Date.now()-T0<50000;s++){const r=rng(s*104729);const two=r()<.4,n=two?6+Math.floor(r()*4):6+Math.floor(r()*7),tied=r()<.75;const v=()=>tied?Math.floor(r()*4):norm(r);
const x=Array.from({length:n},v),z=x.map(()=>r()<.5?v():Math.floor(r()*2)),y=x.map(a=>a+v());const tau=[.2713,.5123,.7411][s%3],level=[.9,.8,.95][s%3===0?1:Math.floor(r()*3)];const w=r()<.25?x.map(()=>1+Math.floor(r()*2)):null;
const f=two?'y~x+z':'y~x';const X=x.map((a,i)=>(two?[1,a,z[i]]:[1,a]));
const go=(L)=>{const fit=L.rq(f,{x,y,z},{tau,...(w?{weights:w}:{})});const sm=L.rqSummary(fit,{se:'rank',level});if(first){first=false;0}return{fit,sm}};
let a;try{a=go(N)}catch(e){const k='newERR '+e.message.slice(0,60);c[k]=(c[k]??0)+1;if((sh[k]=(sh[k]??0)+1)<=2&&!/singular/.test(k))console.log(s,e.message,JSON.stringify({f,x,y,z,w,tau,level}));continue}
const W=w??y.map(()=>1);const Xw=X.map((q,i)=>q.map(t=>t*W[i])),yw=y.map((t,i)=>t*W[i]);const crit=N.qt((1+level)/2,n-X[0].length);
const cf=Object.values(a.fit.coefficients);let old;try{old=go(O).sm}catch{old=null}
cf.forEach((b,j)=>{const lim=rankLimits(Xw,yw,j,tau,crit,b);const row=[a.sm.coefficients[j].lower,a.sm.coefficients[j].upper],lo=0,up=1;const ovv=old?[old.coefficients[j].lower,old.coefficients[j].upper]:[];
const eq=(p,q)=>p===q||Math.abs(p-q)<1e-6*(1+Math.abs(q));const inf=q=>!isFinite(q)||Math.abs(q)>1e300?Math.sign(q)*Infinity:q;
[[lo,0],[up,1]].forEach(([q,k])=>{const ok=eq(inf(row[q]),lim[k]);const ov=old?inf(ovv[q]):NaN;const ook=eq(ov,lim[k]);const key=(ok?'ok':'BAD')+' old:'+(old?(ook?'ok':'BAD'):'ERR')+(tied?' tied':' cont')+(w?' w':'');c[key]=(c[key]??0)+1;if(!ok&&(sh[key]=(sh[key]??0)+1)<=2)console.log(s,'j',j,k?'up':'lo','new',row[q],'brute',lim[k],'old',ov,JSON.stringify({f,x,y,z:two?z:0,w,tau,level}),cf)})})}
console.log(c)
