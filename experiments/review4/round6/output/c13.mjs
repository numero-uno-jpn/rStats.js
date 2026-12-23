const L={};for(const k of ["new"]){L[k]=await import("../lib/new.mjs");L[k].setWarningHandler?.(()=>{})}
const seed0=+process.argv[2]||1,N=+process.argv[3]||300;
let s=seed0*7919+3;const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307*u());
const pick=a=>a[Math.floor(u()*a.length)];
const meds=[["I(M - pre)",r=>r.M-r.pre],["I(pre - M)",r=>r.pre-r.M],["I((M + pre)/2)",r=>(r.M+r.pre)/2],["I(M/P)",r=>r.M/r.P],["log(P/Q)",r=>Math.log(r.P/r.Q)],["I(M * P)",r=>r.M*r.P],["I(M - pre - C)",r=>r.M-r.pre-r.C],["log(P)",r=>Math.log(r.P)],["I(M - X)",r=>r.M-r.X],["I(M * (1 + X))",r=>r.M*(1+r.X)],["I(100 * (M - pre)/P)",r=>100*(r.M-r.pre)/r.P],["I(P/(Q/2)^2)",r=>r.P/(r.Q/2)**2]];
const covs=["pre","M","C","G","P","Q","log(P)","log(Q)","log(W)","I(C - pre)","I(C - M)","I(X + C)","I(exp(C) - M)","I(M + pre)","I(pre^2)","poly(C, 2)","I(C * pre)","scale(pre)","G*C","I(W > 5)","factor(K)","I(M + C)","I(Q^2)","I(M^2)","I(1/Q)","M*C","G*M","sqrt(P)","exp(pre)","pre*C","ns3"].filter(x=>x!="ns3");

const JS={log:Math.log,exp:Math.exp,sqrt:Math.sqrt,I:x=>x};
function movable(m,covs,d,n){const vars=["X","M","pre","C","W","P","Q"];const ex=[];for(const t of covs){if(/factor|I\(W > 5\)/.test(t)||t==="G")continue;if(/^poly|^scale/.test(t))ex.push(/C/.test(t)?"C":"pre");else if(/^offset/.test(t))ex.push(t.slice(7,-1));else if(/^[A-Za-z]+[*:][A-Za-z]+$/.test(t)){const [a,b]=t.split(/[*:]/);if(t.includes("*")){for(const q of [a,b])if(q!=="G")ex.push(q)}ex.push([a,b].filter(q=>q!=="G").join("*"))}else ex.push(t)}
 const js=e=>Function(...vars,"log","exp","sqrt","I","return "+e.replace(/\^/g,"**"));const F=[m,...ex].map(js);
 let all=true;for(let i=0;i<8;i++){const p=vars.map(v=>d[v][i]);const g=F.map(f=>vars.map((_,k)=>{const a=p.slice(),b=p.slice(),h=1e-5*Math.max(1,Math.abs(p[k]));a[k]+=h;b[k]-=h;return (f(...a,Math.log,Math.exp,Math.sqrt,x=>x)-f(...b,Math.log,Math.exp,Math.sqrt,x=>x))/2/h}));
  const B=[];const red=v=>{let r=v.slice();for(let q=0;q<2;q++)for(const b of B){const t=b.reduce((s,x,k)=>s+x*r[k],0);r=r.map((x,k)=>x-t*b[k])}return r};const L2=v=>Math.sqrt(v.reduce((s,x)=>s+x*x,0));
  for(const v of g.slice(1)){const l0=L2(v);if(l0<1e-9)continue;const r=red(v.map(x=>x/l0)),l1=L2(r);if(l1>1e-5)B.push(r.map(x=>x/l1))}
  if(L2(red(g[0].map(x=>x/L2(g[0]))))<1e-4)all=false}
 return all}
