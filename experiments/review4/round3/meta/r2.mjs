import*as R from"./ref.mjs";const m=await import("../lib/new.mjs"),o=await import("../lib/old.mjs"),mid=await import("../lib/mid.mjs");for(const z of[m,o,mid])z.setWarningHandler?.(()=>{});
const T0=Date.now();const cl=f=>{try{return f()}catch(e){return{e:e.message}}};const M=["ML","REML","DL","HE","HS","HSk","SJ","EB","PM","PMM","GENQ","GENQM","EE"];const cnt={},seen={};let s;
const rel=(a,b)=>a===b||(Number.isNaN(a)&&Number.isNaN(b))?0:Math.abs(a-b)/Math.max(Math.abs(a),Math.abs(b),1e-300);
const say=(k,...a)=>{seen[k]=(seen[k]||0)+1;if(seen[k]<=4)console.log(...a)};
for(s=500;Date.now()-T0<45000;s++){const r=R.rng(s*15485863);const k=4+Math.floor(r()*12),tau=[0,.1,.5,2][Math.floor(r()*4)],pm=Math.floor(r()*3);
 const v=Array.from({length:k},()=>.01+r()*r()*(r()<.2?5:.5)),x=v.map(()=>pm===1?+(r()<.5):2000+Math.floor(r()*20)),y=v.map((q,i)=>.3+.05*(x[i]%100)+Math.sqrt(q+tau*tau)*R.norm(r));
 for(const me of M){const w=v.map(q=>1/q);const op={...(me==="ML"||me==="REML"?{control:{threshold:1e-13,maxiter:100000}}:{}),method:me,...(me.startsWith("GENQ")?{weights:w}:{}),...(pm?{mods:x.map(q=>[q])}:{}),...(s%3===0&&me!=="EE"?{test:"knha"}:{})};
  const get=(L,u)=>cl(()=>{const ow={...op,...(op.weights?{weights:w.map(z=>z/u/u)}:{})};const f=L.rma(y.map(z=>z*u),v.map(z=>z*u*u),ow);const ci=me==="EE"?null:cl(()=>L.confintRma(f));const pr=L.predictRma(f,pm?{newmods:[[2010]]}:{});
   const c=ci?.random?.rows?.[0];const cv=c?Object.values(c).map(z=>z/u/u):[];return{b:f.beta.rows.map(z=>z[0]/u),se:f.se.map(z=>z/u),t2:f.tau2/u/u,se2:(f["se.tau2"])/u/u,I2:f.I2,H2:f.H2,QE:f.QE,QM:f.QM,ll:0,pred:[pr.pred,pr.se??0,pr["pi.lb"]??NaN].flat().map(z=>z/u),cv,cie:ci?.e,f}});
  const a=get(m,1);cnt[me]=(cnt[me]||0)+1;
  for(const u of[1e-6,1e-3,1e3,1e9]){const b=get(m,u);if(a.e||b.e){if(a.e!==b.e){say(me+"e","ERR",s,me,u,a.e,"|",b.e,"| old",get(o,u).e,"mid",get(mid,u).e)}continue}
   const d=[];const c=(n,p,q,t=1e-5)=>{if(rel(p,q)>t&&Math.abs(p-q)>1e-9)d.push(`${n} ${p} vs ${q}`)};
   a.b.forEach((z,i)=>c("b"+i,z,b.b[i]));a.se.forEach((z,i)=>c("se"+i,z,b.se[i]));for(const n of["t2","se2","I2","H2","QE","QM"])c(n,a[n],b[n]);a.cv.forEach((z,i)=>c("ci"+i,z,b.cv[i],1e-4));if(a.cie!==b.cie)d.push("cierr "+a.cie+"|"+b.cie);a.pred.forEach((z,i)=>c("pred"+i,z,b.pred[i]));
   const g=(z)=>{const q=z?.tau2??z?.random?.["tau^2"]??z?.random;return q};
   if(d.length)say(me,s,me,"k",k,"pm",pm,"u",u,d.slice(0,4).join("; "),"| old t2",get(o,1).t2,get(o,u).t2,"mid",get(mid,u).t2)}
  if(s===2&&me==="REML")console.log(a.cv,a.cie,a.pred,a.e)
  // grid check of ML/REML maximum
  if((me==="ML"||me==="REML")&&!a.e){const X=x.map(q=>pm?[1,(q-(pm===1?0:2010))/10]:[1]);const L=t=>{const W=v.map(q=>1/(q+t));const p=X[0].length,A=Array.from({length:p},(_,i)=>Array.from({length:p},(_,j)=>X.reduce((z,c,n)=>z+W[n]*c[i]*c[j],0)));const bb=X[0].map((_,i)=>X.reduce((z,c,n)=>z+W[n]*c[i]*y[n],0));const Ai=R.inv(A);const be=Ai.map(z=>z.reduce((t2,q,j)=>t2+q*bb[j],0));let l=0;y.forEach((q,n)=>{l+=.5*Math.log(W[n])-.5*W[n]*(q-X[n].reduce((z,c,j)=>z+c*be[j],0))**2});if(me==="REML")l-=.5*Math.log(p===1?A[0][0]:A[0][0]*A[1][1]-A[0][1]**2);return l};
   let hi=-Infinity,at;for(let e=-120;e<=80;e++){const t=e===-120?0:10**(e/20);const z=L(t);if(z>hi){hi=z;at=t}}if(hi>L(a.t2)+1e-6)say(me+"max","MAX",s,me,a.t2,"grid better",at,hi-L(a.t2),"old",get(o,1).t2)}
 }}
console.log(cnt,"last",s,seen)
