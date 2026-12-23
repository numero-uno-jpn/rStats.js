import{N,O,U,G,T,f6,seed,rd}from'./h.mjs';import{brute}from'./a1.mjs';
seed(21);const lim=Date.now()+45000;let c=0,errs={},bad={};
// full GLS profile check via brute covariance: beta from GLS on differences-free 'diffuse' model
import{solve}from'./h.mjs';
while(Date.now()<lim){c++;const n=20+Math.floor(U()*25);const D=[[0,0],[1,0],[0,1]][c%3];const s=4;const names=[];const X=[];const add=(nm,f)=>{if(U()<.4){names.push(nm);X.push(Array.from({length:n},(_,t)=>f(t)))}};
 globalThis.X=X;const br=Math.floor(U()*n);add('year',t=>1990+t);add('year2',t=>(1990+t)**2);add('step',t=>+(t>=br));add('pulse',t=>+(t==br));add('date',t=>45000+7*t+(t*t*7%5));add('q1',t=>+(t%4==0));add('q2',t=>+(t%4==1));add('noise',t=>1e-5*G());add('sinx',t=>1e5+Math.sin(t));
 if(!X.length)continue;const y=Array.from({length:n},(_,t)=>50+G()+(t>=br?1:0)+.1*t).map((v,i)=>U()<.08?NaN:v);const mr=U()<.3?Math.floor(U()*n):-1;if(mr>=0)X[0][mr]=NaN;
 const o={order:[1,D[0],0],seasonal:{order:[0,D[1],0],period:s},xreg:X,xregNames:names};const f=T(()=>N.arima(y,o)),g=T(()=>O.arima(y,o));
 // rank by QR of design with diffuse part over obs rows
 const obs=y.map((v,t)=>!Number.isNaN(v)&&X.every(q=>!Number.isNaN(q[t]))?t:-1).filter(t=>t>=0);
 const base=[];if(D[0]+D[1]==0||D[0])base.push(Array(n).fill(1));if(D[1])for(let k=0;k<4;k++)base.push(Array.from({length:n},(_,t)=>+(t%4==k)));
 if(!f.err&&f.varCoef.some((r,i)=>!(r[i]>0))){const bad=(Z,y)=>{const r=T(()=>N.arima(y,{...o,xreg:Z,xregNames:undefined}));return !r.err&&r.varCoef.some((q,i)=>!(q[i]>0))};let Z=X.slice(),nn=names.slice();for(let j=Z.length-1;j>=0;j--){const W=Z.filter((_,i)=>i!=j);if(W.length&&bad(W,y)){Z=W;nn=nn.filter((_,i)=>i!=j)}}const r=T(()=>N.arima(y,{...o,xreg:Z,xregNames:undefined}));console.log("SHRUNK",nn,D,br,mr,JSON.stringify(y.map(v=>Number.isNaN(v)?null:+v.toFixed(2))),f6(r.coef),f6(r.varCoef.map((q,i)=>q[i])))}
 if(f.err){const cols=[...base,...X].map(q=>obs.map(t=>q[t]));const B=[];let ident=true;cols.forEach((v,j)=>{const n0=Math.hypot(...v);if(!n0){if(j>=base.length)ident=false;return}let w=v.map(z=>z/n0);for(let p=0;p<3;p++)B.forEach(b=>{const d=b.reduce((a,z,i)=>a+z*w[i],0);w=w.map((z,i)=>z-d*b[i])});const nn=Math.hypot(...w);if(nn<1e-10){if(j>=base.length)ident=false}else B.push(w.map(z=>z/nn))});
  const k=f.err.slice(0,60)+' ident='+ident+' old='+(g.err?.slice(0,30)??'ok');errs[k]=(errs[k]||0)+1;if(ident&&errs[k]<3)console.log(k,names,D,n,br,mr);continue}
 // GLS
 const yy=y.map((v,t)=>obs.includes(t)?v:NaN);const nar=1;const fz={...f,coef:[f.coef[0]],includeMean:false,arma:f.arma};const B=brute(yy.map(v=>Number.isNaN(v)?v:0),[],null,{...fz,coef:[f.coef[0]]},0);
 // GLS over diffuse: include base as regressors and use stationary/differenced cov via large kappa handled by cov itself
 const S=obs.map(i=>obs.map(j=>B.cov[i][j]));const cols=[...(f.includeMean?[Array(n).fill(1)]:[]),...X].map(q=>{const m=q.reduce((a,v)=>a+(Number.isNaN(v)?0:v),0)/n;const c0=f.includeMean&&q!==0?0:0;return obs.map(t=>q[t])});
 // centre regressors when differenced or mean
 const sc=cols.map((q,j)=>{if(j==0&&f.includeMean)return q;const m=q[0];const z=q.map(v=>v-m);const r=Math.max(...z.map(Math.abs))||1;return z.map(v=>v/r)}),rr=cols.map((q,j)=>{if(j==0&&f.includeMean)return 1;const m=q[0];return Math.max(...q.map(v=>Math.abs(v-m)))||1});
 const y0=obs.map(t=>y[t]-y[obs[0]]);const R=solve(S,obs.map((_,i)=>[y0[i],...sc.map(q=>q[i])])).X;const A=sc.map(a=>sc.map((_,j)=>a.reduce((p,v,i)=>p+v*R[i][1+j],0)));const b=sc.map(a=>[a.reduce((p,v,i)=>p+v*R[i][0],0)]);const be=solve(A,b).X.map(r=>r[0]);const V=solve(A,A.map((_,i)=>A.map((_,j)=>+(i==j)))).X;
 const st=f.includeMean?1:0;for(let j=st;j<cols.length;j++){const est=be[j]/rr[j],se=Math.sqrt(f.sigma2*V[j][j])/rr[j];const ci=f.coef[1+j],si=Math.sqrt(f.varCoef[1+j][1+j]);const z=Math.abs(ci-est)/se,q=si/se;const oo=g.err?NaN:Math.sqrt(g.varCoef[1+j][1+j])/se;if(z>.05||!(q>.8&&q<1.6)){const k=(z>.05?'COEF ':'SE ')+D+(f.coef[0]>.9||f.coef[0]<-.9?' nearunit':'');bad[k]=(bad[k]||0)+1;if(bad[k]<4)console.log(k,names[j-st],names.join(),'n',n,'br',br,'mr',mr,f6([ci,est,si,se,oo,f.coef[0]]))}}
}
console.log(c,errs,bad)