const mod=q=>({a:q.indirectLow.estimate,sa:q.indirectHigh.estimate,b:q.directLow.estimate,sb:q.directHigh.estimate,se:q.index.estimate,p:q.totalHigh.estimate});const stat={};const seen=new Map();
const tr=f=>{try{return f()}catch(e){return "E:"+e.message}};
const cl=(a,b,t=1e-7)=>Math.abs(a-b)<=t*Math.max(Math.abs(a),Math.abs(b),1e-9);
for(let it=0;it<N;it++){
 const n=60,d={X:[],pre:[],M:[],C:[],W:[],P:[],Q:[],G:[],K:[],Y:[],w:[]};const bin=u()<.6;
 for(let i=0;i<n;i++){const X=bin?i%2:z(),pre=z(),C=z()+.3*pre,W=Math.exp(1+.5*z()),P=Math.exp(.3*z()+.2*X),Q=Math.exp(.3*z()+.3),G="abc"[Math.floor(u()*3)],K=Math.floor(u()*3)+1,M=.5*X+.6*pre+.3*C+z();const Y=.3*X+.5*M+.2*pre+C*.1+P+z();for(const [k,v] of Object.entries({X,pre,M,C,W,P,Q,G,K,Y,w:Math.ceil(3*u())}))d[k].push(v)}
 const [m,f]=pick(meds);d.mm=d.X.map((_,i)=>f(Object.fromEntries(Object.keys(d).map(k=>[k,d[k][i]]))));
 const set=()=>[...new Set(Array.from({length:Math.floor(u()*4)},()=>pick(covs)))].filter(c=>c!==m);
 const same=u()<.5,cy=set(),cm=same?cy:set();
 const sh=a=>a.map(x=>[u(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
 const ty=sh(["X",m,"W",...cy]),tm=sh(["X","W",...cm]);
 const opt=u()<.3?{weights:d.w}:{};
 const l=L.new;const R=x=>x.map(t=>t===m?"mm":t===m+":W"?"mm:W":t);
 for(const t of [["X:W",.4,0],["@:W",.4,1],["X:W",.4,1]])if(u()<t[1]){(t[2]?ty:tm).push(t[0]==="@:W"?m+":W":t[0])}; const FM=m+" ~ "+tm.join(" + "),FY="Y ~ "+ty.join(" + ");
 const mM=l.lm(FM,d,opt),mY=l.lm(FY,d,opt),nM=l.lm("mm ~ "+tm.join(" + "),d,opt),nY=l.lm("Y ~ "+R(ty).join(" + "),d,opt),tot=l.lm("Y ~ "+tm.join(" + "),d,opt);
 const g=tr(()=>mod(l.moderatedMediation(mM,mY,d,{treat:"X",mediator:m,moderator:"W",nmc:3}))),h=tr(()=>mod(l.moderatedMediation(nM,nY,d,{treat:"X",mediator:"mm",moderator:"W",nmc:3})));
 const g2=tr(()=>l.mediationMonteCarlo(mM,mY,{treat:"X",mediator:m,nmc:10})),h2=tr(()=>l.mediationMonteCarlo(nM,nY,{treat:"X",mediator:"mm",nmc:10}));
 let k;
 if(typeof g==="string")k=typeof h==="string"?"bothE":"E"; else k=typeof h==="string"?"onlyColE":["a","sa","b","sb","se","p"].every(q=>cl(g[q],h[q]))?"ok":"DIFF";
 if(k==="ok"){ if(typeof g2==="string")k=typeof h2==="string"?"ok-bothMCE":"MC-E";else if(typeof h2==="string")k="MConlycolE";else if(!cl(g2.direct.estimate,h2.direct.estimate,1e-6)||!cl(g2.direct.ci[0]*0+g2.indirect.estimate,h2.indirect.estimate))k="MCDIFF";else if(same&&!cl(g2.total.estimate,tot.coefficients[tot.coefNames.indexOf("X")],1e-6))k="TOTDIFF"}
 if(k==="E")k=movable(m,["X",...cy,...cm],d,n)?"E-MOVABLE":"E-fixed";if(k==="E-fixed")k="ok-Efixed";else if(k==="ok"&&!same&&!movable(m,["X",...cy,...cm],d,n))k="ACCEPT-FIXED"; const key=k+(same?" same":" diff");stat[key]=(stat[key]||0)+1;
 if(!k.startsWith("ok")||process.argv[4]){const e=(typeof g==="string"?g:typeof g2==="string"?g2:"").replace(/besides.*/,"").slice(0,230);console.log(key,"|",FM,"|",FY,"|",e, typeof g!=="string"&&k==="DIFF"?[g.a,h.a,g.b,h.b,g.p,h.p]:"",typeof h==="string"?"COL:"+h.slice(0,120):"",k==="MCDIFF"?[g2.direct.estimate,h2.direct.estimate]:"")}
}
console.log(stat);
