import*as R from"./ref.mjs";const L={};for(const n of["new","mid","old"]){L[n]=await import(`../lib/${n}.mjs`);L[n].setWarningHandler?.(()=>{})}
const T0=Date.now(),cnt={},rel=(a,b)=>Number.isNaN(a)&&Number.isNaN(b)?0:Math.abs(a-b)/Math.max(1e-2,Math.abs(a),Math.abs(b));let s;const seen={};
const cl=f=>{try{return f()}catch(e){return{e:e.message}}};
for(s=+process.argv[2];Date.now()-T0<52000;s++){const r=R.rng(s*331);const k=6+Math.floor(r()*5),x=[],A=[],B=[],C=[],D=[],t1=[],t2=[];const tau=r()*.8,base=-2+1.5*r();
 for(let i=0;i<k;i++){const n1=20+Math.floor(r()*60),n2=20+Math.floor(r()*60),y=Math.floor(r()*20),pl=v=>1/(1+Math.exp(-v));const a=R.binom(r,n1,pl(base+.3+.05*(y-10)+tau*R.norm(r))),c=R.binom(r,n2,pl(base+.3*R.norm(r)));A.push(a);B.push(n1-a);C.push(c);D.push(n2-c);t1.push(n1*1.5);t2.push(n2*2);x.push(y)}
 const V=[["OR","UM.FS"],["OR","UM.RS"],["OR","CM.AL"],["OR","CM.EL"],["IRR","UM.FS"],["IRR","UM.RS"],["IRR","CM.EL"],["PLO"],["IRLN"]];const[me,mo]=V[s%9],meth=s%4===3?"EE":"ML";
 const d=me==="OR"?{ai:A,bi:B,ci:C,di:D}:me==="IRR"?{x1i:A,t1i:t1,x2i:C,t2i:t2}:me==="PLO"?{xi:A,mi:B}:{xi:A,ti:t1};const deg=1+(s%2);const pw=z=>Array.from({length:deg},(_,j)=>z**(j+1));
 const go=(M,X)=>cl(()=>M.rmaGlmm({measure:me,...(mo?{model:mo}:{}),method:meth,...d,mods:X}));
 const tn=Date.now();const c=go(L.new,x.map(z=>pw((z-10)/10)));const key=me+(mo??"")+meth+deg,q=cnt[key]??={n:0,bad:0,ms:0};q.n++;q.ms+=Date.now()-tn;const y=go(L.new,x.map(z=>pw(2000+z))),o=go(L.old,x.map(z=>pw((z-10)/10)));
 const sh=y.e??[y["QE.Wld"],y["QE.LRT"],y.QM,y.tau2,y.beta?.[deg]*10**deg,y.se?.[deg]*10**deg],ce=c.e??[c["QE.Wld"],c["QE.LRT"],c.QM,c.tau2,c.beta?.[deg],c.se?.[deg]],oo=o.e??[o["QE.Wld"],o["QE.LRT"],o.QM,o.tau2,o.beta?.[deg],o.se?.[deg]];
 const df=(a,b)=>typeof a==="string"||typeof b==="string"?a!==b:a.some((z,i)=>rel(z,b[i])>2e-3);
 if(df(sh,ce)){q.bad++;if((seen[key+"s"]=(seen[key+"s"]||0)+1)<2)console.log("SHIFT",s,key,"\n  c ",JSON.stringify(ce),"\n  yr",JSON.stringify(sh))}
 if(df(oo,ce)){q.bad++;if((seen[key+"o"]=(seen[key+"o"]||0)+1)<2)console.log("OLD",s,key,"\n  new",JSON.stringify(ce),"ll",c["fit.stats"]?.ll,"\n  old",JSON.stringify(oo),o["fit.stats"]?.ll)}
}console.log(cnt,"last",s)
