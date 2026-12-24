import*as R from"./ref.mjs";const m=await import("../lib/new.mjs");m.setWarningHandler?.(()=>{});
if(process.argv.length!==5||!Number.isFinite(+process.argv[2]))throw Error("args");const T0=Date.now(),seed0=+process.argv[2],mode=process.argv[3],lim=+(process.argv[4]||50);let cnt={fit:0,errOK:0,bad:0};
let lastS;for(let s=seed0;Date.now()-T0<lim*1000;s++){lastS=s;const r=R.rng(s*7919);const k=3+Math.floor(r()*(mode==="rare"?6:12)),p=r()<.5?1:2;
 const tau=[0,0,.5,1,2,3,5][Math.floor(r()*7)],mu=(r()-.5)*4,sl=(r()-.5)*2,base=mode==="rare"?-4-2*r():-3+3*r();const nmax=mode==="big"?1500:mode==="rare"?60:80;
 const xt=Math.floor(r()*3),A=[],B=[],C=[],D=[],x=[];
 for(let i=0;i<k;i++){const n1=5+Math.floor(r()*(nmax-5)),n2=5+Math.floor(r()*(nmax-5));const xi=xt===0?+(r()<.5):xt===1?R.norm(r):Math.floor(r()*5);const pl=v=>1/(1+Math.exp(-v)),al=base+R.norm(r)*.5;
  const a=R.binom(r,n1,pl(al+mu+sl*xi+tau*R.norm(r))),c=R.binom(r,n2,pl(al));A.push(a);B.push(n1-a);C.push(c);D.push(n2-c);x.push(xi)}
 const keep=A.map((_,i)=>i).filter(i=>A[i]+C[i]>0&&B[i]+D[i]>0);if(keep.length<=p)continue;
 if(p===2&&new Set(keep.map(i=>x[i])).size<2)continue;
 const T=keep.map(i=>R.table(A[i],B[i],C[i],D[i])),X=keep.map(i=>p===2?[1,x[i]]:[1]);const sep=R.separated(T,X);const ll=R.LL(T,X);
 const t1=Date.now();let f,e;try{f=m.rmaGlmm({measure:"OR",model:"CM.EL",ai:A,bi:B,ci:C,di:D,...(p===2?{mods:x}:{})})}catch(q){e=q.message}const dt=Date.now()-t1;
 const tag=`s=${s} k=${k} p=${p} tau=${tau} ${dt}ms`;if(dt>4000)console.log("SLOW",tag,f?.tau2);
 const allEnd=T.every(t=>t.end!==0);
 if(e){if(sep){cnt.errOK++;continue}
  if(!allEnd){cnt.bad++;console.log("ERR",tag,e.slice(0,120));continue}
  // no finite maximum? search
  let best=-Infinity,at;const val=[];for(const tt of[0,.1,.3,.5,.7,1,1.5,2,3,5,8,12,20,40,60]){const o=R.nm(b=>-ll(b,tt),Array(p).fill(0),Array(p).fill(1+tt));val.push(-o.f);if(-o.f>best){best=-o.f;at=tt}}
  if(at!==60&&best>val.at(-1)+1e-7){cnt.bad++;console.log("ERR-finite-exists",tag,at,best,val.at(-1),e.slice(0,60))}else cnt.errOK++;continue}
 if(sep){cnt.bad++;console.log("FIT-sep",tag,sep,f.beta,f.se);continue}
 cnt.fit++;const st=Math.sqrt(f.tau2),my=ll(f.beta,st);let msg=[];
 if(Math.abs(my-f["fit.stats"].ll)>1e-6*Math.max(1,Math.abs(my)))msg.push(`ll ${f["fit.stats"].ll} ref ${my}`);
 let best=my,bx=[...f.beta,st];const g=v=>Math.abs(v[p])>60||v.slice(0,p).some(z=>Math.abs(z)>300)?1e9:-ll(v.slice(0,p),Math.abs(v[p]));
 for(const s0 of[[...f.beta,st],[...Array(p).fill(0),.5],[...Array(p).fill(0),4]]){const o=R.nm(g,s0,Array(p+1).fill(.3+st/3),250);if(-o.f>best){best=-o.f;bx=o.x}}
 if(best>my+1e-6)msg.push(`higher ${best-my} at ${bx} vs ${f.beta},${st}`);
 const small=f.tau2<1e-4;const q0=small?f.beta:[...f.beta,f.tau2];const hh=q0.map((v,j)=>j===p?Math.min(.02*v,.05*v):1e-2*Math.min(1,f.se[j]));
 try{const V=R.inv(R.hess(v=>-ll(v.slice(0,p),small?st:Math.sqrt(v[p])),q0,hh));for(let j=0;j<p;j++){const se=Math.sqrt(V[j][j]);if(!(Math.abs(se/f.se[j]-1)<1e-3))msg.push(`se${j} ${f.se[j]} ref ${se} tau2=${f.tau2}`)}}catch(q){msg.push(q.message)}
 if(msg.length){cnt.bad++;console.log(tag,msg.join(" | "))}}
console.log(cnt,"last seed",lastS)
