import {N,M,O,rng,nrm,T} from './c.mjs';
const r=rng(+process.argv[2]||1);const t0=Date.now();const cnt={};const ex={};
const add=(k,v)=>{cnt[k]=(cnt[k]||0)+1;(ex[k]??=[]).length<3&&ex[k].push(v)};
const rel=(a,b)=>a===b||(Number.isNaN(a)&&Number.isNaN(b))?0:Math.abs(a-b)/Math.max(1e-300,Math.abs(a),Math.abs(b));
let it=0;
while(Date.now()-t0<50000){it++;
 const n=[5,6,8,10,15,20,30,50,100,200][Math.floor(r()*10)];const dec=Math.floor(r()*3);const f=10**dec;
 const lo=r()<.5?1:50, hi=lo+[8,30,150][Math.floor(r()*3)];const sd=[.02,.1,.3,1.5][Math.floor(r()*4)]*(hi-lo)/4;
 const X=[],Y=[];for(let i=0;i<n;i++){const v=lo+(hi-lo)*r();X.push(Math.max(1,Math.round((v+sd*nrm(r))*f)));Y.push(Math.max(1,Math.round((v*1.05+.5+sd*nrm(r))*f)))}
 const x=X.map(v=>v/f),y=Y.map(v=>v/f);
 const m=["PaBa","LinReg","WLinReg","Deming","WDeming","PaBaLarge","PBequi","TS"][Math.floor(r()*8)];
 const ci=["analytical","jackknife","bootstrap","bootstrap","nestedbootstrap"][Math.floor(r()*5)];
 if((ci=="bootstrap"&&n>50&&/P|TS/.test(m))||ci[0]=="n"&&n>15&&/P|TS/.test(m))continue;
 const bc=["quantile","Student","BCa","tBoot"][Math.floor(r()*4)];
 const o={methodReg:m,methodCi:ci,methodBootstrapCi:bc,rngSeed:1+Math.floor(r()*1000),nsamples:ci[0]=="n"?60:200,...(m=="PaBaLarge"?{nBins:100000}:{}),...(ci[0]=="n"?{nnested:10}:{})};
 if(m=="WDeming")o.threshold=1e-12,o.iterMax=200;
 const run=(L,x,y)=>T(()=>L.mcreg(x,y,o));
 const a=run(N,x,y),b=run(O,x,y),c=run(N,x.map(v=>v*1000),y.map(v=>v*1000)),w=run(N,X,Y);
 const tag=m+"|"+(ci[0]=="b"||ci[0]=="n"?ci[0]+":"+bc:ci);cnt["#"+tag]=(cnt["#"+tag]||0)+1;
 const D={x:JSON.stringify(x).slice(0,300),y:JSON.stringify(y).slice(0,300),n,o:JSON.stringify(o)};
 if(!!a.err!=!!w.err||!!a.err!=!!c.err)add("unit-err "+tag,[a.err,w.err,c.err,D]);
 if(a.err){ if(!b.err)add("newerr "+tag+a.err.slice(0,50),D);continue}
 if(b.err){add("olderr "+tag+b.err.slice(0,50),D);continue}
 const nw=a.warnings.filter(z=>!b.warnings.includes(z));if(nw.length)add("neww "+tag+nw[0].slice(0,20),[nw,D]);
 for(const k of ["slope","intercept"]){
  const g=k=="slope"?1:null;const s=(hi-lo);const sc=k=="slope"?1:s;
  const A=[a[k].estimate,...a[k].confInt],B=[b[k].estimate,...b[k].confInt],C=[c[k].estimate,...c[k].confInt].map(v=>g?v:v/1000),W=[w[k].estimate,...w[k].confInt].map(v=>g?v:v/f);
  const d=(p,q)=>Math.max(...p.map((v,i)=>v===q[i]||(v!==v&&q[i]!==q[i])?0:Math.abs(v-q[i])/Math.max(sc,Math.abs(v),Math.abs(q[i]))||(v!==q[i]?1e9:0)));
  if(d(A,B)>1e-8)add("old "+tag+k,[A,B,W,D]);
  const Z=run(O,X,Y);if(!Z.err){const zz=[Z[k].estimate,...Z[k].confInt].map(v=>g?v:v/f);if(!(d(A,zz)<1e-8))add("oldint "+tag+k,[A,zz,D])}if(!(d(A,C)<1e-8))add("unit1000 "+tag+k,[A,C,D]);
  if(!(d(A,W)<1e-8))add("unitint "+tag+k,[A,W,D]);
  if(!A.every(Number.isFinite))add("inf "+tag+k,[A,B,W,D]);
  if(A[1]>A[0]+1e-9*sc||A[2]<A[0]-1e-9*sc)add("notin "+tag+k,[A,B,D]);
 }}
console.log(it);console.log(Object.entries(cnt).sort().map(e=>e.join(": ")).join("\n"));
import fs from 'fs';fs.writeFileSync('mc1.json',JSON.stringify(ex,null,1));
