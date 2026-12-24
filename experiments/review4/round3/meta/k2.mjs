import*as R from"./ref.mjs";const L={};for(const n of["new","old"]){L[n]=await import(`../lib/${n}.mjs`);L[n].setWarningHandler?.(()=>{})}const m=L.new;
const T0=Date.now();let s;const seen={},cnt={n:0,cmp:0,bad:0};const rel=(a,b)=>(a==null&&b==null)||(Number.isNaN(a)&&Number.isNaN(b))||a===b?0:Math.abs(a-b)/Math.max(1e-6,Math.abs(a),Math.abs(b));
const chk=(k,a,b,info,t=1e-5)=>{cnt.cmp++;if(!(rel(a,b)<=t)){cnt.bad++;if((seen[k]=(seen[k]||0)+1)<=2)console.log(k,s,a,b,info)}};
for(s=1;Date.now()-T0<50000;s++){const r=R.rng(s*2203),k=5+Math.floor(r()*8),tau=[0,.2,1][s%3],se=Array.from({length:k},()=>.05+r()*r()*.8),TE=se.map(z=>.3+Math.hypot(z,tau)*R.norm(r));const mt=["REML","ML","DL","PM","SJ","EB","HE","HS"][s%8],ci=["classic","HK"][s%2];const o={methodTau:mt,methodRandomCi:ci};
 let f;try{f=m.metagen(TE,se,o)}catch(e){console.log("E",s,mt,e.message);continue}cnt.n++;const op={methodTau:mt,methodRandomCi:ci};
 const F=["TE","seTE","lower","upper","pval"];
 for(const pooled of["random","common"]){const ref=(rows)=>m.metagen(rows.map(i=>TE[i]),rows.map(i=>se[i]),o);const I=m.metainf(f,{pooled}),C=m.metacum(f,{pooled});
  for(let i=0;i<k;i++){const g=ref(TE.map((_,j)=>j).filter(j=>j!==i));for(const q of F)chk("inf "+q,I[q][i],g[`${q}.${pooled}`],mt+ci+pooled);chk("inf tau2",I.tau2[i],g.tau2,mt+ci+pooled);if(i>0){const h=ref(TE.map((_,j)=>j).filter(j=>j<=i));for(const q of F)chk("cum "+q,C[q][i],h[`${q}.${pooled}`],mt+ci+pooled);chk("cum tau2",C.tau2[i],h.tau2,mt)}}}
 const grp=TE.map((_,i)=>"ab"[i%2]);let S;try{S=m.metaSubgroup(f,grp,rows=>m.metagen(rows.map(i=>TE[i]),rows.map(i=>se[i]),o),op);if(s===1)console.log(JSON.stringify(S).slice(0,900))}catch(e){console.log("SUB",s,e.message)}
 for(const u of[1e-6,1e3,1e9]){const g=m.metagen(TE.map(z=>z*u),se.map(z=>z*u),o);for(const q of["TE.random","seTE.random","TE.common","lower.random","upper.predict"])chk("u "+q,f[q],g[q]/u,mt+ci+u);for(const q of["tau2","lower.tau2","upper.tau2"])chk("u "+q,f[q],g[q]/u/u,mt+u);for(const q of["I2","H","Q"])chk("u "+q,f[q],g[q],mt+u);
  try{const a=m.trimfill(f),b=m.trimfill(g);chk("u trimfill k0",a.k0??a.k,b.k0??b.k,mt+u);chk("u trimfill",a["TE.random"],b["TE.random"]/u,mt+u)}catch(e){if(!seen[e.message]){seen[e.message]=1;console.log("TF",e.message)}}}
 // rma agreement
 if(["REML","ML","DL","PM","SJ","EB","HE","HS"].includes(mt)){const q=m.rma(TE,se.map(z=>z*z),{method:mt,control:{threshold:1e-14,maxiter:10000}});chk("rma tau2",q.tau2,f.tau2,mt,1e-4)}
}
console.log(cnt,seen,"last",s)
