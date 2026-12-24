const L={};for(const k of ["old","mid","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
let s=9;const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307*u());
const n=60,d={X:[],M:[],pre:[],C:[],Y:[],G:[],w:[],h:[],T:[]};
for(let i=0;i<n;i++){const X=z(),pre=50+5*z(),C=z(),G=u()<.5?"a":"b",T=u()<.5?0:1;const M=pre*.7+2*X+3*T+3*z()+10;d.X.push(X);d.pre.push(pre);d.C.push(C);d.G.push(G);d.T.push(T);d.M.push(M);d.w.push(70+10*z()+3*X);d.h.push(1.7+.1*z());d.Y.push(.5*M-.3*pre+X+C+T+z()+(G=="a"?1:0))}
d.H=d.G.map(()=>u()<.5?0:1);d.b01=d.M.map(v=>v>50?1:0);d.L=d.G.map(()=>["p","q","r"][Math.floor(3*u())]);
const show=(treat,med,covM,covY,off="")=>{const fm=`${med} ~ ${[treat,...covM].join(" + ")}`,fy=`Y ~ ${[treat,med,...covY].join(" + ")}`+off,ft=`Y ~ ${[treat,...covM].join(" + ")}`;console.log("\n"+fm+"   |   "+fy);
for(const k in L){const N=L[k];let o=k+": ";try{const m=N.lm(fm,d),y=N.lm(fy,d);const names=Object.fromEntries((y.coefNames??y.names).map((v,i)=>[v,+y.coefficients[i].toFixed(4)]));if(k==="new")console.log(" coefs",JSON.stringify(names),"total",N.lm(ft,d).coefficients[1].toFixed(4));
 try{const r=N.sobelTest(m,y,{treat,mediator:med});o+=`a ${r.a.toFixed(4)} b ${r.b.toFixed(4)} ab ${(r.a*r.b).toFixed(4)}`}catch(e){o+="sobel: "+e.message.slice(0,170)}
 try{N.setSeed(1);const r=N.mediationMonteCarlo(m,y,{treat,mediator:med,nmc:2000});o+=" | MC "+JSON.stringify(r,(kk,v)=>Array.isArray(v)&&v.length>5?undefined:typeof v==="number"?+v.toFixed(4):v).slice(0,330)}catch(e){o+=" | MC "+e.message.slice(0,120)}}catch(e){o+=e.message.slice(0,200)}console.log(o)}};
const N=L.new;s=+process.argv[2]||123;
const pool=["C","pre","G","T","L","H","w","I(C - M)","I(M - pre)","I(M/2)","I(M + C)","scale(M)","log(M)","poly(M, 2)","I(M*C)","M:G","I(C^2)","I(M > 50)","I(M^2 - C)","I((M - C)^2)","factor(T)","T:G","I(M - pre + C)","log(w)","C:G","I(M*T)","M:T","I(M - mean(M))","I(M - mean(M)):G","sqrt(M)","I(pre*M)","w:C","I(M/w)","exp(C)","L:M","G:L","I(G == \"a\")","M:I(G == \"a\")","as.numeric(T)","I(2*M - 2*C)","pre:M"];
const ex={M:"M"};let cnt={ok:0,ref:0,wrong:0,falseRef:0,missed:0,fiterr:0,fnl:0};const T0=Date.now();const out={};
d.M2=d.M;const base=d;
while(Date.now()-T0<50000){const k=1+Math.floor(u()*4);const t=["X","M"];for(let i=0;i<k;i++)t.push(pool[Math.floor(u()*pool.length)]);for(let i=t.length-1;i>0;i--){const j=Math.floor(u()*(i+1));[t[i],t[j]]=[t[j],t[i]]}
 const f="Y ~ "+[...new Set(t)].join(" + ");let data=d;if(u()<.3){data={...d,C:d.C.map((v,i)=>i%7==0?null:v)}}
 let y,m,opt=u()<.3?{weights:d.h}:{};try{m=N.lm("M ~ X",data);y=N.lm(f,data,opt)}catch(e){cnt.fiterr++;out["fit:"+e.message.slice(0,80)]??=f;continue}
 const jm=(y.coefNames??Object.keys(y.coefficients)).indexOf("M");
 let truth;try{const rows=data.C.map((v,i)=>i).filter(i=>data.C[i]!==null);const sub=Object.fromEntries(Object.entries(data).map(([q,v])=>[q,rows.map(i=>v[i])]));
  const p=(h)=>{const r=N.predictLm?N.predictLm(y,{...sub,M:sub.M.map(v=>v+h)}):N.predict(y,{...sub,M:sub.M.map(v=>v+h)});return Array.from(r.fit??r)};
  const p0=p(0),d1=p(1).map((v,i)=>v-p0[i]),d2=p(-2).map((v,i)=>v-p0[i]);const sp=Math.max(...d1)-Math.min(...d1);
  const lin=sp<1e-6&&d2.every((v,i)=>Math.abs(v+2*d1[i])<1e-6);
  // function of M alone? same change for same M: set all M equal per grid
  let alone=true;for(const g of [45,48,52]){const q=v=>{const r=N.predict?N.predict(y,{...sub,M:sub.M.map(()=>v)}):N.predictLm(y,{...sub,M:sub.M.map(()=>v)});return Array.from(r.fit??r)};const a=q(g),b=q(g+3).map((v,i)=>v-a[i]);if(Math.max(...b)-Math.min(...b)>1e-6)alone=false}
  truth={lin,alone,b:d1[0]}}catch(e){cnt.fiterr++;out["pred:"+e.message.slice(0,80)]??=f;continue}
 let r;try{r=N.sobelTest(m,y,{treat:"X",mediator:"M"})}catch(e){r={err:e.message}}
 if(r.err){if(truth.alone&&truth.lin){cnt.falseRef++;out["FR "+r.err.slice(0,130)]??=f+" b="+truth.b}else cnt.ref++;continue}
 if(!truth.alone){cnt.missed++;out["MISSED "+f]="b="+r.b;continue}
 if(!truth.lin){cnt.fnl++;continue}
 if(Math.abs(r.b-truth.b)>1e-6*Math.max(1,Math.abs(truth.b))){cnt.wrong++;out["WRONG "+f]=r.b+" vs "+truth.b}else cnt.ok++}
console.log(cnt);for(const k of Object.entries(out).slice(0,40))console.log(k.join("  <=  "));
