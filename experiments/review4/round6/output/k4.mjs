import {profB,profZ} from "./inner.mjs";
const L={};for(const k of ["old","mid","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
let s=(+process.argv[2]||1)*7919+3;const N=+process.argv[3]||20,n=+process.argv[4]||60,mode=process.argv[5]||"scale";const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307*u());
const st={};let tn=0,tm=0,mx=0;const T0=performance.now();
for(let it=0;it<N&&performance.now()-T0<52000;it++){const K=3+Math.floor(u()*2),I=[...Array(n).keys()],d={x:I.map(()=>+z().toFixed(2)),g:I.map(i=>i%2),w:I.map(()=>+z().toFixed(2))};const be=z(),ze=z()*.7;
 let y=I.map(i=>be*d.x[i]+.5*d.g[i]+Math.exp(ze*d.g[i])*Math.log(1/u()-1));const c=[-1,.5,1.8].slice(0,K-1);y=y.map(v=>c.filter(q=>v>q).length);if(new Set(y).size<K)continue;d.y=y.map(v=>"L"+v);
 const link=u()<.4?"probit":"logit";const nom=mode==="nominal"||mode==="both",sc=mode!=="nominal";const sv=nom||u()<.4?"w":"g";const F=nom?"y ~ x + w":"y ~ x + g";
 const o={link,...(sc?{scale:"~ "+sv}:{}),...(nom?{nominal:"~ g"}:{})};let f,r,md;
 try{f=L.new.clm(F,d,o);let t=performance.now();r=L.new.clmConfint(f);t=performance.now()-t;tn+=t;mx=Math.max(mx,t);t=performance.now();try{md=L.mid.clmConfint(L.mid.clm(F,d,o))}catch(e){md={values:r.rows.map(()=>[e.message])}}tm+=performance.now()-t}catch(e){st["E"+e.message.slice(0,50)]=(st["E"+e.message.slice(0,50)]||0)+1;continue}
 const X=I.map(i=>nom?[d.x[i],d.w[i]]:[d.x[i],d.g[i]]);
 const D={y,X,s:sc?d[sv]:d.x.map(()=>0),g:nom?d.g:null},n0=-f.logLik,z2=3.841458820694124,q0=2;const co=f.coefficients.filter(v=>!Number.isNaN(v)&&v!==null),nt=nom?2*(K-1):K-1;
 const zs=sc?undefined:[0];const LR=(a,b)=>2*((a<2?profB(D,K,link,a,b,sc?Array.from({length:81},(_,i)=>-20+i*.5):[0]).v:profZ(D,K,link,b).v)-n0);
 // is the maximum attained: the sup over zeta beyond the fit
 const big=Math.max(...co.map(Math.abs));
 r.rows.forEach((lab,a)=>[0,1].forEach(q=>{const b=r.values[a][q],o0=md.values[a]?.[q];let key="ok",info="";
  if(Number.isFinite(b)){const lr=LR(a,b);if(Math.abs(lr-z2)>3e-3){key=lr<z2?"LOWER":"HIGHER";info=lr.toFixed(4);if(r.warnings.some(w=>/jumps/.test(w)&&w.includes(lab))){const e=1e-4*Math.max(1e-3,Math.abs(b))*(q?1:-1);info+=" in/out "+LR(a,b-e).toFixed(3)+"/"+LR(a,b+e).toFixed(3);key+="-jump"}}}
  else{key=String(b);const mle=co[nt+a];const w=r.warnings.filter(w=>w.includes("of "+lab+" ")&&w.includes(q?"upper":"lower"));key+=w.length?"":"-NOWARN";let hit;if(big<25){for(const h of [.3,1,2,3,5,8,13,20,40,100]){const v=LR(a,mle+(q?1:-1)*h);if(v>z2+.02&&v<1e6){hit=[mle+(q?1:-1)*h,v];break}}key+=hit?"-HIT":"-nohit"}else key+="-bigfit";info=JSON.stringify(hit)+" mid "+o0+(Number.isFinite(o0)?" LR(mid) "+LR(a,o0).toFixed(4):"")+" big "+big.toFixed(1)}
  if(!/^ok|bigfit/.test(key)||(Number.isFinite(o0)&&!Number.isFinite(b)))console.log(it,JSON.stringify(o),lab,q?"up":"lo",b,key,info,"mid",o0,Number.isFinite(b)&&Number.isFinite(o0)&&Math.abs(b-o0)>1e-6?"LRmid "+LR(a,o0).toFixed(3):"");
  st[key]=(st[key]||0)+1}))}
console.log(st,"new ms",tn.toFixed(0),"mid ms",tm.toFixed(0),"max",mx.toFixed(0));
