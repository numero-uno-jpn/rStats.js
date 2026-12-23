import {N,O,rng,T,show,rel} from "./u.mjs";const u=rng(91);const st={},ex={};const b=k=>st[k]=(st[k]??0)+1;const t0=Date.now();
while(Date.now()-t0<5000){
 // convex quadratics with bounds; truth by projected coordinate descent
 const n=1+u.i(4),L=Array.from({length:n},()=>Array.from({length:n},()=>u.n())),sc=Array.from({length:n},()=>10**(u.i(7)-3)),A=L.map((r,i)=>L.map((q,j)=>(r.reduce((s,v,k)=>s+v*q[k],0)+(i==j?.3:0))/sc[i]/sc[j])),c=sc.map(s=>u.n()*2*s),K=[0,5,-3][u.i(3)],m=10**(u.i(13)-6);
 const f=x=>m*(K+.5*x.reduce((s,xi,i)=>s+(xi-c[i])*A[i].reduce((q,a,j)=>q+a*(x[j]-c[j]),0),0));
 const lo=sc.map(s=>u()<.5?-Infinity:-s*u()),hi=sc.map((s,i)=>u()<.5?Infinity:s*u());const st0=sc.map((s,i)=>Math.min(Math.max(s*u.n(),lo[i]),hi[i]));
 let z=st0.slice();for(let k=0;k<3000;k++)for(let i=0;i<n;i++){let g=0;for(let j=0;j<n;j++)if(j!=i)g+=A[i][j]*(z[j]-c[j]);z[i]=Math.min(Math.max(c[i]-g/A[i][i],lo[i]),hi[i])}
 const tr=f(z),span=Math.abs(f(st0)-tr)||1;const gr=x=>A.map(r=>m*r.reduce((s,a,j)=>s+a*(x[j]-c[j]),0)),he=()=>A.map(r=>r.map(v=>v*m));
 for(const [nm,o] of [["fd",{}],["gr",{gradient:gr}],["he",{gradient:gr,hessian:he}],["scale",{scale:sc.map(s=>1/s)}]]){const V={};for(const [q,l] of [[N,"new"],[O,"old"]]){const r=T(()=>q.nlminb(st0,f,{...o,lower:lo,upper:hi}));if(typeof r=="string"){b(nm+l+r.slice(0,40));continue}V[l]=r;const gap=(r.objective-tr)/span;b([nm,l,r.convergence,gap>1e-3?"BAD":gap>1e-6?"meh":"good"].join(" "));if(r.par.some((v,i)=>v<lo[i]||v>hi[i])){b("OUT "+nm+l);ex["o"+nm+l]??=[r.par,lo,hi,st0]};if(rel(f(r.par),r.objective)>1e-9&&Math.abs(f(r.par)-r.objective)>1e-12*Math.abs(m*K))b("val "+l)}
 if(V.new&&V.old&&(V.new.objective-V.old.objective)/span>1e-5){b(nm+" worse");ex.w??=[A,c,lo,hi,st0,K,m,V.new,V.old]}if(V.new?.convergence==1&&V.old?.convergence==0&&(V.new.objective-tr)/span<1e-9){b(nm+" good now noconv");ex[nm]??=[V.new.message,A,c,lo,hi,st0,K,m,V.new.objective,V.old.message]}}
 // nlm unconstrained with NaN domain and huge scale
 {const g=x=>f(x)*1e0;const V={};for(const [q,l] of [[N,"new"],[O,"old"]]){const r=T(()=>q.nlm(g,st0,{hessian:true}));if(typeof r=="string"){b("nlm"+l+r.slice(0,40));continue}V[l]=r;const gap=(r.minimum-m*K)/Math.abs(f(st0)-m*K||1);b(["nlm",l,r.code,gap>1e-3?"BAD":gap>1e-6?"meh":"good"].join(" "))}if(V.new&&V.old&&(V.new.minimum-V.old.minimum)/span>1e-5)b("nlm worse")}
}
show(Object.fromEntries(Object.entries(st).sort()));for(const k in ex)show(k,JSON.stringify(ex[k]).slice(0,1500));
show(T(()=>{const r=N.nlm(x=>(x[0]-3)**2*1e200+(x[1]+1)**2*1e200,[0,0],{hessian:true});return r}));show(T(()=>N.nlm(x=>(x[0]-3)**2*1e-200+1e-201,[0],{hessian:true})));
show(T(()=>N.optim([5],x=>x[0]<=0?NaN:x[0]-Math.log(x[0]),{method:"BFGS"})),T(()=>N.constrOptim([.5,.5],x=>(x[0]-2)**2+(x[1]-1)**2,[[-1,0],[0,-1]],[-1,-1],{method:"Nelder-Mead"}).par));
