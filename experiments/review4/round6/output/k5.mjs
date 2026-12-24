import {profB,profZ,inner} from "./inner.mjs";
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
 if(it!==+process.argv[6])continue;
 console.log(JSON.stringify(o),"coef",co.map(v=>v.toFixed(4)).join(),"fit",f.logLik,"conv",f.warnings,"\nnew",JSON.stringify(r.values),r.warnings,"\nmid",JSON.stringify(md.values),md.warnings);
 const path=(target)=>{let p=nom?[...co.slice(0,K-1),...co.slice(0,K-1).map((v,j)=>v+co[K-1+j]),...co.slice(2*K-2,-1)]:co.slice(0,-1),z=co.at(-1);const out=[];const step=(target-z)/400;for(let t=1;t<=400;t++){const r=inner(D,K,link,z+t*step,null,p);if(r.v<1e8)p=r.p;if(t%40===0)out.push((z+t*step).toFixed(2)+":"+(2*(r.v-n0)).toFixed(4))}return out};
 console.log("scale path",path(-30).join("  "));console.log("scale path",path(30).join("  "));
 console.log(JSON.stringify({x:d.x,g:d.g,w:d.w,y:d.y}));
}
