import {N,M,O,rng,nrm,T} from './c.mjs';
const r=rng(5),n=80;const v=f=>Array.from({length:n},(_, i)=>f(i));
const d={X:v(i=>i%2),D:v(()=>nrm(r)),C:v(()=>nrm(r)+3),G:v(i=>"abc"[i%3]),B:v(()=>r()<.5?"u":"v"),A:v(()=>40+10*nrm(r)),h:v(()=>1.7+.1*nrm(r)),w0:v(()=>70+8*nrm(r)),Q:v(()=>nrm(r)+1),W:v(()=>nrm(r)+2)};
d.w=v(i=>d.w0[i]*.8+15+2*d.X[i]+2*nrm(r));d.M=v(i=>.5*d.X[i]+.3*d.D[i]+d.C[i]*.4+nrm(r)+3);d.pre=v(i=>d.M[i]*.5+nrm(r)+2);d.tot=v(()=>5+r());
d.Y=v(i=>d.M[i]+d.X[i]+.05*d.w[i]+nrm(r));
const run=(mf,yf,{key,...o})=>{const out=[];for(const L of [N,M,O]){const s=T(()=>L.sobelTest(L.lm(mf,d),L.lm(yf,d),o));const c=T(()=>L.mediationMonteCarlo(L.lm(mf,d),L.lm(yf,d),{...o,nmc:100}));out.push((s.err?"ERR":"ok "+s.b.toFixed(4))+"/"+(c.err?"ERR":"ok"));if(L==N)out.e=s.err||c.err}
 // derivative of the prediction in the first column of the mediator call, others held, at each row
 const L=N,f=L.lm(yf,d);key??="M";const _z=0,h=.01;const base=L.predict(f,d).fit??L.predict(f,d),up={...d,[key]:d[key].map(z=>z+h)};const p2=L.predict(f,up);const pb=Array.isArray(base)?base:base.fit,pu=Array.isArray(p2)?p2:p2.fit;
 const s=pu.map((z,i)=>(z-pb[i])/h);const lo=Math.min(...s),hi=Math.max(...s);
 console.log(yf.padEnd(62),out.join(" | "),"dY/d"+key,Math.abs(hi-lo)<1e-6?"single "+lo.toFixed(4):"varies",out.e?out.e.slice(0,110):"")};
const m="I(M - pre)";
for(const t of ["","+ pre","+ C","+ G","+ pre*G","+ pre + G + G:pre","+ X:pre + pre","+ X:pre","+ G + G:pre","+ log(pre)","+ log(pre) + X:log(pre)","+ I(pre^2)","+ pre + I(pre^2)","+ X:G + G","+ C*G","+ C + I(C*X)","+ I(pre*C) + C","+ I(pre*C) + C + pre","+ I(C - pre) + C","+ I(C - pre)","+ I(C/pre)","+ X:M","+ I(X*M)","+ I(M*C) + C","+ M:G + G","+ M:G","+ I(M^2)","+ M","+ poly(pre, 2)","+ poly(pre, 2) + X:poly(pre, 2)","+ scale(pre)*X","+ scale(M)*X","+ I((M - pre)^2)","+ X:I(M - pre)","+ C:I(M - pre)","+ G*I(M - pre)","+ factor(pre > 2)","+ factor(pre > 2)*X","+ I(M + pre)","+ I((M+pre)/2)","+ I((M+pre)/2) + X:I((M+pre)/2)","+ I(X*pre)","+ I(X*pre) + pre"])run(m+" ~ X","Y ~ X + "+m+" "+t,{treat:"X",mediator:m});
console.log();const b="I(w/h^2)";
for(const t of ["","+ h","+ I(w0/h^2)","+ I(w0/h^2) + h","+ I(w0/h^2)*X","+ X:I(w0/h^2)","+ log(h)*X","+ I(h^2)*X","+ h*X","+ I(w0/h^2)*G","+ I(A/10)*h","+ h + I(h*A) + A","+ I(h*A) + A","+ I(A*h)","+ w0","+ w0*X","+ w0*h","+ I(w0*h)","+ I(w - w0)","+ w","+ w*X","+ I(w*X)"])run(b+" ~ X","Y ~ X + "+b+" "+t,{treat:"X",mediator:b,key:"w"});
