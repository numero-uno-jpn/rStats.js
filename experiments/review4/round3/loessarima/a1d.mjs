import {load,rng,norm} from "./common.mjs";import {setup,deltaOf} from "./dense.mjs";
const f=process.argv[2]??"new",seed=+(process.argv[3]??11),T=+(process.argv[4]??50)*1000;const m=await load(f);const u=rng(seed),z=norm(u);
const cnt={fit:0,nobs:0,ll:0,sig:0,notmax:0},ex={},err={};const add=(k,v)=>{cnt[k]=(cnt[k]??0)+1;(ex[k]??=[]).length<5&&ex[k].push(v)};
import {writeFileSync} from "node:fs";const only=process.argv[5].split(",").map(Number),dump={};const t0=Date.now();for(let r=0;Date.now()-t0<T;r++){const s=[2,3,4,6,7,12][Math.floor(u()*6)],d=Math.floor(u()*3),D=u()<.5?0:1+Math.floor(u()*2),p=Math.floor(u()*3),q=Math.floor(u()*2),P=u()<.2?1:0,Q=u()<.2?1:0;const nd=d+D*s;const n=nd+Math.floor(25+u()*25);if(n>70)continue;
const del=deltaOf(d,D,s);const w=[];let y=[];const a=u()*1.6-.6;for(let t=0;t<n;t++){w.push((w[t-1]??0)*Math.min(.95,a)+z());let v=w[t]+(t<nd?z()*3:0);for(let k=0;k<Math.min(nd,t);k++)v+=t<nd?0:del[k]*y[t-k-1];y.push(v)}
const lev=[0,0,100,3000,1e6][Math.floor(u()*5)];y=y.map(v=>v+lev);
let X=[];if(u()<.35)X.push(y.map((_,t)=>u()<.5&&t>0?z():Math.sin(t)));if(u()<.2&&nd===0)X.push(y.map((_,t)=>2000+t));
const gk=Math.floor(u()*6);if(gk===1)for(let i=0;i<4;i++)y[i]=NaN;if(gk===2){const L=nd+Math.floor(u()*8)+1,b=5+Math.floor(u()*(n-10-1));for(let i=b;i<Math.min(n-3,b+Math.min(L,n-nd-20));i++)y[i]=NaN}if(gk===3)for(let i=0;i<n;i++)if(u()<.15)y[i]=NaN;if(gk===4)for(let i=n-4;i<n;i++)y[i]=NaN;
const o={order:[p,d,q],seasonal:{order:[P,D,Q],period:s},...(X.length?{xreg:X}:{}),method:u()<.5?"ML":"CSS-ML",hessian:undefined};delete o.hessian;const im=d+D===0;
if(only.includes(r))dump[r]={y:y.map(v=>Number.isNaN(v)?null:v),o};if(r>Math.max(...only))break;
let fit;try{fit=m.arima(y,o)}catch(e){err[e.message]=(err[e.message]??0)+1;(ex[e.message]??=[]).length<2&&ex[e.message].push([r,JSON.stringify([p,d,q,P,D,Q,s]),gk]);continue}
cnt.fit++;const XX=[...(im?[y.map(()=>1)]:[]),...X];const S=setup(y,{p,d,q,P,D,Q,s,X:XX});const sp=c=>[c.slice(0,p),c.slice(p,p+q),c.slice(p+q,p+q+P),c.slice(p+q+P,p+q+P+Q),c.slice(p+q+P+Q)];
const info=[r,JSON.stringify([p,d,q,P,D,Q,s]),"gap"+gk,"n"+n,"lev"+lev,o.method,"x"+X.length];const e=S.eval(...sp(fit.coef));
if(fit.nobs!==S.nobs)add("nobs",[...info,fit.nobs,S.nobs]);
if(!(Math.abs(fit.loglik-e.ll)<.03))add("ll",[...info,fit.loglik,e.ll,fit.coef]);
if(!(Math.abs(fit.sigma2/e.sigma2-1)<.005))add("sig",[...info,fit.sigma2,e.sigma2]);
if(Math.abs(fit.aic-(-2*fit.loglik+2*(fit.coef.length+1)))>1e-8)add("aic",info);
// local optimality
let best=e.ll,bc=fit.coef;const narma=p+q+P+Q;const se=fit.varCoef.map((v,i)=>Math.sqrt(Math.abs(v[i]))||.1);for(let k=0;k<14;k++){const c=bc.map((v,i)=>v+z()*se[i]*(k<7?.3:1));const [ar,ma,sar,sma]=sp(c);
 const ok=(ar.length<1||(ar.length===1?Math.abs(ar[0])<1:Math.abs(ar[1])<1&&ar[0]+ar[1]<1&&ar[1]-ar[0]<1))&&sar.every(v=>Math.abs(v)<1);if(!ok)continue;const g=S.eval(...sp(c));if(g.ll>best){best=g.ll;bc=c}}
if(best>e.ll+.05)add("notmax",[...info,"at",e.ll,"found",best,fit.coef.map(v=>+v.toFixed(4)),bc.map(v=>+v.toFixed(4))]);
if(fit.varCoef.some((v,i)=>!(v[i]>0)))add("se",[...info,fit.coef,fit.varCoef.map((v,i)=>v[i])]);
}
console.log(f,JSON.stringify(cnt),JSON.stringify(err));for(const k in ex)console.log(k,ex[k].map(v=>JSON.stringify(v)).join("\n   "))

writeFileSync(process.argv[6],JSON.stringify(dump));