import {rng,cmp,attempt} from "./h.mjs";
const lib=process.argv[2]||"new",S0=+process.argv[3]||1,N=+process.argv[4]||40,brute=process.argv[5]!=="nobrute";
const m=await import("../lib/"+lib+".mjs");m.setWarningHandler?.(()=>{});
setTimeout(()=>{},0);
export function crit(d,X,terms,theta,reml){ // terms:[{cols:[[..]],code}] theta: list of L entries per term col-major lower
 const n=d.y.length,V=Array.from({length:n},(_,i)=>{const r=new Float64Array(n);r[i]=1/(d.w?d.w[i]:1);return r});let k=0;
 for(const t of terms){const q=t.cols.length,L=Array.from({length:q},()=>new Array(q).fill(0));for(let j=0;j<q;j++)for(let i=j;i<q;i++)L[i][j]=(t.diag&&i!==j)?0:theta[k++];
  const U=Array.from({length:n},(_,i)=>{const u=new Array(q).fill(0);for(let c=0;c<q;c++)for(let a=c;a<q;a++)u[c]+=t.cols[a][i]*L[a][c];return u});
  for(let i=0;i<n;i++)for(let j=0;j<=i;j++)if(t.code[i]===t.code[j]){let s=0;for(let c=0;c<q;c++)s+=U[i][c]*U[j][c];V[i][j]+=s}}
 let ld=0;for(let j=0;j<n;j++){for(let i=j;i<n;i++){let s=V[i][j];const a=V[i],b=V[j];for(let c=0;c<j;c++)s-=a[c]*b[c];if(i===j){if(!(s>0))return Infinity;V[j][j]=Math.sqrt(s);ld+=Math.log(s)}else V[i][j]=s/V[j][j]}}
 const p=X[0].length,sol=v=>{const o=new Float64Array(n);for(let i=0;i<n;i++){let s=v[i];for(let c=0;c<i;c++)s-=V[i][c]*o[c];o[i]=s/V[i][i]}return o};
 const cols=Array.from({length:p},(_,j)=>sol(X.map(r=>r[j]))),yy=sol(d.y.map((v,i)=>v-(d.o?d.o[i]:0)));let lx=0;
 for(let j=0;j<p;j++){for(let k2=0;k2<j;k2++){let s=0;for(let i=0;i<n;i++)s+=cols[j][i]*cols[k2][i];for(let i=0;i<n;i++)cols[j][i]-=s*cols[k2][i]}let s=0;for(let i=0;i<n;i++)s+=cols[j][i]**2;lx+=Math.log(s);s=Math.sqrt(s);for(let i=0;i<n;i++)cols[j][i]/=s;s=0;for(let i=0;i<n;i++)s+=cols[j][i]*yy[i];for(let i=0;i<n;i++)yy[i]-=s*cols[j][i]}
 let rs=0;for(let i=0;i<n;i++)rs+=yy[i]**2;
 return reml?ld+lx+(n-p)*(1+Math.log(2*Math.PI*rs/(n-p))):ld+n*(1+Math.log(2*Math.PI*rs/n))}
