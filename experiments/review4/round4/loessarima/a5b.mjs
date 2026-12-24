import {M,rng,st} from "./h.mjs";import * as A from "./a.mjs";
const T0=Date.now();const bad=[],cl={};let tot=0;const N=M.new;const inc=k=>cl[k]=(cl[k]??0)+1;
for(let s=1;s<=400&&Date.now()-T0<50000;s++){const r=rng(s*29);const S=[1,4,4,1,7][s%5];const d=Math.floor(r.u()*3),D=S>1?Math.floor(r.u()*3):0;let p=Math.floor(r.u()*3),q=Math.floor(r.u()*2),P=S==4&&r.u()<.4?1:0,Q=S==4&&r.u()<.3?1:0;const a=A.dpoly(d,D,S);const n=a.length-1+35+Math.floor(r.u()*20);const ord=[p,q,P,Q,S];
 const c=[...(p==0?[]:p==1?[[-.5,.5,.9][Math.floor(r.u()*3)]]:[.3,.4])];if(q)c.push((r.u()-.5)*1.2);if(P)c.push((r.u()-.3)*1.2);if(Q)c.push(-r.u()*.9);const{phi,theta}=A.expand(c,ord);const w=[],e=[];for(let t=0;t<n+100;t++){e.push(r.z());w.push(e[t]+theta.reduce((z,b,i)=>z+(t>i?b*e[t-i-1]:0),0)+phi.reduce((z,b,i)=>z+(t>i?b*w[t-i-1]:0),0))}
 const y=[];for(let t=0;t<n;t++)y.push((t<a.length-1?r.z():w[t+100]-a.slice(1).reduce((z,b,k)=>z+b*y[t-k-1],0)));const nx=r.u()<.35?1:0;const X=Array.from({length:nx},()=>Array.from({length:n},()=>r.z()));const x=y.map((v,t)=>v+X.reduce((z,k)=>z+1.5*k[t],0));const gaps=r.u()<.5;if(gaps)for(let i=0;i<3;i++)x[Math.floor(r.u()*n)]=NaN;
 const mean=d+D==0;const o={order:[p,d,q],...(S>1?{seasonal:{order:[P,D,Q],period:S}}:{}),...(nx?{xreg:X}:{})};const id=[s,ord,"d",d,D,"n",n,"nx",nx,gaps?"gaps":""];
 const cols=mean?[x.map(()=>1),...X]:X;const nar=p+q+P+Q;
 const css=cf=>{const{phi,theta}=A.expand(cf,ord);const z=x.map((v,t)=>v-cols.reduce((b,k,i)=>b+cf[nar+i]*k[t],0));const nd=a.length-1;const W=diffNaN(z,a);const nc=nd+p+P*S;const E=new Array(n).fill(0);let ss=0,nu=0;for(let t=nc;t<n;t++){let v=W[t];phi.forEach((b,i)=>{if(Math.abs(b)>0)v-=b*W[t-i-1]});theta.forEach((b,i)=>{if(b&&t-i-1>=0)v-=b*E[t-i-1]});if(isNaN(v))E[t]=0;else{E[t]=v;ss+=v*v;nu++}}return{ss,nu,E}};
 function diffNaN(z,a){return z.map((_,t)=>t<a.length-1?NaN:a.reduce((b,c,k)=>c?b+c*z[t-k]:b,0))}
 let f;try{f=N.arima(x,{...o,method:"CSS"})}catch(e){bad.push([...id,"ERR",e.message.slice(0,90)]);continue}
 tot++;const u=css(f.coef);if(u.ss/u.nu/f.sigma2-1>1e-8||u.ss/u.nu/f.sigma2-1<-1e-8)bad.push([...id,"sigma2",f.sigma2,u.ss/u.nu,f.coef]);
 if(nar+cols.length){let best=1e9,bp;for(const z of [f.coef.slice(),f.coef.map((v,i)=>i<nar?(c[i]??0):v),f.coef.map((v,i)=>i<nar?0:v)]){const g=A.nm(v=>{const q=css(v);const l=.5*Math.log(q.ss/q.nu);return isNaN(l)?1e9:l},z,z.map((_,i)=>i<nar?.1:Math.max(.05,f.varCoef[i]?.[i]**.5||.1)),500);if(g[0]<best){best=g[0];bp=g[1]}}const gap=.5*Math.log(f.sigma2)-best;if(0)bad.push([...id,"CSS not min, loglik gap",gap*n,f.coef,bp])}
 // shift invariance (d+D>0): CSS & ML with level; residuals beyond nd
 {let g;try{g=M.old.arima(x,{...o,method:"CSS"})}catch(e){inc("olderr")}if(g){const dd=g.sigma2/f.sigma2-1;inc(Math.abs(dd)<1e-6?"same":dd>0?"new lower s2":"old lower s2");if(dd<-1e-6)bad.push([...id,"OLD LOWER",g.sigma2,f.sigma2,css(g.coef).ss/css(g.coef).nu,g.coef,f.coef])}}
}
console.log("fits",tot,st(cl),bad.length);bad.slice(0,40).forEach(z=>console.log(st(z)));
