import {make,bfgs,profile} from "./prof.mjs";
const L={};for(const k of ["old","mid","new"]){L[k]=await import("../lib/"+k+".mjs");L[k].setWarningHandler?.(()=>{})}
let s=(+process.argv[2]||1)*7919+3;const N=+process.argv[3]||20,n=+process.argv[4]||60,mode=process.argv[5]||"scale";const u=()=>(s=(s*48271)%2147483647)/2147483647,z=()=>Math.sqrt(-2*Math.log(u()))*Math.cos(6.283185307*u());
const st={};let tn=0,tm=0,mx=0;const T0=performance.now();
for(let it=0;it<N&&performance.now()-T0<52000;it++){const K=3+Math.floor(u()*2),I=[...Array(n).keys()],d={x:I.map(()=>+z().toFixed(2)),g:I.map(i=>i%2),w:I.map(()=>+z().toFixed(2))};const be=2*z(),ze=z()*2;
 let y=I.map(i=>be*d.x[i]+.5*d.g[i]+Math.exp(ze*d.g[i])*Math.log(1/u()-1));const c=[-1,.5,1.8].slice(0,K-1);y=y.map(v=>c.filter(q=>v>q).length);if(new Set(y).size<K)continue;d.y=y.map(v=>"L"+v);
 const link=u()<.4?"probit":"logit";const nom=mode==="nominal"||mode==="both",sc=mode!=="nominal";const sv=nom||u()<.4?"w":"g";const F=nom?"y ~ x + w":"y ~ x + g";
 const o={link,...(sc?{scale:"~ "+sv}:{}),...(nom?{nominal:"~ g"}:{})};let f,r,md;
 try{f=L.new.clm(F,d,o);let t=performance.now();r=L.new.clmConfint(f);t=performance.now()-t;tn+=t;mx=Math.max(mx,t);t=performance.now();try{md=L.mid.clmConfint(L.mid.clm(F,d,o))}catch(e){md={values:r.rows.map(()=>[e.message])}}tm+=performance.now()-t}catch(e){st["E"+e.message.slice(0,50)]=(st["E"+e.message.slice(0,50)]||0)+1;continue}
 const X=I.map(i=>nom?[d.x[i],d.w[i]]:[d.x[i],d.g[i]]),m=make({y,X,S:sc?I.map(i=>[d[sv][i]]):null,g:nom?d.g:null},K,link);
 const co=f.coefficients.filter(v=>!Number.isNaN(v)&&v!==null);
 const start=()=>{const v=[];const at=(a)=>{v.push(a[0]);for(let k=1;k<a.length;k++)v.push(Math.log(Math.max(a[k]-a[k-1],1e-6)))};if(nom){const a=co.slice(0,K-1),b=co.slice(K-1,2*K-2);at(a);at(a.map((q,j)=>q+b[j]));v.push(...co.slice(2*K-2))}else{at(co.slice(0,K-1));v.push(...co.slice(K-1))}return v};
 const s0=start();if(!s0.every(Number.isFinite)||s0.length!==m.nt+m.p+m.q){st.skip=(st.skip||0)+1;continue}
 const all=s0.map((_,i)=>i);let full=bfgs(m.nll,s0,all);const n0=-f.logLik;if(full.f<n0-1e-4)st.mleHigher=(st.mleHigher||0)+1;
 const z2=3.841458820694124;
 r.rows.forEach((lab,a)=>{const k=m.nt+a;[0,1].forEach(q=>{const b=r.values[a][q];let key;
  if(Number.isFinite(b)){const pr=profile(m,k,b,[s0,full.x]);const lr=2*(pr.f-n0);const jump=r.warnings.some(w=>w.includes(lab)&&/jumps/.test(w));key=lr<z2-2e-3?"LOWER":Math.abs(lr-z2)<2e-3?"ok":"mine-worse";if(jump)key+="-jump";
   if(key!=="ok")console.log(it,JSON.stringify(o),lab,q?"up":"lo",b,"LR",lr.toFixed(5),"mid",md.values[a]?.[q],key,"scale",pr.x.slice(m.nt+m.p).map(v=>v.toFixed(2)).join())}
  else{// scan
   const dir=q?1:-1,mle=s0[k];let hit=null,stt=[s0,full.x];for(const h of [.5,1,2,3,5,8,13,20,40,100]){const pr=profile(m,k,mle+dir*h,stt.slice(-2));stt.push(pr.x);if(2*(pr.f-n0)>z2+.02){hit=[mle+dir*h,2*(pr.f-n0)];break}}
   key=Number.isNaN(b)?(hit?"NaN-hit":"NaN-nohit"):hit?"Inf-hit":"Inf-ok";const wn=r.warnings.filter(w=>w.includes("of "+lab+" ")&&w.includes(q?"upper":"lower"));if(!wn.length)key+="-NOWARN";
   if(!/Inf-ok$/.test(key))console.log(it,JSON.stringify(o),lab,q?"up":"lo",b,key,hit,"mid",md.values[a]?.[q],wn.join())}
  st[key]=(st[key]||0)+1})})}
console.log(st,"new ms",tn.toFixed(0),"mid ms",tm.toFixed(0),"max",mx.toFixed(0));