export function crits(d,X,terms,theta,sig){ // terms:[{cols:[[..]],code}] theta: list of L entries per term col-major lower
 const n=d.y.length,V=Array.from({length:n},(_,i)=>{const r=new Float64Array(n);r[i]=1/(d.w?d.w[i]:1);return r});let k=0;
 for(const t of terms){const q=t.cols.length,L=Array.from({length:q},()=>new Array(q).fill(0));for(let j=0;j<q;j++)for(let i=j;i<q;i++)L[i][j]=(t.diag&&i!==j)?0:theta[k++];
  const U=Array.from({length:n},(_,i)=>{const u=new Array(q).fill(0);for(let c=0;c<q;c++)for(let a=c;a<q;a++)u[c]+=t.cols[a][i]*L[a][c];return u});
  for(let i=0;i<n;i++)for(let j=0;j<=i;j++)if(t.code[i]===t.code[j]){let s=0;for(let c=0;c<q;c++)s+=U[i][c]*U[j][c];V[i][j]+=s}}
 let ld=0;for(let j=0;j<n;j++){for(let i=j;i<n;i++){let s=V[i][j];const a=V[i],b=V[j];for(let c=0;c<j;c++)s-=a[c]*b[c];if(i===j){if(!(s>0))return Infinity;V[j][j]=Math.sqrt(s);ld+=Math.log(s)}else V[i][j]=s/V[j][j]}}
 const p=X[0].length,sol=v=>{const o=new Float64Array(n);for(let i=0;i<n;i++){let s=v[i];for(let c=0;c<i;c++)s-=V[i][c]*o[c];o[i]=s/V[i][i]}return o};
 const cols=Array.from({length:p},(_,j)=>sol(X.map(r=>r[j]))),yy=sol(d.y.map((v,i)=>v-(d.o?d.o[i]:0)));let lx=0;
 for(let j=0;j<p;j++){for(let k2=0;k2<j;k2++){let s=0;for(let i=0;i<n;i++)s+=cols[j][i]*cols[k2][i];for(let i=0;i<n;i++)cols[j][i]-=s*cols[k2][i]}let s=0;for(let i=0;i<n;i++)s+=cols[j][i]**2;lx+=Math.log(s);s=Math.sqrt(s);for(let i=0;i<n;i++)cols[j][i]/=s;s=0;for(let i=0;i<n;i++)s+=cols[j][i]*yy[i];for(let i=0;i<n;i++)yy[i]-=s*cols[j][i]}
 let rs=0;for(let i=0;i<n;i++)rs+=yy[i]**2;
 return sig?ld+rs/(sig*sig)+n*Math.log(2*Math.PI*sig*sig):false?ld+lx+(n-p)*(1+Math.log(2*Math.PI*rs/(n-p))):ld+n*(1+Math.log(2*Math.PI*rs/n))}
export function nm(f,x0,step,maxit=600){const n=x0.length;let S=[x0,...x0.map((_,i)=>x0.map((v,j)=>i===j?v+step:v))].map(x=>({x,f:f(x)}));for(let it=0;it<maxit;it++){S.sort((a,b)=>a.f-b.f);if(S[n].f-S[0].f<1e-10)break;const c=x0.map((_,j)=>S.slice(0,n).reduce((s,p)=>s+p.x[j],0)/n);const at=t=>{const x=c.map((v,j)=>v+t*(S[n].x[j]-v));return {x,f:f(x)}};const r=at(-1);if(r.f<S[0].f){const e=at(-2);S[n]=e.f<r.f?e:r}else if(r.f<S[n-1].f)S[n]=r;else{const q=r.f<S[n].f?at(-.5):at(.5);if(q.f<Math.min(r.f,S[n].f))S[n]=q;else S=S.map((p,i)=>i?(x=>({x,f:f(x)}))(p.x.map((v,j)=>(v+S[0].x[j])/2)):p)}}S.sort((a,b)=>a.f-b.f);return S[0]}
export const RE=["(x|g)","(x||g)","(x|g)+(1|h)","(1|g/h)","(x|g)+(1|g:h)","(x|g)+(x|h)","(0+x|g)+(1|g)","(x+z|g)","(1|g)+(1|h)"];
export const FX=["x","x+z","x*z","x+f","x*f","1"];
export function make(seed){const r=rng(seed+555);const G=r.pick([4,6,8]),per=r.pick([4,5,6]);const n=Math.min(G*per,40);const sd=r.pick([.5,1,5]);const g=[],h=[],x=[],z=[],f=[];for(let i=0;i<n;i++){g.push("g"+i%G);h.push("h"+Math.floor(r.u()*3));x.push(Math.round(r.z()*sd*16)/16);z.push(r.z());f.push(r.pick(["a","b","c"]))}
 const bg=Array.from({length:G},()=>[r.z()*r.pick([0,.5,1.5]),r.z()*r.pick([0,.3,1])/sd]),bh=[0,1,2].map(()=>r.z()*.7);const w=r.u()<.3?x.map(()=>r.pick([.5,1,2,3])):null,o=r.u()<.3?x.map(()=>r.z()):null;
 const y=x.map((v,i)=>1+.4*v/sd+.3*z[i]+bg[i%G][0]+bg[i%G][1]*v+bh[+h[i][1]]+r.z()*.8/(w?Math.sqrt(w[i]):1)+(o?o[i]:0));
 return {n,G,sd,g,h,x,z,f,y,w,o,re:r.pick(RE),fx:r.pick(FX),reml:r.u()<.6}}
