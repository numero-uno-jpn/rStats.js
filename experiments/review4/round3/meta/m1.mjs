import*as R from"./ref.mjs";if(process.argv.length<4)throw 1;const m=await import("../lib/new.mjs");m.setWarningHandler?.(()=>{});
const Q=3.841458820694124;
// GH nodes for weight exp(-x^2)
const gh=n=>{const xs=[],ws=[];const H=(x)=>{let p0=Math.PI**-.25,p1=0;for(let j=1;j<=n;j++){const p2=p1;p1=p0;p0=x*Math.sqrt(2/j)*p1-Math.sqrt((j-1)/j)*p2}return[p0,Math.sqrt(2*n)*p1]};
 let prev=null;const lim=Math.sqrt(2*n+1)+1;for(let x=-lim;x<lim;x+=.005){const v=H(x)[0];if(prev!==null&&v*prev<=0&&v!==0){let a=x-.005,b=x;for(let q=0;q<80;q++){const c=(a+b)/2;if(H(a)[0]*H(c)[0]<=0)b=c;else a=c}const z=(a+b)/2;xs.push(z);ws.push(2/H(z)[1]**2)}prev=v}return[xs,ws]};
// groups: list of row idx; Zc rows (q cols); fam; returns fn(Lam q×q, eta0)->loglik marg
const mk=(y,Z,grp,fam,n)=>{const G=[...new Set(grp)].map(g=>grp.map((h,i)=>h===g?i:-1).filter(i=>i>=0));const[gx,gw]=n>1?gh(n):[];
 const l=(y,e)=>fam==="binomial"?y*e-(e>0?e+Math.log1p(Math.exp(-e)):Math.log1p(Math.exp(e))):y*e-Math.exp(e),mu=e=>fam==="binomial"?1/(1+Math.exp(-e)):Math.exp(e),w=u=>fam==="binomial"?u*(1-u):u;
 return(Lm,eta)=>{let tot=0;const q=Lm.length;for(const I of G){const A=I.map(i=>Lm[0].map((_,b)=>Z[i].reduce((s,z,a)=>s+z*Lm[a][b],0)));let u=Array(q).fill(0);const val=u=>I.reduce((s,i,a)=>s+l(y[i],eta[i]+A[a].reduce((t,z,b)=>t+z*u[b],0)),0)-.5*u.reduce((s,z)=>s+z*z,0);let H,V=val(u);
  for(let it=0;it<60;it++){const g=u.map(z=>-z);H=u.map((_,a)=>u.map((_,b)=>+(a===b)));I.forEach((i,a)=>{const M=mu(eta[i]+A[a].reduce((t,z,b)=>t+z*u[b],0)),W=w(M);for(let b=0;b<q;b++){g[b]+=(y[i]-M)*A[a][b];for(let c=0;c<q;c++)H[b][c]+=W*A[a][b]*A[a][c]}});
   const d=q===1?[g[0]/H[0][0]]:(()=>{const D=H[0][0]*H[1][1]-H[0][1]**2;return[(H[1][1]*g[0]-H[0][1]*g[1])/D,(H[0][0]*g[1]-H[0][1]*g[0])/D]})();let t=1,nu,nv;do{nu=u.map((z,b)=>z+t*d[b]);nv=val(nu);t/=2}while(!(nv>=V-1e-13*Math.abs(V))&&t>1e-10);const mv=Math.max(...d.map(Math.abs));u=nu;V=nv;if(mv<1e-10)break}
  if(n>1){const s=1/Math.sqrt(H[0][0]);let S=0;gx.forEach((z,a)=>S+=gw[a]*Math.exp(z*z+val([u[0]+Math.SQRT2*s*z])-V));tot+=V+Math.log(S*s*Math.SQRT2/Math.sqrt(2*Math.PI))}
  else tot+=V-.5*Math.log(q===1?H[0][0]:H[0][0]*H[1][1]-H[0][1]**2)}return tot}};
