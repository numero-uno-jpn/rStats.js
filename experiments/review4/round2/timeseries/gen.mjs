import * as O from './or.mjs';
export function gen(seed){const u=O.rng(seed*7919+13),g=O.gauss(u),ri=(a,b)=>a+Math.floor(u()*(b-a+1));
 let d,D,s;do{d=ri(0,2);D=ri(0,2);s=[2,3,4,4,5,7,12][ri(0,6)]}while(d+D===0||(D===2&&s>5)||(D&&s===12&&d===2));
 if(D===0)s=1;const p=ri(0,2),q=ri(0,2);const P=D&&u()<.25?1:0,Q=D&&u()<.4?1:0;
 const nd=d+D*s;const n=nd+ri(18,45);
 // simulate
 const w=[];let e=[];for(let t=0;t<n+50;t++){e.push(g());w.push(0.5*(w[t-1]??0)+e[t]+0.4*(e[t-1]??0))}
 const dl=O.deltaOf(d,D,s);const y=[];for(let t=0;t<n;t++){if(t<nd)y.push(g()*3);else{let v=w[t+50];for(let k=0;k<nd;k++)v+=dl[k]*y[t-k-1];y.push(v)}}
 const h=4;const nreg=[0,0,1,1,2,3][ri(0,5)];const X=[],XF=[],org=[];
 for(let j=0;j<nreg;j++){const k=ri(0,4);let c=[];const m=n+h;
  if(k===0){let a=0;for(let t=0;t<m;t++){a+=1+Math.floor(u()*3);c.push(a)}org.push([0,45000,2000][ri(0,2)])} // irregular dates
  else if(k===1){const t0=ri(nd+2,n-3);for(let t=0;t<m;t++)c.push(t>=t0?1:0);org.push([0,1,1000][ri(0,2)])}
  else if(k===2){for(let t=0;t<m;t++)c.push(g());org.push([0,100,1e5][ri(0,2)])}
  else if(k===3){let a=0;for(let t=0;t<m;t++){a+=g();c.push(a)}org.push([0,300,1e4][ri(0,2)])}
  else {const t0=ri(0,n-1);for(let t=0;t<m;t++)c.push(t===t0?1:0);org.push([0,1][ri(0,1)])}
  X.push(c.slice(0,n));XF.push(c.slice(n));for(let t=0;t<n;t++)y[t]+=(j+1)*0.7*c[t]}
 const gt=ri(0,5);const z=y.slice();
 if(gt===1)for(let t=0;t<ri(1,nd+2);t++)z[t]=NaN;
 if(gt===2)for(let i=0;i<4;i++)z[ri(1,n-2)]=NaN;
 if(gt===3){const a=ri(2,n-12),l=ri(3,9);for(let t=a;t<a+l;t++)z[t]=NaN}
 if(gt===4)for(let t=n-ri(1,5);t<n;t++)z[t]=NaN;
 if(gt===5){for(let i=0;i<3;i++)z[ri(0,n-1)]=NaN;z[0]=NaN;z[n-1]=NaN}
 const method=['CSS-ML','ML','CSS-ML','CSS'][ri(0,3)];const tp=u()<.8;const fixed=u()<.2&&nreg>0;
 return{seed,d,D,s,p,q,P,Q,n,h,y:z,X,XF,org,method,tp,fixed,gt}}
export function run(lib,c,lv,orgOn,extra={}){const narma=c.p+c.q+c.P+c.Q;const x=c.y.map(v=>v+lv);const X=c.X.map((r,j)=>r.map(v=>v+(orgOn?c.org[j]:0))),XF=c.XF.map((r,j)=>r.map(v=>v+(orgOn?c.org[j]:0)));
 const o={order:[c.p,c.d,c.q],seasonal:{order:[c.P,c.D,c.Q],period:c.s},method:c.method,transformPars:c.tp,...extra};if(X.length)o.xreg=X;
 if(c.fixed){o.fixed=Array(narma+X.length).fill(NaN);o.fixed[narma]=0.7}
 const f=lib.arima(x,o);const pr=lib.predictArima(f,c.h,X.length?{newxreg:XF}:{});return{f,pr,x,X}}
export function check(c,f,pr,lv){const narma=c.p+c.q+c.P+c.Q;const S=O.setup(c.y,c.d,c.D,c.s,c.h);const reg=f.coef.slice(narma);
 const z=c.y.map((v,t)=>v-reg.reduce((a,b,k)=>a+b*c.X[k][t],0));const{phi,theta}=O.expand(f.coef,[c.p,c.q,c.P,c.Q,c.s]);const r=O.evalAt(S,phi,theta,z);
 const se=r.f.map(F=>Math.sqrt(f.sigma2*F));const pred=r.pred.map((v,i)=>v+reg.reduce((a,b,k)=>a+b*c.XF[k][i],0));
 return{ll:r.ll,s2:r.s2,nu:r.nu,dp:Math.max(...pr.pred.map((v,i)=>Math.abs(v-lv-pred[i])/se[i])),dse:Math.max(...pr.se.map((v,i)=>Math.abs(v/se[i]-1)))}}
export const desc=c=>`#${c.seed} (${c.p},${c.d},${c.q})(${c.P},${c.D},${c.Q})${c.s} n${c.n} reg${c.X.length} gap${c.gt} ${c.method} tp${+c.tp} fx${+c.fixed} org${c.org}`;
