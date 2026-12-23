import*as R from"./ref.mjs";const m=await import("../lib/new.mjs"),old=await import("../lib/old.mjs");m.setWarningHandler?.(()=>{});old.setWarningHandler?.(()=>{});const T0=Date.now();const cnt={};let s;const lm=process.argv[3]==="lmer";
for(s=+process.argv[2];Date.now()-T0<48000;s++){const r=R.rng(s*4441);const n=lm?80:70,na=8,nb=5;const ua=Array.from({length:na},()=>R.norm(r)*.8),va=ua.map(()=>.3*R.norm(r)),ub=Array.from({length:nb},()=>.5*R.norm(r));const D={y:[],x:[],w:[],a:[],b:[],off:[]};
 for(let i=0;i<n;i++){const A=i%na,B=Math.floor(r()*nb),x=Math.round(r()*40-20)/10,w=R.norm(r);const e=.2+.4*x+.3*w+ua[A]+va[A]*x+ub[B];D.x.push(x);D.w.push(w);D.a.push("a"+A);D.b.push("b"+B);D.off.push(r()*.5);D.y.push(lm?e+R.norm(r)*.7:+(r()<1/(1+Math.exp(-e))))}
 const fm=["y ~ x + w + (x | a)","y ~ x + (x | a) + (1 | b)","y ~ x * w + (1 | a)","y ~ x + w + (1 | a) + (1 | b)"][s%4];const parm=lm?undefined:s%4===1?["x",".sig02",".sig04"]:undefined;
 const go=(L,sh,u=1)=>{const d={...D,x:D.x.map(z=>(z+sh)*u)};const f=lm?L.lmer(fm,d):L.glmer(fm,d,{family:"binomial",offset:"off"});const t=Date.now();const c=L[lm?"confintLmer":"confintGlmer"](f,parm?{parm}:{});c.ms=Date.now()-t;return c};
 const k=cnt[fm]??={n:0,bad:0,ms:0,msf:0};let a,b,o;try{a=go(m,0)}catch(e){console.log("ERR",s,fm,e.message);if(/parm/.test(e.message))break;continue}try{b=go(m,300)}catch(e){console.log("ERR300",s,fm,e.message);continue}
 k.n++;k.ms+=a.ms;k.msf+=b.ms;if(lm)try{o=go(old,0)}catch{}
 a.names.forEach((nm,i)=>{const isInt=nm==="(Intercept)"||nm==="w"&&fm.includes("*")||(fm.includes("(x | a)")&&(nm===".sig01"||nm===".sig02"&&lm===null));for(const sd of["lower","upper"]){const p=a[sd][i],q=b[sd][i];if(!isInt&&Math.abs(p-q)>2e-3*Math.max(.05,Math.abs(p))&&!(fm.includes("(x | a)")&&Math.abs(p)<=1&&(nm===".sig03"))){k.bad++;console.log("SHIFT",s,fm,nm,sd,p,q)}
  if(o&&Math.abs(p-o[sd][i])>2e-3*Math.max(.05,Math.abs(p))){k.bad++;console.log("OLD",s,fm,nm,sd,p,o[sd][i])}}})}
console.log(cnt,"last",s)
