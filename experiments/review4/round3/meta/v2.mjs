import*as R from"./ref.mjs";if(process.argv.length<4)throw 1;const m=await import("../lib/new.mjs"),mid=await import("../lib/mid.mjs");m.setWarningHandler?.(()=>{});mid.setWarningHandler?.(()=>{});
const chol=A=>{const n=A.length,L=A.map(r=>r.map(()=>0));for(let i=0;i<n;i++)for(let j=0;j<=i;j++){let s=A[i][j];for(let q=0;q<j;q++)s-=L[i][q]*L[j][q];if(i===j){if(!(s>1e-13))return null;L[i][i]=Math.sqrt(s)}else L[i][j]=s/L[j][j]}return L};
const fs=(L,b)=>{const z=[];for(let i=0;i<b.length;i++){let s=b[i];for(let j=0;j<i;j++)s-=L[i][j]*z[j];z.push(s/L[i][i])}return z};
const T0=Date.now(),cnt={},lim=+process.argv[3]*1000;let s;const structs=process.argv[4]?process.argv[4].split(","):["ML2","CS","HCS","UN","DIAG","AR","HAR","CAR","ID","CS+s"];
for(s=+process.argv[2];Date.now()-T0<lim;s++){const r=R.rng(s*611953);const st=structs[s%structs.length],J=st==="UN"?2+(r()<.6):st==="DIAG"?3:2+Math.floor(r()*2),N=5+Math.floor(r()*5);
 const id=[],inn=[],v=[],y=[],t=[];const tr=.3*r()*3,rh=2*r()-1,sc=[.2,1,3].map(q=>q*(r()<.5?1:.3));
 for(let i=0;i<N;i++){const a=R.norm(r);for(let j=0;j<J;j++){if(r()<.12)continue;id.push("i"+i);inn.push(j);t.push(j*1.5);const vv=.02+.2*r();v.push(vv);y.push(.3+sc[j]*tr*(Math.sqrt(Math.abs(rh))*a+Math.sqrt(1-Math.abs(rh))*R.norm(r))+Math.sqrt(vv)*R.norm(r))}}
 const k=y.length;if(k<J+4||new Set(inn).size<J)continue;const REML=r()<.6;const data={id,inn:inn.map(j=>"L"+j),t,obs:y.map((_,i)=>"o"+i)};
 const opt=st==="ML2"?{random:["~ 1 | id","~ 1 | obs"]}:st==="CS+s"?{random:["~ inn | id","~ 1 | obs"],struct:"HCS"}:{random:st==="CAR"?"~ t | id":"~ inn | id",struct:st};
 let f;try{f=m.rmaMv(y,v,{...opt,data,method:REML?"REML":"ML"})}catch(e){(cnt[st]??={})["fit "+e.message.slice(0,40)]=1;continue}
 const comps=["sigma2","tau2","rho"].flatMap(g=>f[g].map((e,i)=>[g,i,e]));
 // V from comps
 const ll=th=>{const c={sigma2:[],tau2:[],rho:[]};comps.forEach(([g,i],q)=>c[g][i]=th[q]);if(c.sigma2.some(z=>z<0)||c.tau2.some(z=>z<0)||c.rho.some(z=>z<(st==="CAR"?0:-1)||z>1))return-1e9;
  const tau=j=>Math.sqrt(c.tau2.length>1?c.tau2[j]:c.tau2[0]??0);const cor=(a,b,i,j)=>a===b&&st!=="CAR"?1:st==="DIAG"||st==="ID"?0:st==="AR"||st==="HAR"?(a===b?1:c.rho[0]**Math.abs(a-b)):st==="CAR"?(t[i]===t[j]?1:c.rho[0]**Math.abs(t[i]-t[j])):st==="UN"?c.rho[J===2?0:a+b-1]:c.rho[0];
  if(st==="UN"&&J===3){const[q1,q2,q3]=c.rho;if(1+2*q1*q2*q3-q1*q1-q2*q2-q3*q3<-1e-7)return-1e9}if((st==="CS"||st==="HCS"||st==="CS+s")&&J===3&&c.rho[0]<-.5)return-1e9;
  const M=y.map((_,i)=>y.map((_,j)=>{let z=i===j?v[i]:0;if(st==="ML2"){if(id[i]===id[j])z+=c.sigma2[0];if(i===j)z+=c.sigma2[1]}else{if(id[i]===id[j])z+=tau(inn[i])*tau(inn[j])*cor(inn[i],inn[j],i,j);if(st==="CS+s"&&i===j)z+=c.sigma2[0]}return z}));
  const L=chol(M);if(!L)return-1e9;const a=fs(L,y.map(()=>1)),b=fs(L,y);const aa=a.reduce((q,z)=>q+z*z,0),ab=a.reduce((q,z,i)=>q+z*b[i],0),bb=b.reduce((q,z)=>q+z*z,0);return-L.reduce((q,z,i)=>q+Math.log(z[i]),0)-.5*(bb-ab*ab/aa)-(REML?.5*Math.log(aa):0)};
 const est=comps.map(z=>z[2]);const l0=ll(est);const prof=(q,x)=>{const fr=comps.map((_,i)=>i).filter(i=>i!==q);if(!fr.length)return ll([x]);const full=w=>{const th=est.slice();th[q]=x;fr.forEach((i,a)=>th[i]=comps[i][0]==="rho"?(st==="CAR"?(1+Math.sin(w[a]))/2:Math.sin(w[a])):w[a]**2);if(st==="UN"&&J===3&&comps[q][0]==="rho"){const P=[[0,1],[0,2],[1,2]],i0=q-3;const[A,B]=P[i0],C=3-A-B;const ix=(a,b)=>3+(a+b-1);const wa=fr.map((i,a)=>[i,w[a]]).filter(([i])=>i>=3).map(z=>z[1]);const u=Math.sin(wa[0]);th[ix(A,C)]=u;th[ix(B,C)]=x*u+Math.sin(wa[1])*Math.sqrt(Math.max(0,(1-x*x)*(1-u*u)))}return th};
  let best=-1e9;const nv=fr.length;for(let a=0;a<(nv===1?8:nv===2?14:26);a++){const w0=fr.map((i)=>comps[i][0]==="rho"?(a===0?Math.asin(Math.max(-1,Math.min(1,st==="CAR"?2*est[i]-1:est[i]))):(r()*2-1)*1.5):(a===0?Math.sqrt(est[i])+.01:a%3===1?Math.exp(r()*8-3):r()*r()*3));let o={x:w0};for(let z=0;z<2;z++)o=R.nm(w=>-ll(full(w)),o.x,fr.map(()=>.3),300);best=Math.max(best,-o.f)}return best};
 const c=cnt[st]??={n:0,comp:0,bad:0};c.n++;
 let gl=-1e9;{for(let q=0;q<1;q++){gl=prof(0,est[0])}if(gl>l0+1e-5){c.bad++;console.log("FITLOW",s,st,"k",k,gl-l0,est);continue}}
 const crit=1.920729410347062;const ql=Math.floor(r()*comps.length);
 {const[g,i,e]=comps[ql];c.comp++;const T=Date.now();let ci;try{ci=m.confintRmaMv(f,{[g]:i+1}).random[0]}catch(x){c.bad++;console.log("ERR",s,st,g,x.message);continue}const dt=Date.now()-T;if(dt>8000)console.log("SLOW",s,st,g,dt);
  const lo=g==="rho"&&st!=="CAR"?-1:0;for(const[side,b]of[["lb",ci["ci.lb"]],["ub",ci["ci.ub"]]]){if(b===Infinity){const p=prof(ql,1e4)-l0;if(p<-crit-1e-3){c.bad++;console.log("INF?",s,st,g,p)}continue}
   const p=prof(ql,b)-l0;const bound=(side==="lb"&&b===lo)||(side==="ub"&&g==="rho"&&b===1);const ok=bound?p>-crit-1e-3||(b===e):Math.abs(p+crit)<2e-3;
   if(!ok){c.bad++;let mc;try{mc=mid.confintRmaMv(mid.rmaMv(y,v,{...opt,data,method:REML?"REML":"ML"}),{[g]:i+1}).random[0]}catch(x){mc=x.message}console.log("LIMIT",s,st,"k",k,"J",J,REML,g,i+1,"est",e,side,b,"own profile",p,"mid",mc["ci.lb"],mc["ci.ub"])}}
  const pr=m.profileRmaMv(f,{[g]:i+1,steps:4});pr.x.forEach((x,z)=>{const p=prof(ql,x)-l0,q=pr.ll[z]-pr.llMax;if((Number.isNaN(q)&&p>-1e6)||Math.abs(p-q)>1e-4*Math.max(1,Math.abs(p))){c.bad++;console.log(p>q||Number.isNaN(q)?"PROF-LIB-LOW":"prof-own-low",s,st,"J",J,g,i+1,"x",x,"lib",q,"own",p,"mid",(()=>{try{const g0=mid.rmaMv(y,v,{...opt,data,method:REML?"REML":"ML"}),h=mid.profileRmaMv(g0,{[g]:i+1,steps:[x,x]});return h.ll[0]-h.llMax}catch(e){return e.message}})())}})}}
console.log(cnt,"last",s,Date.now()-T0)
