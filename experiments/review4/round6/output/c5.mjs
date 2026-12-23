const which=process.argv[4]||"./newp.mjs";const l=await import(which);l.setWarningHandler?.(()=>{});const old=await import("../lib/old.mjs");old.setWarningHandler?.(()=>{});
let s=(+process.argv[2]||1)*7919+3,N=+process.argv[3]||300;const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307*u());
const pick=a=>a[Math.floor(u()*a.length)];
const meds=["M","M","M","I(M - X)","I(M - pre)","I(M - 0.5 * X)","I(M * P)","m.v"];
const covs=["pre","M","C","W","G","log(P)","I(C - M)","I(2 * M + pre)","I(M + X)","I(X + C)","I(C - X)","offset(0.3 * M)","offset(I(C - M))","offset(C)","offset(0.2 * X)","offset(I(M - X))","I(M - pre)","I(C * pre)","log(W)","G*C","I(M/2)","offset(I(M*C))","I(X * C)","factor(K)","C*W","offset(M)","I(exp(C) - M)","I(M * (1 + C) - M * C)","I(C - X + M)"];
const stat={};
const tr=f=>{try{return f()}catch(e){return "E:"+e.message}};
const cl=(a,b,t=1e-6)=>Math.abs(a-b)<=t*Math.max(Math.abs(a),Math.abs(b),1e-6);
function inv(A){const n=A.length,B=A.map((r,i)=>[...r,...r.map((_,j)=>+(i===j))]);for(let i=0;i<n;i++){let p=i;for(let k=i;k<n;k++)if(Math.abs(B[k][i])>Math.abs(B[p][i]))p=k;[B[i],B[p]]=[B[p],B[i]];const q=B[i][i];B[i]=B[i].map(v=>v/q);for(let k=0;k<n;k++)if(k!==i){const f=B[k][i];B[k]=B[k].map((v,j)=>v-f*B[i][j])}}return B.map(r=>r.slice(n))}
for(let it=0;it<N;it++){
 const n=60,d={X:[],pre:[],M:[],C:[],W:[],P:[],G:[],K:[],Y:[],w:[],"m.v":[]};const bin=u()<.5;
 for(let i=0;i<n;i++){const X=bin?i%2:z(),pre=z(),C=z()+.3*pre,W=Math.exp(1+.5*z()),P=Math.exp(.3*z()+.2*X),G="abc"[Math.floor(u()*3)],K=Math.floor(u()*3)+1,M=.5*X+.6*pre+.3*C+z();const Y=.3*X+.5*M+.2*pre+C*.1+P+z();for(const [k,v] of Object.entries({X,pre,M,C,W,P,G,K,Y,"m.v":M+pre,w:Math.ceil(3*u())}))d[k].push(v)}
 const m=pick(meds),plain=m==="M"||m==="m.v";
 const kind=pick(["lm","lm","binomial","poisson"]);if(kind==="binomial")d.Y=d.Y.map(v=>+(v+z()>1));if(kind==="poisson")d.Y=d.Y.map(v=>Math.floor(Math.exp(v/3)*u()*2));
 const set=()=>[...new Set(Array.from({length:Math.floor(u()*4)},()=>pick(covs)))].filter(c=>c!==m);
 let cy=set().filter(c=>plain?c!=='I(X * C)':!(m==='I(M - X)'&&/I\(M - X\)|C - X \+ M/.test(c)));const cm=cy.filter(c=>!/M/.test(c)&&u()<.7);
 const sh=a=>a.map(x=>[u(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
 const ty=sh(["X",m,...cy]),tm=sh(["X",...cm.filter(c=>!/offset/.test(c))]);
 const miss=u()<.3;if(miss){d.pre[3]=null;d.C[7]=NaN;d.M[9]=null;d["m.v"][9]=null}
 const opt=u()<.3?{weights:d.w}:{};
 const fit=(L,f)=>kind==="lm"?L.lm(f,d,opt):L.glm(f,d,{family:kind,...opt});
 const FM=m+" ~ "+tm.join(" + "),FY="Y ~ "+ty.join(" + ");let mM,mY;
 try{mM=l.lm(FM,d,opt);mY=fit(l,FY)}catch(e){stat["fit:"+e.message.slice(0,40)]=1;continue}
 const med=m.replace(/`/g,"");const name=mY.coefNames.includes(m)?m:med;
 const g=tr(()=>l.sobelTest(mM,mY,{treat:"X",mediator:name}));
 const g2=tr(()=>l.mediationMonteCarlo(mM,mY,{treat:"X",mediator:name,nmc:4}));
 // oracle for plain mediator
 let k=typeof g==="string"?"E":"val",info="";
 if(plain){
  const rhs=ty.join(" + ");const co=Array.from(mY.coefficients),est=co.map((v,j)=>j).filter(j=>!Number.isNaN(co[j]));
  const rows=mY.rows??mY.model.rows;const sub=o=>Object.fromEntries(Object.entries(o).map(([q,v])=>[q,rows.map(i=>v[i])]));
  const off=o=>rows.map((_,r)=>ty.filter(t=>/^offset/.test(t)).reduce((a,t)=>a+Function("M","C","X","I","return "+t.slice(7,-1))(o.M[r],o.C[r],o.X[r],x=>x),0));
  const D0=sub(d),MM=o=>l.modelMatrix("~ "+rhs.split(" + ").filter(t=>!/^offset/.test(t)).join(" + "),o);
  const des=o=>{const q=MM("x" in o?o:o);return q.x??q.X??q.matrix??q.columns};
  let x0;try{x0=des(D0)}catch(e){console.log("mm",e.message);break}
  const shift=(v,h)=>{const o=des({...D0,[v]:D0[v].map(q=>q+h)});const of1=off({...D0,[v]:D0[v].map(q=>q+h)}),of0=off(D0);return o.map((r,i)=>[...r.map((q,j)=>(q-x0[i][j])/h),(of1[i]-of0[i])/h])};
  const W=kind==="lm"?rows.map(i=>opt.weights?d.w[i]:1):Array.from(mY.weights);
  if(x0.length!==W.length||x0[0].length!==co.length){stat["shape"]=(stat.shape||0)+1;continue}
  const XX=est.map(a=>est.map(b=>x0.reduce((t,r,i)=>t+W[i]*r[a]*r[b],0)));const V=inv(XX),s2=kind==="lm"?mY.sigma**2:1;
  const eff=v=>{const [d1,d2]=[shift(v,1),shift(v,-.7)];const row=r=>[...est.map(j=>r[j]),r.at(-1)];const lp=r=>est.reduce((t,j)=>t+r[j]*co[j],r.at(-1));
    const g0=row(d1[0]);const lin=[...d1,...d2].every(r=>row(r).every((q,j)=>Math.abs(q-g0[j])<1e-7));
    if(!lin)return {lin};return {lin,v:lp(d1[0]),se:Math.sqrt(s2*g0.slice(0,-1).reduce((t,a,i)=>t+a*g0.slice(0,-1).reduce((q,b,j)=>q+b*V[i][j],0),0))}};
  const B=eff(name),Cc=eff("X");
  if(k==="val"){k=!B.lin?"val-nonlin":cl(B.v,g.b)&&cl(B.se,g.sb,1e-4)?"ok":"DIFF";if(k!=="ok")info=[g.b,B.v,g.sb,B.se]}
  else k=B.lin?"E-lin":"E-nonlin";
  if(k==="ok"){if(typeof g2==="string")k=Cc.lin?"MCE-lin":"MCE-nonlin";else {k=!Cc.lin?"MC-nonlin":cl(Cc.v,g2.direct.estimate)?"ok":"MCDIFF";if(k==="MCDIFF")info=[g2.direct.estimate,Cc.v]}}
 }else{
  // numbers in a column
  if(k==="val"){const f=Function("M","X","pre","P","I","return "+m);d.mm=d.M.map((_,i)=>[d.M[i],d.X[i],d.pre[i]].some(q=>q===null)&&(/pre/.test(m)?d.pre[i]===null||d.M[i]===null:d.M[i]===null)?null:f(d.M[i],d.X[i],d.pre[i],d.P[i],x=>x));
   const R=x=>x.map(t=>t===m?"mm":t).join(" + ");const h=tr(()=>l.mediationMonteCarlo(l.lm("mm ~ "+R(tm),d,opt),fit(l,"Y ~ "+R(ty)),{treat:"X",mediator:"mm",nmc:4}));const h1=tr(()=>l.sobelTest(l.lm("mm ~ "+R(tm),d,opt),fit(l,"Y ~ "+R(ty)),{treat:"X",mediator:"mm"}));
   k=typeof h1==="string"?"colE":cl(h1.b,g.b)&&cl(h1.sb,g.sb)&&cl(h1.a,g.a)&&cl(h1.sa,g.sa)?"cok":"cDIFF";info=[g.b,h1.b];if(k==="cok"&&typeof g2!==typeof h)k="cMCE";else if(k==="cok"&&typeof g2!=="string"&&!cl(g2.direct.estimate,h.direct.estimate)){k="cMCDIFF";info=[g2.direct.estimate,h.direct.estimate]}
   if(k==="cMCE")info=typeof h==="string"?"COL "+h.slice(0,150):""}
  else k="cE";
 }
 stat[k]=(stat[k]||0)+1;
 if(!["ok","cok","E-nonlin","MCE-nonlin"].includes(k))console.log(k,"|",FM,"|",FY,kind,opt.weights?"w":"",miss?"na":"","|",(typeof g==="string"?g:typeof g2==="string"?g2:"").slice(0,170),info);
}
console.log(stat);