export function terms(d,x){const one=x.map(()=>1),gh=d.g.map((v,i)=>v+d.h[i]);const T={"(x|g)":[{cols:[one,x],code:d.g}],"(x||g)":[{cols:[one],code:d.g},{cols:[x],code:d.g}],"(x|g)+(1|h)":[{cols:[one,x],code:d.g},{cols:[one],code:d.h}],"(1|g/h)":[{cols:[one],code:gh},{cols:[one],code:d.g}],"(x|g)+(1|g:h)":[{cols:[one,x],code:d.g},{cols:[one],code:gh}],"(x|g)+(x|h)":[{cols:[one,x],code:d.g},{cols:[one,x],code:d.h}],"(0+x|g)+(1|g)":[{cols:[x],code:d.g},{cols:[one],code:d.g}],"(x+z|g)":[{cols:[one,x,d.z],code:d.g}],"(1|g)+(1|h)":[{cols:[one],code:d.g},{cols:[one],code:d.h}]};return T[d.re]}
export function xmat(d,x){return x.map((v,i)=>{const b=+(d.f[i]==="b"),c=+(d.f[i]==="c"),z=d.z[i];return {"x":[1,v],"x+z":[1,v,z],"x*z":[1,v,z,v*z],"x+f":[1,v,b,c],"x*f":[1,v,b,c,v*b,v*c],"1":[1]}[d.fx]})}
export function fit(d,A,B){const x=d.x.map(v=>v*B+A);return m.lmer("y~"+d.fx+"+"+(d.o?"offset(o)+":"")+d.re,{y:d.y,x,z:d.z,g:d.g,h:d.h,f:d.f,...(d.w?{w:d.w}:{}),...(d.o?{o:d.o}:{})},{REML:d.reml,...(d.w?{weights:"w"}:{})})}
if(process.argv[1].endsWith("lk1.mjs")){const T=Date.now();let c=0;
for(let s=S0;s<S0+N&&Date.now()-T<50000;s++){const d=make(s);c++;const inv=/^\(x\|g\)|^\(x\+z|^\(1\|/.test(d.re);
 const f0=attempt(()=>fit(d,0,1));const v0=typeof f0==="string"?f0:d.reml?f0.REMLcrit:f0.deviance;let best=null;
 if(brute){const X=xmat(d,d.x),tt=terms(d,d.x);const k=tt.reduce((a,t)=>a+t.cols.length*(t.cols.length+1)/2,0);const r=rng(s);for(let j=0;j<8;j++){const st=Array.from({length:k},()=>r.z()*r.pick([.3,1,3]));const q=nm(t=>crit(d,X,tt,t,d.reml),st,.5,250*k);const q2=nm(t=>crit(d,X,tt,t,d.reml),q.x,.1,250*k);if(best===null||q2.f<best)best=q2.f}}
 const wn=typeof f0==="string"?"":(f0.warnings??[]).concat(f0.messages??[]).map(v=>String(v).slice(0,40)).join(";");
 if(brute&&(typeof v0==="string"||Math.abs(v0-best)>1e-4))console.log(s,"BRUTE",d.fx,d.re,d.reml?"REML":"ML",d.w?"w":"",d.o?"o":"",v0,best,wn);
 if(inv)for(const [A,B] of [[d.sd*15,1],[d.sd*100,1],[2000,1],[45000,1],[0,1000],[0,1e-3]]){const f1=attempt(()=>fit(d,A*B,B));let v1=typeof f1==="string"?f1:d.reml?f1.REMLcrit:f1.deviance;if(typeof v1==="number"&&d.reml){const px=xmat(d,d.x)[0].length;const nx={"x":1,"x+z":1,"x*z":2,"x+f":1,"x*f":3,"1":0}[d.fx];v1-=2*nx*Math.log(B)}
  if(typeof v0==="string"?typeof v1!=="string":!(Math.abs(v1-v0)<1e-4))console.log(s,"INV",A,B,d.fx,d.re,d.reml?"REML":"ML",d.w?"w":"",d.o?"o":"",v0,v1,best)}}
console.log("done",c)}
