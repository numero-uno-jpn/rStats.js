import*as R from"./ref.mjs";const m=await import("../lib/new.mjs"),o=await import("../lib/old.mjs");m.setWarningHandler?.(()=>{});o.setWarningHandler?.(()=>{});
const T0=Date.now(),cnt={fit:0,err:0,bad:0};const call=(M,a)=>{try{return M.rmaGlmm(a)}catch(e){return{e:e.message}}};
const rel=(a,b)=>Math.abs(a-b)/Math.max(1e-3,Math.abs(a),Math.abs(b));let tn=0,to=0,s;
for(s=+process.argv[2];Date.now()-T0<50000;s++){const r=R.rng(s*104729);const k=5+Math.floor(r()*10);const A=[],B=[],C=[],D=[],x=[],g=[];const base=-3+3*r(),tau=2*r();
 for(let i=0;i<k;i++){const n1=10+Math.floor(r()*80),n2=10+Math.floor(r()*80),pl=v=>1/(1+Math.exp(-v)),y=2000+Math.floor(r()*20),gi=Math.floor(r()*3);
 const a=R.binom(r,n1,pl(base+.5+.05*(y-2010)+.4*gi+tau*R.norm(r))),c=R.binom(r,n2,pl(base));A.push(a);B.push(n1-a);C.push(c);D.push(n2-c);x.push(y);g.push("L"+gi)}
 const d={measure:"OR",model:"CM.EL",ai:A,bi:B,ci:C,di:D};const EE=s%2?{method:"EE"}:{};
 const t1=Date.now();const f=call(m,{...d,...EE,mods:"~ year + g",data:{year:x,g}});tn+=Date.now()-t1;const t2=Date.now();const f0=call(o,{...d,...EE,mods:"~ year + g",data:{year:x,g}});to+=Date.now()-t2;
 const f1=call(m,{...d,...EE,mods:"~ year + g",data:{year:x.map(v=>(v-2010)*1000),g}});
 const pm=x.map((_,i)=>k-1-i),P=v=>pm.map(i=>v[i]);const f2=call(m,{...d,ai:P(A),bi:P(B),ci:P(C),di:P(D),...EE,mods:"~ year + g",data:{year:P(x),g:P(g)}});
 const sw=call(m,{...d,ai:C,bi:D,ci:A,di:B,...EE,mods:"~ year + g",data:{year:x,g}});
 if(f.e||f1.e||f2.e||sw.e){if(!(f.e&&f1.e&&f2.e&&sw.e)){cnt.bad++;console.log("ERR differs",s,f.e,"|",f1.e,"|",f2.e,"|",sw.e)}else{cnt.err++;if(!f0.e&&f0.se.every(z=>z<50))console.log("old fit",s,f.e.slice(0,90),f0.beta,f0.se)}continue}
 cnt.fit++;const ms=[];const cmp=(n,a,b,t=1e-4)=>{if(!(rel(a,b)<t))ms.push(`${n} ${a} ${b}`)};
 for(const q of["QE.Wld","QE.LRT","QM","tau2"])for(const[n,z]of[["shift",f1],["perm",f2],["swap",sw]])cmp(n+q,f[q],z[q]);
 for(let j=1;j<f.beta.length;j++){const n1=f1.names.indexOf(f.names[j]);const u=f.names[j]==="year"?1000:1;cmp("shiftb",f.beta[j],f1.beta[n1]*u);cmp("shiftse",f.se[j],f1.se[n1]*u,1e-3);cmp("swapb",f.beta[j],-sw.beta[j]);if(f2.names.join()===f.names.join()){cmp("permb",f.beta[j],f2.beta[j]);cmp("permse",f.se[j],f2.se[j],1e-3)}}
 // QE.Wld by definition
 const lv=[...new Set(g)].sort();const idx=A.map((_,i)=>i).filter(i=>A[i]+C[i]>0&&B[i]+D[i]>0);const w=[],th=[],X=[];for(const i of idx){const t=R.table(A[i],B[i],C[i],D[i]);if(t.end!==0)continue;let a=-60,b=60;const h=1e-4;for(let q=0;q<90;q++){const c=(a+b)/2;if(t.ld(c+h)-t.ld(c-h)>0)a=c;else b=c}const u=(a+b)/2,H=1e-2,d2=(z)=>(t.ld(u+z)-2*t.ld(u)+t.ld(u-z))/z/z;w.push(-(4*d2(H/2)-d2(H))/3);th.push(u);X.push([1,(x[i]-2010)/10,...lv.slice(1).map(l=>+(g[i]===l))])}
 let Q=[],res=th.map((v,i)=>v*Math.sqrt(w[i]));for(let j=0;j<X[0]?.length;j++){let c=X.map((q,i)=>q[j]*Math.sqrt(w[i])),n0=Math.hypot(...c);for(let z=0;z<2;z++)for(const e of Q){const a=e.reduce((s,v,i)=>s+v*c[i],0);c=c.map((v,i)=>v-a*e[i])}const n=Math.hypot(...c);if(n>1e-8*n0)Q.push(c.map(v=>v/n))}
 for(const e of Q){const a=e.reduce((s,v,i)=>s+v*res[i],0);res=res.map((v,i)=>v-a*e[i])}cmp("QEW",f["QE.Wld"],res.reduce((s,v)=>s+v*v,0),1e-3);
 if(!f0.e){if(f["fit.stats"].ll<f0["fit.stats"].ll-1e-6)ms.push("old higher ll")}
 if(ms.length){cnt.bad++;console.log(s,EE.method,ms.join("; "))}}
console.log(cnt,"last",s,"time new/old",tn,to)