const T0=Date.now(),lim=+process.argv[3]*1000,cnt={};let s;const kinds=(process.argv[4]||"int,agq,slope,slope14,slope300,int300,agq300").split(",");
for(s=+process.argv[2];Date.now()-T0<lim;s++){const r=R.rng(s*90001),kind=kinds[s%kinds.length],sh=+(kind.match(/\d+$/)?.[0]||0),fam=r()<.6?"binomial":"poisson",slope=kind.startsWith("slope"),n=kind.startsWith("agq")?[5,9][Math.floor(r()*2)]:1;
 const x=[],g=[],y=[],N=8+Math.floor(r()*8),sa=r()*1.3,sb=slope?r()*.6:0;for(let i=0;i<N;i++){const a=sa*R.norm(r),b=sb*R.norm(r);const M=5+Math.floor(r()*5);for(let j=0;j<M;j++){const z=Math.round(r()*40-20)/10;x.push(z);g.push("g"+i);const e=.3+.4*z+a+b*z;if(fam==="binomial")y.push(+(r()<1/(1+Math.exp(-e))));else{let k=0,p=r();const L=Math.exp(-Math.exp(Math.min(e,4)));while(p>L){k++;p*=r()}y.push(k)}}}
 let f,ci,t;try{f=m.glmer(slope?"y ~ x + (x | g)":"y ~ x + (1 | g)",{y,x:x.map(z=>z+sh),g},{family:fam,...(n>1?{nAGQ:n}:{})})}catch(e){console.log("FIT",s,kind,e.message);continue}t=Date.now();try{ci=m.confintGlmer(f)}catch(e){console.log("CI",s,kind,e.message);continue}const dt=Date.now()-t;
 const c=cnt[kind]??={n:0,lim:0,bad:0,ms:0};c.n++;c.ms+=dt;const Z=x.map(z=>slope?[1,z]:[1]);const LL=mk(y,Z,g,fam,n);const eta=(b0,b1)=>x.map(z=>b0+b1*z); // centred
 // full params centred: chol-ish Λ=[[a,0],[b,c]]
 const npar=slope?3:1;const opt=(fn,st,sc)=>{let B={f:1e99};for(const w0 of st){let o={x:w0};for(let z=0;z<3;z++)o=R.nm(w=>{const v=fn(w);return Number.isFinite(v)?v:1e9},o.x,sc,500);if(o.f<B.f)B=o}return B};
 const lamF=w=>slope?[[w[0],0],[w[1],w[2]]]:[[w[0]]];const b1h=f.fixef[1],b0h=f.fixef[0]+sh*b1h;
 const st0=slope?[[.8,0,.3],[1.5,.3,.1],[.3,-.2,.5]]:[[.6],[1.5]];const full=opt(w=>-2*LL(lamF(w),eta(w[npar],w[npar+1])),st0.map(z=>[...z,b0h,b1h]),[...st0[0].map(()=>.2),.2,.1]);const dmin=full.f;const Fx=full.x;
 const prof=(nm,v)=>{if(nm==="(Intercept)")return opt(w=>-2*LL(lamF(w),eta(v+sh*w[npar],w[npar])),[...st0,Fx.slice(0,npar)].map(z=>[...z,sh?(b0h-v)/sh*1:b1h]),[...st0[0].map(()=>.2),sh?.2/sh:.1]).f-dmin;
  if(nm==="x")return opt(w=>-2*LL(lamF(w),eta(w[npar],v)),[...st0,Fx.slice(0,npar)].map(z=>[...z,b0h]),[...st0[0].map(()=>.2),.2]).f-dmin;
  const bb=[Fx[npar],Fx[npar+1]],go=(lam,st,sc)=>opt(w=>-2*LL(lam(w),eta(w.at(-2),w.at(-1))),st.map(z=>[...z,...bb]),[...sc,.2,.1]).f-dmin;
  if(!slope)return go(()=>[[v]],[[]],[]);
  if(nm===".sig01")return sh?go(w=>[[w[0],sh*w[1]],[(w[0]-v)/sh,w[1]]],[[.5,.001],[v,.3],[1.5,.0001],[-1,.1],[0,.01]],[.3,.02]):go(w=>[[v,0],[w[0],w[1]]],[[.1,.3],[-.3,.1],[.5,.5]],[.2,.2]);
  if(nm===".sig03"/*slope sd or cor, by order*/||nm===".sig02"){const isSd=(nm===".sig03");if(isSd)return NaN;}
  return NaN};
 // order .sig01 (int sd), .sig02 (cor or slope sd)...; detect: value range
 const names=ci.names;names.forEach((nm,i)=>{let P;const e=[f.varCorr[0].sd,f.varCorr[0].cor];
  if(slope&&(nm===".sig02"||nm===".sig03")){const sdS=nm===".sig02"; // checked against the profile of both readings
   P=v=>sdS?opt(w=>-2*LL([[w[0],0],[v*Math.sin(w[1]),v*Math.cos(w[1])]],eta(w[2],w[3])),[[.8,0],[1.5,1],[.5,-1],[Fx[0],Math.atan2(Fx[1],Fx[2])]].map(z=>[...z,Fx[3],Fx[4]]),[.2,.4,.2,.1]).f-dmin
     :opt(w=>{const S=Math.abs(w[0]),s1=Math.abs(w[1]),q=Math.sqrt(1-v*v);const p=S+sh*s1*v;return-2*LL([[p,sh*s1*q],[s1*v,s1*q]],eta(w[2],w[3]))},[[1,.3],[1,.003],[sh*.3+1,.3],[sh*.1+.5,.1],[.5,.0001],[sh*.6,.6]].map(z=>[...z,Fx[3],Fx[4]]),[.2,.1,.2,.1]).f-dmin}else P=v=>prof(nm,v);
  for(const side of["lower","upper"]){const v=ci[side][i];c.lim++;const bound=(side==="lower"&&nm.startsWith(".sig")&&v===0)||(slope&&nm===".sig03"&&Math.abs(v)>1-1e-7);if(!Number.isFinite(v)){c.bad++;console.log("NONFINITE",s,kind,fam,nm,side,v,ci.warnings.join("|").slice(0,100));continue}
   const d=P(v);if(bound?d>Q+.01:Math.abs(d-Q)>.02){c.bad++;console.log("LIMIT",s,kind,fam,"nAGQ",n,nm,side,v,"own dev diff",+d.toFixed(4),"sd",f.varCorr[0].sd,"cor",JSON.stringify(f.varCorr[0].corr??f.varCorr[0].cor??null),"fit dev-own min",+(-2*LL(slope?[[Fx[0],0],[Fx[1],Fx[2]]]:[[f.theta[0]]],eta(b0h,b1h))-dmin).toFixed(5))}}});
 if(dt>8000)console.log("SLOW",s,kind,fam,dt,"ms")}
console.log(cnt,"last",s)
