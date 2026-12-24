import * as N from '../lib/new.mjs';import * as O from '../lib/old.mjs';import{rng,norm}from'./lib.mjs';import{lmfit}from'./lm.mjs';
const S0=+process.argv[2],S1=+process.argv[3];const T0=Date.now(),c={},sh={};
const M={
 mm:{f:'y~V*x/(K+x)',p:['V','K'],fn:(p,x)=>p[0]*x/(p[1]+x),t:r=>[10,2+r()*3],xs:[1,0],ys:(p,a,b)=>[p[0]*b,p[1]*a],sd:.6},
 exp3:{f:'y~a+b*exp(-k*x)',p:['a','b','k'],fn:(p,x)=>p[0]+p[1]*Math.exp(-p[2]*x),t:r=>[2,8,.3+r()*.5],ys:(p,a,b)=>[p[0]*b,p[1]*b,p[2]/a],sd:.5},
 pow:{f:'y~a*x^b',p:['a','b'],fn:(p,x)=>p[0]*x**p[1],t:r=>[3,.4+r()],ys:(p,a,b)=>[p[0]*b/a**p[1],p[1]],sd:.6},
 logis:{f:'y~SSlogis(x,A,m,s)',p:['A','m','s'],fn:(p,x)=>p[0]/(1+Math.exp((p[1]-x)/p[2])),t:r=>[10,5,1+r()],ys:(p,a,b)=>[p[0]*b,p[1]*a,p[2]*a],sd:.5},
 fpl:{f:'y~SSfpl(x,A,B,m,s)',p:['A','B','m','s'],fn:(p,x)=>p[0]+(p[1]-p[0])/(1+Math.exp((p[2]-x)/p[3])),t:r=>[2,12,5,1+r()*.6],ys:(p,a,b)=>[p[0]*b,p[1]*b,p[2]*a,p[3]*a],sd:.3},
 weib:{f:'y~SSweibull(x,A,D,l,w)',p:['A','D','l','w'],fn:(p,x)=>p[0]-p[1]*Math.exp(-Math.exp(p[2])*x**p[3]),t:r=>[12,10,-3,1.6+r()*.6],ys:(p,a,b)=>[p[0]*b,p[1]*b,p[2]-p[3]*Math.log(a),p[3]],sd:.25},
 gomp:{f:'y~SSgompertz(x,A,b,c)',p:['A','b','c'],fn:(p,x)=>p[0]*Math.exp(-p[1]*p[2]**x),t:r=>[10,3,.6],ys:(p,a,b)=>[p[0]*b,p[1],p[2]**(1/a)],sd:.3},
 asym:{f:'y~SSasymp(x,A,R,l)',p:['A','R','l'],fn:(p,x)=>p[0]+(p[1]-p[0])*Math.exp(-Math.exp(p[2])*x),t:r=>[10,1,-1.2],ys:(p,a,b)=>[p[0]*b,p[1]*b,p[2]-Math.log(a)],sd:.5},
};
const ks=Object.keys(M);
for(let s=S0;s<=S1;s++){const r=rng(s*32452843);const k=ks[s%ks.length],m=M[k];const t=m.t(r);const n=8+Math.floor(r()*12);const a=[1,1,1e3,1e-6][Math.floor(r()*4)],b=[1,1,1e-6,1e6][Math.floor(r()*4)];const x0=Array.from({length:n},(_,i)=>.3+11*i/n);const y0=x0.map(x=>m.fn(t,x)+m.sd*norm(r)*(r()<.1?2:1));const w=r()<.3?x0.map(()=>1+Math.floor(r()*3)):null;
const x=x0.map(v=>v*a),y=y0.map(v=>v*b);const start=Object.fromEntries(m.ys(t,a,b).map((v,j)=>[m.p[j],v]));const level=[.95,.9,.99][s%3];
const l='new',L=N;{let fit;try{fit=L.nls(m.f,{x,y},{start,...(w?{weights:w}:{})})}catch(e){console.log('fiterr',s,k,e.message,{a,b,n});continue}
let ci;try{ci=L.nlsConfint(fit,{level})}catch(e){continue}
const df=n-m.p.length;const W=(w??x.map(()=>1)).map(v=>v/b/b);const est=m.p.map(q=>fit.coefficients[q]);
const se0=N.nlsVcov(fit).map((q,i)=>Math.sqrt(q[i]));const RS=fit.deviance/b/b,F=N.qf(level,1,df),target=RS*(1+F/df);
m.p.forEach((q,j)=>{const row=ci.values?.[j]??[ci.lower?.[j],ci.upper?.[j]];if(s===1&&j===0&&l==='new')console.log(JSON.stringify(ci).slice(0,300));
 [0,1].forEach(u=>{const lim=row[u];let res;if(!isFinite(lim)){res='NaN/inf';const nu=est.filter((_,i)=>i!==j);const o=[];for(const mult of [.5,1,2,3,4,6,10,30]){const v=est[j]+(u?1:-1)*mult*se0[j];const g=(p,xx)=>m.fn([...p.slice(0,j),v,...p.slice(j)],xx);let best=Infinity;for(const mu of[1,.7,1.4])best=Math.min(best,lmfit(g,x,y,W,nu.map((z,i)=>z*(i%2?1/mu:mu))).S);o.push(mult+':'+best.toPrecision(5))}console.log('NAN',s,k,q,u?'up':'lo','target',target.toPrecision(5),'dev',RS.toPrecision(5),o.join(' '),ci.warnings,{a,b,n,level})}else{const g=(p,xx)=>{const full=[...p.slice(0,j),lim,...p.slice(j)];return m.fn(full,xx)};let best=Infinity;const nu=est.filter((_,i)=>i!==j);for(const mu of[1,.7,1.4]){const z=lmfit(g,x,y,W,nu.map((v,i)=>v*(i%2?1/mu:mu)));best=Math.min(best,z.S)}
  const e=(best-target)/(target-RS);res=Math.abs(e)<1e-4?'ok':e>0?'TOOWIDE':'TOONARROW';if(res!=='ok'&&res!=='NaN/inf'&&l==='new'&&(sh[k+res]=(sh[k+res]??0)+1)<=2)console.log(s,k,q,u?'up':'lo',res,'limit',lim,'est',est[j],'se',se0[j],'S',best,'target',target,'dev',RS,{a,b,n,level,w:!!w})}
 (c[k+l]??={})[res]=(c[k+l][res]??0)+1})})}}
console.log(c)
