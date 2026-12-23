import * as N from '../lib/new.mjs';import * as O from '../lib/old.mjs';import{rng,norm}from'./lib.mjs';import{lmfit}from'./lm.mjs';
{const r=rng(5);const n=120,X=Array.from({length:n},()=>[norm(r),norm(r)]);const y=X.map((q,i)=>i%6===0?0:+(r()<.6));const foldid=X.map((_,i)=>i%6+1);for(const[l,L]of[['new',N],['old',O]]){const g=L.cvGlmnet(X,y,{family:'binomial',typeMeasure:'auc',foldid,nlambda:5});console.log(l,'auc one-class fold',g.cvm,g.cvsd,g.lambdaMin,g.lambda1se,g.name,g.warnings)}}
// mle: gamma regression with parscale, fixed
{const r=rng(9);const x=Array.from({length:50},()=>r()*10),y=x.map(a=>1000*Math.exp(.02*a)+50*norm(r));const f=p=>-y.reduce((s,v,i)=>s+N.dnorm(v,{mean:p.a*Math.exp(p.b*x[i]),sd:Math.exp(p.ls),log:true}),0);
const lm=N.nls('y~a*exp(b*x)',{x,y},{start:{a:1000,b:.02}});
const S=(j,v)=>{const g=j===0?(p,xx)=>v*Math.exp(p[0]*xx):(p,xx)=>p[0]*Math.exp(v*xx);return lmfit(g,x,y,x.map(()=>1),[j?1000:.02]).S};const n=50,S0=lm.deviance;const zc=N.qnorm(.975)**2;// profile loglik: n/2 log S
const root=(j,dir)=>{let a=j?lm.coefficients.b:lm.coefficients.a,st=(j?.002:10)*dir,b=a;while(n*Math.log(S(j,b)/S0)<zc)b+=st;let lo=b-st,hi=b;for(let k=0;k<60;k++){const m=(lo+hi)/2;n*Math.log(S(j,m)/S0)<zc?lo=m:hi=m}return lo};
console.log('truth a',root(0,-1),root(0,1),'b',root(1,-1),root(1,1));
for(const[l,L]of[['new',N],['old',O]])for(const o of[{control:{parscale:[1000,.02,1],reltol:1e-14}},{control:{parscale:[1000,.02,1],ndeps:[1e-4,1e-4,1e-4],reltol:1e-14}},{control:{reltol:1e-14}},{lower:{a:1,b:-1,ls:0},upper:{a:5000,b:1,ls:10},method:'L-BFGS-B',control:{parscale:[1000,.02,1],factr:10}}]){try{const m=L.mle(f,{start:{a:1000,b:.02,ls:4},...o});for(const me of['exact','spline']){const c=L.mleConfint(m,{method:me});console.log(l,Object.keys(o)[0]+Object.keys(o.control),me,c.lower.map(v=>+v.toPrecision(8)),c.upper.map(v=>+v.toPrecision(8)),c.warnings)}}catch(e){console.log(l,e.message)}}
}
