import * as N from '../lib/new.mjs';import * as O from '../lib/old.mjs';import{rng,norm}from'./lib.mjs';
const T0=Date.now(),c={},sh={};const rec=(k,ok,info)=>{(c[k]??={ok:0,BAD:0})[ok?'ok':'BAD']++;if(!ok&&(sh[k]=(sh[k]??0)+1)<=2)console.log(k,JSON.stringify(info))};
const nr=(a,b,t=1e-4)=>a===b||(isNaN(a)&&isNaN(b))||Math.abs(a-b)<=t*(1e-3+Math.abs(b));
for(let s=1;Date.now()-T0<45000;s++){const r=rng(s*217645177);const n=60+Math.floor(r()*60),P=4;const X=Array.from({length:n},()=>Array.from({length:P},()=>norm(r)));const eta=X.map(q=>.8*q[0]-.6*q[1]);const fam=['gaussian','binomial','poisson','multinomial'][s%4];
const y=eta.map(e=>fam==='gaussian'?e+norm(r):fam==='binomial'?+(r()<1/(1+Math.exp(-e))):fam==='poisson'?N.qpois(r(),Math.exp(.3*e)):['a','b','c'][Math.max(0,Math.min(2,Math.round(1+e*.6+norm(r)*.6)))]);
const w=r()<.5?y.map(()=>.2+2*r()):undefined;const pf=r()<.5?[0,1,1,1]:undefined;const off=fam!=='multinomial'&&r()<.4?y.map(()=>.5*norm(r)):undefined;const o={family:fam,thresh:1e-12,...(w?{weights:w}:{}),...(pf?{penaltyFactor:pf}:{}),...(off?{offset:off}:{})};
const f=N.glmnet(X,y,o);const tg=fam+(pf?' pf0':'')+(off?' off':'')+(w?' w':'');
// first lambda: only unpenalised nonzero ; second lambda has something
if(fam==='multinomial'){const b=f.beta;const cl=Object.keys(b);const first=cl.every(k=>b[k].slice(pf?1:0).every(q=>Math.abs(q[0])<1e-6));const sec=cl.some(k=>b[k].slice(pf?1:0).some(q=>q[Math.min(3,q.length-1)]!==0));rec('path start '+tg,first&&sec,[s,cl.map(k=>b[k].map(q=>q[0]))]);
 const m=N.multinom?1:0;}
else{rec('path start '+tg,f.beta.slice(pf?1:0).every(q=>Math.abs(q[0])<1e-6)&&f.beta.slice(pf?1:0).some(q=>q[Math.min(3,q.length-1)]!==0),[s,f.beta.map(q=>q.slice(0,3))]);
 // nulldev by glm intercept only with offset
 const g=N.glm(X,y,{family:fam,...(w?{weights:w}:{}),...(off?{offset:off}:{}),epsilon:1e-12});const F={y,...(w?{w}:{}),...(off?{off}:{})};
 const g0=N.geeglm(off?'y~1+offset(off)':'y~1',{...F,id:y.map((_,i)=>i)},{id:'id',family:fam,...(w?{weights:'w'}:{}),epsilon:1e-12,maxit:100});const mu=g0.fittedValues;const W=w??y.map(()=>1);const dv=y.reduce((q,v,i)=>q+W[i]*(fam==='gaussian'?(v-mu[i])**2:fam==='binomial'?-2*Math.log(v?mu[i]:1-mu[i]):2*((v?v*Math.log(v/mu[i]):0)-(v-mu[i]))),0);
 rec('nulldev '+tg,nr(f.nulldev??f.nullDev,dv,1e-5),[s,f.nulldev??f.nullDev,dv]);
 const k=f.lambda.length-1;const eta1=X.map((q,i)=>f.a0[k]+(off?off[i]:0)+q.reduce((a,v,j)=>a+v*f.beta[j][k],0));}
if(fam!=='multinomial'){const fold=y.map((_,i)=>i%5+1);const mes=fam==='binomial'?['auc','class','deviance','mse'][Math.floor(r()*4)]:'mse';const lam=f.lambda.filter((_,i)=>i%8===0).slice(0,6);if(lam.length<3)continue;let w2=w;if(w&&r()<.3){w2=w.map((v,i)=>fold[i]===3?0:v)}const oc={...o,...(w2?{weights:w2}:{}),lambda:lam};let cv;try{cv=N.cvGlmnet(X,y,{...oc,foldid:fold,typeMeasure:mes})}catch(e){rec('cv '+mes+' '+e.message.slice(0,60),false,s);continue}
 const W=w2??y.map(()=>1);const vals=[],fw=[];for(let k=1;k<=5;k++){const tr=y.map((_,i)=>i).filter(i=>fold[i]!==k),te=y.map((_,i)=>i).filter(i=>fold[i]===k);const sw=te.reduce((a,i)=>a+W[i],0);if(sw===0)continue;fw.push(sw);const oo={...oc,...(w2?{weights:tr.map(i=>w2[i])}:{}),...(off?{offset:tr.map(i=>off[i])}:{})};const g=N.glmnet(tr.map(i=>X[i]),tr.map(i=>y[i]),oo);const pr=N.glmnetPredict(g,te.map(i=>X[i]),{s:lam,type:'response',...(off?{offset:te.map(i=>off[i])}:{})});
  vals.push(lam.map((_,q)=>{const p=pr[q];if(mes==='auc'){let a=0,b=0;te.forEach((i,ii)=>{if(y[i]===1)te.forEach((j,jj)=>{if(y[j]===0){const u=W[i]*W[j];b+=u;a+=u*(p[ii]>p[jj]?1:p[ii]===p[jj]?.5:0)}})});return b?a/b:NaN}
   return te.reduce((a,i,ii)=>a+W[i]*(mes==='class'?+((p[ii]>.5)!==(y[i]===1)):mes==='deviance'?-2*Math.log(y[i]?p[ii]:1-p[ii]):(fam==='binomial'?2:1)*(p[ii]-y[i])**2),0)/sw}))}
 const tot=fw.reduce((a,b)=>a+b,0);const m=lam.map((_,q)=>vals.reduce((a,v,k)=>a+v[q]*fw[k],0)/tot);const sd=lam.map((_,q)=>Math.sqrt(vals.reduce((a,v,k)=>a+(v[q]-m[q])**2*fw[k],0)/tot/(vals.length-1)));
 rec('cv '+mes+(off?' off':'')+(w2!==w?' w0fold':''),m.every((v,i)=>nr(cv.cvm[i],v,1e-4)&&nr(cv.cvsd[i],sd[i],1e-3)),[s,cv.cvm,m,cv.cvsd,sd]);
 const L=mes==='auc'?m.map(v=>-v):m;if(m.every(isFinite)){let b=0;L.forEach((v,i)=>{if(v<L[b]-1e-9)b=i});rec('cv lambdaMin '+mes,Math.abs(L[lam.indexOf(cv.lambdaMin)]-L[b])<1e-6,[s,cv.lambdaMin,lam[b]]);const one=L.findIndex(v=>v<=L[b]+sd[b]+1e-9);rec('cv 1se '+mes,cv.lambda1se===lam[one],[s,cv.lambda1se,lam[one],L,sd])}}
}
console.log(c)
