import {N,O,rng,data} from './h.mjs';
const rel=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])/Math.max(1e-9,Math.abs(b[i]))));
const L=process.argv[2]==='old'?O:N;
for(const half of [3,15,60])for(const [f,g] of Object.entries({x:x=>[x],'x+x2':x=>[x,x*x],'x*z':(x,z)=>[x,z,x*z],'(x+x2)*z':(x,z)=>[x,x*x,z,x*z,x*x*z],'x cov2':x=>[x]})) for(const [far,u] of [[100,1],[2000,1],[5000,1],[45000,1],[2.46e6,1],[45000,86400],[45000,1e-6]]){
 let w={z:0,ll:0,pred:0,res:0,var:0},nc=0,err=0,nit=0;for(let s=1;s<=5;s++){const r=rng(s),d=data(r,60),x=d.x.map(()=>Math.round((2*r()-1)*half*10)/10),st=d.status.map(v=>v?(r()<.6?1:2):0);
 const fit=(o,u)=>{const X=x.map((v,i)=>g((v+o)*u,d.z[i]));const two=f==='x cov2';const m=two?L.crr(d.time,st,d.z.map(z=>[z]),{cov2:X,tf:t=>t.map(v=>[Math.log(v+1)]),gtol:1e-6}):L.crr(d.time,st,X);
  const nx=[-half/2,half].map((v,i)=>g((v+o)*u,i));return {m,p:two?L.predictCrr(m,[[0],[1]],nx):L.predictCrr(m,nx)}};
 const a=fit(0,1);let b;try{b=fit(far,u)}catch(e){err++;if(err===1&&L===N)console.log(e.message);continue}
 if(a.m.converged&&!b.m.converged)nc++;nit=Math.max(nit,Math.abs(a.m.iterations-b.m.iterations));
 w.z=Math.max(w.z,Math.abs(b.m.z.at(-1)-a.m.z.at(-1)));w.ll=Math.max(w.ll,Math.abs(a.m.loglik-b.m.loglik));w.pred=Math.max(w.pred,rel(b.p.flatMap(r=>r.slice(1)),a.p.flatMap(r=>r.slice(1))))}
 console.log(half,f,far,u,'z',w.z.toExponential(1),'ll',w.ll.toExponential(1),'pred',w.pred.toExponential(1),'notconv',nc,'err',err,'dit',nit)}
