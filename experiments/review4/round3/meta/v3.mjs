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

 const [g,i,e]=comps[+process.argv[6]];const ql=comps.findIndex(c=>c[0]===g&&c[1]===i);const meth=REML?"REML":"ML";const old=await import("../lib/old.mjs");old.setWarningHandler?.(()=>{});
 const det=h=>{const[a,b,c]=h.rho;return 1+2*a*b*c-a*a-b*b-c*c};
 console.log("== seed",s,g,i+1,"k",k,meth,"est",e,"tau2",f.tau2,"rho",f.rho,"det",det(f));
 for(const[n,L]of[["old",old],["mid",mid],["new",m]]){const g0=L.rmaMv(y,v,{...opt,data,method:meth});const c=L.confintRmaMv(g0,{[g]:i+1}).random[0];console.log(n,"llMax",g0["fit.stats"][meth].ll,"ci",c["ci.lb"],c["ci.ub"])}
 // own best with arguments
 const own=(x,n=60)=>{const fr=comps.map((_,q)=>q).filter(q=>q!==ql);let B={f:1e9};const rhoT=g==="rho";const P=[[0,1],[0,2],[1,2]];const ix=(a,b)=>3+(a+b-1);
  const full=w=>{const th=Array(6).fill(0);if(rhoT){for(let q=0;q<3;q++)th[q]=w[q]**2;th[ql]=x;const[A,Bb]=P[i],C=3-A-Bb,u=Math.sin(w[3]);th[ix(A,C)]=u;th[ix(Bb,C)]=x*u+Math.sin(w[4])*Math.sqrt(Math.max(0,(1-x*x)*(1-u*u)))}else{let z=0;for(let q=0;q<3;q++)th[q]=q===ql?x:w[z++]**2;const a=Math.sin(w[2]),b=Math.sin(w[3]);th[3]=a;th[4]=b;th[5]=a*b+Math.sin(w[4])*Math.sqrt((1-a*a)*(1-b*b))}return th};
  for(let a=0;a<n;a++){let w=Array.from({length:5},(_,q)=>q<(rhoT?3:2)?Math.exp(r()*4-3):(r()*2-1)*1.57),o={x:w};for(let z=0;z<3;z++)o=R.nm(w=>-ll(full(w)),o.x,w.map(()=>.3),500);if(o.f<B.f)B={f:o.f,th:full(o.x)}}return B};
 const at=(th)=>{const h=m.rmaMv(y,v,{...opt,data,method:meth,tau2:th.slice(0,3),rho:th.slice(3)});return h["fit.stats"][meth].ll};
 const llm=f["fit.stats"][meth].ll;const cc=m.confintRmaMv(f,{[g]:i+1}).random[0];
 for(const x of[cc["ci.lb"],cc["ci.ub"],...(process.argv[5]?process.argv[5].split(",").map(Number):[])]){const o=own(x);const sh=o.th.map((z,q)=>q>=3&&q!==ql?z*(1-1e-9):z);let L;try{L=at(sh)-llm}catch(e){L=e.message}
  let h,q;try{const vec=[null,null,null];vec[i]=x;h=m.rmaMv(y,v,{...opt,data,method:meth,[g]:vec});q=`refit ll-max ${h["fit.stats"][meth].ll-llm} tau2 ${h.tau2} rho ${h.rho} det ${det(h)}`}catch(e){q=e.message}const pr=m.profileRmaMv(f,{[g]:i+1,steps:[x,x]});
  console.log("x",x,"profileRmaMv",pr.ll[0]-pr.llMax,"| own best",-o.f-l0ref(),"at",o.th.map(z=>+z.toPrecision(6)).join(),"-> library ll with these fixed, less llMax:",L,"|",q)}
 function l0ref(){return ll(comps.map(z=>z[2]))}
 console.log("DATA",JSON.stringify({y:y.map(z=>+z.toFixed(4)),v:v.map(z=>+z.toFixed(4)),id,inn}));break}
